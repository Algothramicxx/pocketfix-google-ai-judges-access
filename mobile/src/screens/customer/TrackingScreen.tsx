// PocketFix High-Fidelity Dispatch Tracking Screen
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Animated, ScrollView, Alert, Modal, TextInput, Platform
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { doc, onSnapshot, updateDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import StatusChip from '../../components/StatusChip';
import AppButton from '../../components/AppButton';
import ChatModal from '../../components/ChatModal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { KARACHI_DHA_CENTER } from '../../lib/locationUtils';

const TIMELINE = [
  { key: 'requested', label: 'Request Logged', icon: '📋', phase: 'OBSERVE' },
  { key: 'dispatched', label: 'AI Dispatched', icon: '🤖', phase: 'REASON' },
  { key: 'accepted', label: 'Partner Accepted', icon: '✓', phase: 'DECIDE' },
  { key: 'en_route', label: 'Partner En Route', icon: '🚗', phase: 'ACT' },
  { key: 'in_progress', label: 'Service In Progress', icon: '🔧', phase: 'ACT' },
  { key: 'completed', label: 'Job Completed', icon: '✅', phase: 'DONE' },
];
const STATUS_ORDER = TIMELINE.map((t) => t.key);

export default function TrackingScreen({ route, navigation }: any) {
  const [booking, setBooking] = useState<any>(null);
  const [status, setStatus] = useState('requested');
  const bookingId = route.params?.bookingId || 'mock_b1';
  const insets = useSafeAreaInsets();
  const pulseAnim = useRef(new Animated.Value(0.4)).current;

  // Review state
  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Chat state
  const [chatVisible, setChatVisible] = useState(false);

  // Map settings
  const mapRef = useRef<MapView>(null);
  const [mapRegion, setMapRegion] = useState({
    latitude: KARACHI_DHA_CENTER.latitude,
    longitude: KARACHI_DHA_CENTER.longitude,
    latitudeDelta: 0.025,
    longitudeDelta: 0.025
  });

  const handleSubmitReview = async () => {
    if (bookingId === 'mock_b1') {
      setReviewModalVisible(false);
      navigation.navigate('ExploreTab');
      return;
    }
    setSubmittingReview(true);
    try {
      await addDoc(collection(db, 'reviews'), {
        bookingId,
        customerId: booking?.customerId || 'anon',
        providerId: booking?.providerId || 'anon',
        rating,
        comment,
        createdAt: new Date()
      });
      await updateDoc(doc(db, 'bookings', bookingId), { status: 'reviewed' });
      setReviewModalVisible(false);
      Alert.alert("Success 🎉", "Thank you for rating your service!");
      navigation.navigate('ExploreTab');
    } catch (e: any) {
      console.error(e);
      Alert.alert("Error", "Could not submit review: " + e.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.timing(pulseAnim, { toValue: 0.4, duration: 800, useNativeDriver: true }),
    ])).start();
  }, []);

  // Listen to the active booking document
  useEffect(() => {
    if (bookingId === 'mock_b1') return;
    const unsub = onSnapshot(doc(db, 'bookings', bookingId), (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        setBooking(d);
        setStatus(d.status);

        // Autofit map screen bounds if customer and provider coordinates exist
        if (d.customerLocation?.lat && d.providerLocation?.lat) {
          const latCenter = (d.customerLocation.lat + d.providerLocation.lat) / 2;
          const lngCenter = (d.customerLocation.lng + d.providerLocation.lng) / 2;
          const latDelta = Math.abs(d.customerLocation.lat - d.providerLocation.lat) * 1.6 + 0.005;
          const lngDelta = Math.abs(d.customerLocation.lng - d.providerLocation.lng) * 1.6 + 0.005;

          setMapRegion({
            latitude: latCenter,
            longitude: lngCenter,
            latitudeDelta: Math.max(0.015, latDelta),
            longitudeDelta: Math.max(0.015, lngDelta)
          });
        }
      }
    });
    return () => unsub();
  }, [bookingId]);

  // Firestore-Synchronized Real-Time Simulation Interval
  useEffect(() => {
    if (bookingId === 'mock_b1' || !booking) return;
    if (status !== 'en_route') return;

    const interval = setInterval(async () => {
      const currentStep = booking.currentStepIndex ?? 0;
      const routePoints = booking.routeInfo || [];

      if (routePoints.length === 0) return;

      const nextStep = currentStep + 1;

      if (nextStep < routePoints.length) {
        // Step forward in Firestore
        const nextCoord = routePoints[nextStep];
        const remainingSteps = routePoints.length - nextStep;
        
        // Decrement ETA and distance
        const updatedEta = Math.max(1, Math.round(remainingSteps * 1.2));
        const updatedDistance = Math.max(0.1, (remainingSteps * 0.25));

        try {
          await updateDoc(doc(db, 'bookings', bookingId), {
            currentStepIndex: nextStep,
            providerLocation: nextCoord,
            eta: updatedEta,
            distance: parseFloat(updatedDistance.toFixed(2)),
            updatedAt: serverTimestamp()
          });
        } catch (e) {
          console.warn("Tracking simulation update failed:", e);
        }
      } else {
        // Arrived! Transition to service in_progress automatically
        try {
          await updateDoc(doc(db, 'bookings', bookingId), {
            status: 'in_progress',
            eta: 0,
            distance: 0,
            updatedAt: serverTimestamp()
          });
          clearInterval(interval);
        } catch (e) {
          console.warn("Failed transition to in_progress:", e);
        }
      }
    }, 4500); // Step every 4.5 seconds

    return () => clearInterval(interval);
  }, [bookingId, booking, status]);

  const currentIdx = STATUS_ORDER.indexOf(status);
  const isFallback = ['declined', 'provider_cancelled', 'reassigning'].includes(status);

  // ─── Fallback/Reassignment View ───
  if (isFallback) {
    return (
      <View style={[styles.bg, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.backBtn}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>AI Recovery Engine</Text>
          <View style={{ width: 28 }} />
        </View>
        
        <ScrollView contentContainerStyle={styles.fallbackContent} showsVerticalScrollIndicator={false}>
          <View style={styles.fallbackIcon}>
            <Animated.Text style={{ fontSize: 44, opacity: pulseAnim }}>🔄</Animated.Text>
          </View>
          <Text style={styles.fallbackTitle}>Orchestrator Self-Healing</Text>
          <Text style={styles.fallbackSub}>Original provider declined. Instigating backup candidates...</Text>

          {/* Stepper Pipeline */}
          <View style={styles.pipelineRow}>
            {['OBSERVE', 'REASON', 'RECOVER'].map((p, i) => (
              <View key={p} style={styles.pipeItem}>
                <View style={[styles.pipeChip, i === 2 && { backgroundColor: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.2)' }]}>
                  <Text style={[styles.pipeText, i === 2 && { color: '#EF4444' }]}>{p}</Text>
                </View>
                {i < 2 && <Text style={{ color: Colors.textMuted, marginHorizontal: 6, fontWeight: '800' }}>→</Text>}
              </View>
            ))}
          </View>

          {/* System Telemetry Logs */}
          <View style={styles.logCard}>
            <Text style={styles.logTitle}>● Live Telemetry Logs</Text>
            <View style={styles.logEntry}>
              <View style={[styles.logDot, { backgroundColor: Colors.error }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.logText}>Provider match rejected/timed out. Failover process initiated.</Text>
                <Text style={styles.logTime}>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</Text>
              </View>
            </View>
            <View style={styles.logEntry}>
              <View style={[styles.logDot, { backgroundColor: Colors.primary }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.logText}>Rerouting matchmaking query to next top-ranked local provider...</Text>
                <Text style={styles.logTime}>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</Text>
              </View>
            </View>
          </View>

          {/* Backup Candidates Analysis Card */}
          <View style={styles.candidateCard}>
            <Text style={styles.candidateTitle}>Dynamic Candidate Evaluation</Text>
            
            <View style={styles.candidateRow}>
              <View style={styles.candAvatar}><Text style={styles.candAvatarText}>MT</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.candName}>Michael T. (Mechanic)</Text>
                <Text style={styles.candMeta}>85% match rank · 2.4 km</Text>
              </View>
              <Text style={{ color: Colors.textMuted, fontSize: 13, fontWeight: '700' }}>Skipped</Text>
            </View>
            
            <View style={[styles.candidateRow, styles.candSelected]}>
              <View style={[styles.candAvatar, { backgroundColor: Colors.primaryBg }]}><Text style={[styles.candAvatarText, { color: Colors.primaryDark }]}>SK</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.candName, { color: Colors.primaryDark }]}>Sarah Khan (AC Specialist)</Text>
                <Text style={[styles.candMeta, { color: Colors.primary }]}>98% match rank · 1.2 km</Text>
              </View>
              <Text style={{ color: Colors.success, fontWeight: '900', fontSize: 13 }}>SELECTED</Text>
            </View>
          </View>
          
          <TouchableOpacity
            style={styles.cancelRequestBtn}
            activeOpacity={0.8}
            onPress={() => {
              Alert.alert(
                "Cancel Request",
                "Are you sure you want to cancel? PocketFix dispatch operations are free, but high cancel rates lower priority dispatcher standing.",
                [
                  { text: "Keep Matching", style: "cancel" },
                  { 
                    text: "Yes, Cancel", 
                    style: "destructive",
                    onPress: async () => {
                      if (bookingId !== 'mock_b1') {
                        try {
                          await updateDoc(doc(db, 'bookings', bookingId), { status: 'cancelled' });
                        } catch(e) { console.error('Cancel failed', e); }
                      }
                      navigation.navigate('ExploreTab');
                    }
                  }
                ]
              );
            }}
          >
            <Text style={styles.cancelRequestText}>Cancel Matching Request</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  const hasCoordinates = booking?.customerLocation?.lat && booking?.providerLocation?.lat;

  // ─── Normal Tracking View ───
  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Match Progress</Text>
        <StatusChip status={status} size="sm" />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Dynamic Styled Google Map Segment */}
        {hasCoordinates && (
          <View style={styles.mapFrame}>
            <MapView
              ref={mapRef}
              style={StyleSheet.absoluteFillObject}
              region={mapRegion}
              showsUserLocation={false}
              showsMyLocationButton={false}
            >
              {/* Customer Pin Marker */}
              <Marker
                coordinate={{
                  latitude: booking.customerLocation.lat,
                  longitude: booking.customerLocation.lng
                }}
                title="Your Home Address"
                description="Specialist Destination Pin"
              >
                <View style={styles.destinationIcon}>
                  <Text style={{ fontSize: 18 }}>🏠</Text>
                </View>
              </Marker>

              {/* Provider Vehicle Marker */}
              {status !== 'requested' && status !== 'dispatched' && (
                <Marker
                  coordinate={{
                    latitude: booking.providerLocation.lat,
                    longitude: booking.providerLocation.lng
                  }}
                  title={booking.providerName || "Helper"}
                  description="Technician live location"
                >
                  <View style={styles.providerMarkerPin}>
                    <Text style={{ fontSize: 18 }}>🚗</Text>
                  </View>
                </Marker>
              )}

              {/* Polyline Route Overlay */}
              {booking.routeInfo && booking.routeInfo.length > 0 && (
                <Polyline
                  coordinates={booking.routeInfo.map((p: any) => ({
                    latitude: p.lat,
                    longitude: p.lng
                  }))}
                  strokeColor={Colors.primary}
                  strokeWidth={4.5}
                />
              )}
            </MapView>

            {/* Map Overlay HUD */}
            <View style={styles.mapHud}>
              <Text style={styles.hudTitle}>
                {status === 'en_route' ? '🚗 EN ROUTE' : status === 'in_progress' ? '🔧 WORKING' : '📡 DISPATCHED'}
              </Text>
              {status === 'en_route' && (
                <Text style={styles.hudSub}>
                  Remaining: {booking.distance?.toFixed(1) || '0.8'} km · {booking.eta || '12'} mins
                </Text>
              )}
            </View>
          </View>
        )}

        {/* Status Hero Card */}
        <View style={styles.statusHero}>
          <Text style={{ fontSize: 44, marginBottom: Spacing.md }}>
            {status === 'completed' ? '🎉' : status === 'en_route' ? '🚗' : status === 'in_progress' ? '🛠️' : '📡'}
          </Text>
          <Text style={styles.statusTitle}>
            {status === 'completed' ? 'Service Completed!' :
             status === 'en_route' ? 'Provider en route' :
             status === 'in_progress' ? 'Repairs in progress' : 'AI matchmaking active...'}
          </Text>
          <Text style={styles.statusSubtitle}>
            {status === 'completed' ? 'Please rate your technician helper below.' :
             status === 'en_route' ? `Technician is driving along the route coordinate path. ETA: ~${booking?.eta || 12} mins.` :
             status === 'in_progress' ? 'Technician is addressing your issues.' : 'Orchestration dispatcher securing matches.'}
          </Text>
          {!['completed', 'cancelled_system', 'cancelled'].includes(status) && (
            <View style={styles.liveRow}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text style={styles.liveText}>GPS TELEMETRY ACTIVE</Text>
            </View>
          )}
        </View>

        {/* Assigned Provider Profile Card */}
        {booking?.providerId && (
          <View style={styles.providerCard}>
            <View style={styles.provAvatar}>
              <Text style={{ fontSize: 18, fontWeight: '900', color: Colors.primaryDark }}>
                {(booking?.providerName || 'Partner').slice(0, 2).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.provTitle}>Assigned Helper</Text>
              <Text style={styles.provName}>{booking?.providerName || 'Specialist Partner'}</Text>
              <Text style={styles.provMeta}>⏱ ETA: ~{booking?.eta || 12} mins</Text>
            </View>
            <TouchableOpacity 
              style={styles.chatCircle}
              onPress={() => setChatVisible(true)}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 18 }}>💬</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Timeline stepper */}
        <Text style={styles.timelineHeader}>Match Resolution Timeline</Text>
        <View style={styles.timelineContainer}>
          {TIMELINE.map((step, i) => {
            const reached = i <= currentIdx;
            const current = STATUS_ORDER[i] === status;
            return (
              <View key={step.key} style={styles.tlStep}>
                <View style={styles.tlLeft}>
                  <View style={[
                    styles.tlDot, 
                    reached && styles.tlDotActive, 
                    current && styles.tlDotCurrent
                  ]}>
                    <Text style={[styles.tlIcon, reached ? { color: '#FFF' } : { color: Colors.textMuted }]}>
                      {step.icon}
                    </Text>
                  </View>
                  {i < TIMELINE.length - 1 && <View style={[styles.tlLine, reached && styles.tlLineActive]} />}
                </View>
                <View style={styles.tlContent}>
                  <Text style={[styles.tlLabel, reached ? styles.tlLabelActive : styles.tlLabelInactive]}>
                    {step.label}
                  </Text>
                  {current && <Text style={styles.tlSub}>Currently active step...</Text>}
                </View>
                <View style={styles.tlPhaseBadge}>
                  <Text style={styles.tlPhase}>{step.phase}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Action Controls */}
        <View style={{ marginTop: Spacing.xl }}>
          {status === 'completed' && <AppButton label="Rate Service & Invoice ⭐" onPress={() => setReviewModalVisible(true)} />}
          {status === 'cancelled_system' && <AppButton label="Try Another Search" onPress={() => navigation.navigate('ExploreTab')} />}
          {status === 'cancelled' && <AppButton label="Back to Home" onPress={() => navigation.navigate('ExploreTab')} />}
          {!['completed', 'cancelled_system', 'cancelled'].includes(status) && (
            <TouchableOpacity
              style={styles.cancelBookingGhostBtn}
              activeOpacity={0.8}
              onPress={() => {
                Alert.alert(
                  "Cancel Booking",
                  "Are you sure you want to cancel? Real-time partners are immediately freed for reassignment matches.",
                  [
                    { text: "No, Keep Match", style: "cancel" },
                    { 
                      text: "Yes, Cancel", 
                      style: "destructive",
                      onPress: async () => {
                        if (bookingId !== 'mock_b1') {
                          try {
                            await updateDoc(doc(db, 'bookings', bookingId), { status: 'cancelled' });
                          } catch(e) { console.error('Cancel failed', e); }
                        }
                        navigation.navigate('ExploreTab');
                      }
                    }
                  ]
                );
              }}
            >
              <Text style={styles.cancelBookingGhostText}>Cancel Matching Request</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* REVIEW & INVOICING MODAL */}
      <Modal
        visible={reviewModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setReviewModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.reviewContainer}>
            <View style={styles.reviewIndicator} />
            <Text style={styles.modalTitle}>Rate Helper</Text>
            <Text style={styles.modalSubtitle}>How was your repair resolution experience?</Text>

            {/* Premium Star Selector */}
            <View style={styles.starRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={star} onPress={() => setRating(star)} activeOpacity={0.7}>
                  <Text style={[styles.starText, star <= rating ? styles.starActive : styles.starInactive]}>
                    ★
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Comment Area */}
            <TextInput
              style={styles.reviewInput}
              placeholder="Describe your provider experience here (optional)..."
              placeholderTextColor={Colors.textMuted}
              value={comment}
              onChangeText={setComment}
              multiline
              numberOfLines={4}
            />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.cancelBtn]} 
                onPress={() => setReviewModalVisible(false)}
                disabled={submittingReview}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelBtnText}>Skip</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.modalBtn, styles.submitBtn]} 
                onPress={handleSubmitReview}
                disabled={submittingReview}
                activeOpacity={0.8}
              >
                {submittingReview ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <Text style={styles.submitBtnText}>Submit Rating</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* CHAT MODAL */}
      <ChatModal
        visible={chatVisible}
        onClose={() => setChatVisible(false)}
        bookingId={bookingId}
        senderId={booking?.customerId || 'anon'}
        senderName="Customer"
        recipientName={booking?.providerName || "Technician Helper"}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  backBtn: { padding: Spacing.xs },
  backArrow: { fontSize: 22, fontWeight: '700', color: Colors.text },
  headerTitle: { fontSize: 16, fontWeight: '900', color: Colors.text },
  scroll: { padding: Spacing.xl },

  // Interactive Map Frames
  mapFrame: {
    height: 240, borderRadius: Radius.xl, borderWidth: 1.5, borderColor: Colors.border,
    overflow: 'hidden', marginBottom: Spacing.xl, position: 'relative', ...Shadows.sm,
  },
  destinationIcon: {
    backgroundColor: Colors.surface, padding: 6, borderRadius: Radius.lg,
    borderWidth: 2, borderColor: Colors.primary, ...Shadows.glow,
  },
  providerMarkerPin: {
    backgroundColor: Colors.primaryBg, padding: 6, borderRadius: Radius.lg,
    borderWidth: 2, borderColor: Colors.primaryDark, ...Shadows.glow,
  },
  mapHud: {
    position: 'absolute', top: Spacing.sm, left: Spacing.sm, right: Spacing.sm,
    backgroundColor: 'rgba(9, 13, 22, 0.85)', borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  hudTitle: { fontSize: 9, fontWeight: '900', color: Colors.primary, letterSpacing: 0.8 },
  hudSub: { fontSize: 11, fontWeight: '700', color: '#FFF', marginTop: 2 },

  // Status hero
  statusHero: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing['2xl'],
    alignItems: 'center', borderWidth: 1, borderColor: Colors.border,
    ...Shadows.sm, marginBottom: Spacing.xl,
  },
  statusTitle: { fontSize: 18, fontWeight: '900', color: Colors.text, textAlign: 'center' },
  statusSubtitle: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', marginTop: Spacing.xs, lineHeight: 18, fontWeight: '500' },
  liveRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: Spacing.lg,
    backgroundColor: Colors.primaryBg, paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.full,
    borderWidth: 1, borderColor: Colors.primaryMuted,
  },
  liveText: { fontSize: 9, color: Colors.primaryDark, fontWeight: '900', letterSpacing: 0.8 },
  
  // Provider card
  providerCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface,
    borderRadius: Radius.xl, padding: Spacing.lg, gap: Spacing.md,
    borderWidth: 1.5, borderColor: Colors.primaryMuted, marginBottom: Spacing.xl, ...Shadows.sm,
  },
  provAvatar: {
    width: 44, height: 44, borderRadius: Radius.xl, backgroundColor: Colors.primaryBg,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.primaryMuted
  },
  provTitle: { fontSize: 10, color: Colors.textMuted, fontWeight: '800', letterSpacing: 0.5 },
  provName: { fontSize: 14, fontWeight: '800', color: Colors.text },
  provMeta: { fontSize: 11, color: Colors.primary, marginTop: 2, fontWeight: '700' },
  chatCircle: {
    width: 40, height: 40, borderRadius: Radius.lg, backgroundColor: Colors.primaryBg,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.primaryMuted
  },
  
  // Timeline stepper
  timelineHeader: { fontSize: 15, fontWeight: '800', color: Colors.text, letterSpacing: -0.3, marginBottom: Spacing.lg },
  timelineContainer: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.xl,
    borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
  },
  tlStep: { flexDirection: 'row', alignItems: 'flex-start', minHeight: 60 },
  tlLeft: { width: 32, alignItems: 'center' },
  tlDot: {
    width: 26, height: 26, borderRadius: 13, backgroundColor: Colors.borderLight,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: Colors.border,
  },
  tlDotActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  tlDotCurrent: { backgroundColor: Colors.primaryDark, borderColor: Colors.primaryDark, ...Shadows.glow },
  tlIcon: { fontSize: 11 },
  tlLine: { width: 2, flex: 1, backgroundColor: Colors.border, marginVertical: 4 },
  tlLineActive: { backgroundColor: Colors.primary },
  tlContent: { flex: 1, paddingLeft: Spacing.md, paddingBottom: Spacing.md },
  tlLabel: { fontSize: 13, fontWeight: '700' },
  tlLabelInactive: { color: Colors.textMuted },
  tlLabelActive: { color: Colors.text },
  tlSub: { fontSize: 11, color: Colors.primary, marginTop: 2, fontWeight: '700' },
  tlPhaseBadge: {
    backgroundColor: Colors.borderLight, paddingHorizontal: 6, paddingVertical: 3, borderRadius: Radius.sm,
  },
  tlPhase: { fontSize: 8, fontWeight: '800', color: Colors.textMuted, letterSpacing: 0.5 },

  cancelBookingGhostBtn: {
    alignItems: 'center', justifyContent: 'center', paddingVertical: 14,
    borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.lg, marginTop: Spacing.md,
  },
  cancelBookingGhostText: { fontSize: 13, fontWeight: '800', color: Colors.textSecondary },

  // Fallback views
  fallbackContent: { padding: Spacing.xl, alignItems: 'center' },
  fallbackIcon: {
    width: 90, height: 90, borderRadius: Radius.xl, backgroundColor: 'rgba(239, 68, 68, 0.1)',
    alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xl, marginTop: Spacing.xl,
    borderWidth: 1.5, borderColor: 'rgba(239, 68, 68, 0.2)'
  },
  fallbackTitle: { fontSize: 20, fontWeight: '900', color: Colors.text, textAlign: 'center', letterSpacing: -0.5 },
  fallbackSub: { fontSize: 13, color: Colors.textSecondary, marginTop: Spacing.xs, textAlign: 'center', lineHeight: 19, fontWeight: '500' },
  pipelineRow: { flexDirection: 'row', alignItems: 'center', marginVertical: Spacing.xl },
  pipeItem: { flexDirection: 'row', alignItems: 'center' },
  pipeChip: { backgroundColor: Colors.primaryBg, paddingHorizontal: 12, paddingVertical: 6, borderRadius: Radius.full, borderWidth: 1, borderColor: Colors.primaryMuted },
  pipeText: { fontSize: 10, fontWeight: '800', color: Colors.primaryDark, letterSpacing: 0.5 },
  
  logCard: {
    backgroundColor: '#0F172A', borderRadius: Radius.xl, padding: Spacing.xl, width: '100%',
    marginBottom: Spacing.xl, ...Shadows.glow,
  },
  logTitle: { fontSize: 12, fontWeight: '800', color: '#EF4444', marginBottom: Spacing.lg, letterSpacing: 0.5 },
  logEntry: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md, marginBottom: Spacing.lg },
  logDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
  logText: { fontSize: 12, color: '#94A3B8', lineHeight: 18, fontWeight: '600' },
  logTime: { fontSize: 10, color: '#475569', marginTop: 2, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  
  candidateCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.xl, width: '100%',
    borderWidth: 1, borderColor: Colors.border, ...Shadows.sm, marginBottom: Spacing.xl,
  },
  candidateTitle: { fontSize: 13, fontWeight: '800', color: Colors.text, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: Spacing.lg },
  candidateRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md, borderRadius: Radius.lg, marginBottom: Spacing.sm,
    borderWidth: 1.5, borderColor: 'transparent'
  },
  candSelected: { backgroundColor: Colors.primaryBg, borderColor: Colors.primaryMuted },
  candAvatar: {
    width: 38, height: 38, borderRadius: Radius.md, backgroundColor: Colors.borderLight,
    alignItems: 'center', justifyContent: 'center',
  },
  candAvatarText: { fontSize: 13, fontWeight: '800', color: Colors.textSecondary },
  candName: { fontSize: 13, fontWeight: '800', color: Colors.text },
  candMeta: { fontSize: 11, color: Colors.textMuted, marginTop: 2, fontWeight: '500' },

  cancelRequestBtn: {
    alignItems: 'center', justifyContent: 'center', paddingVertical: 14, width: '100%',
    borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.lg, marginTop: Spacing.md,
  },
  cancelRequestText: { fontSize: 13, fontWeight: '800', color: Colors.textSecondary },

  // Modal Review Invoicing style
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(9, 13, 22, 0.75)', justifyContent: 'center', alignItems: 'center',
    padding: Spacing.xl,
  },
  reviewContainer: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.xl, width: '100%',
    borderWidth: 1.5, borderColor: Colors.primaryMuted, ...Shadows.md, alignItems: 'center',
  },
  reviewIndicator: {
    width: 36, height: 5, borderRadius: 2.5, backgroundColor: Colors.border, marginBottom: Spacing.lg,
  },
  modalTitle: { fontSize: 18, fontWeight: '900', color: Colors.text, letterSpacing: -0.3 },
  modalSubtitle: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', marginTop: 4, marginBottom: Spacing.xl, fontWeight: '500' },
  starRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.xl },
  starText: { fontSize: 44 },
  starActive: { color: '#F59E0B' },
  starInactive: { color: Colors.border },
  reviewInput: {
    width: '100%', backgroundColor: Colors.bg, borderWidth: 1, borderColor: Colors.border,
    borderRadius: Radius.lg, padding: Spacing.md, fontSize: 13, color: Colors.text,
    minHeight: 80, textAlignVertical: 'top', marginBottom: Spacing.xl, fontWeight: '500',
  },
  modalBtnRow: { flexDirection: 'row', gap: Spacing.md, width: '100%' },
  modalBtn: { flex: 1, paddingVertical: 14, borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center' },
  cancelBtn: { backgroundColor: Colors.bg, borderWidth: 1.5, borderColor: Colors.border },
  cancelBtnText: { fontSize: 13, fontWeight: '800', color: Colors.textSecondary },
  submitBtn: { backgroundColor: Colors.primary, ...Shadows.glow },
  submitBtnText: { fontSize: 13, fontWeight: '800', color: '#FFF' },
});
