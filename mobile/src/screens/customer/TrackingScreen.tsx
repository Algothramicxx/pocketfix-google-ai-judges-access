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
import { useTranslation } from 'react-i18next';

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
  const { t, i18n } = useTranslation();
  const isUrdu = i18n.language === 'ur';
  const textAlignment = isUrdu ? 'right' : 'left';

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
      Alert.alert(t('common.success', 'Success 🎉'), t('tracking.ratingSuccess', 'Thank you for rating your service!'));
      navigation.navigate('ExploreTab');
    } catch (e: any) {
      console.error(e);
      Alert.alert(t('errors.somethingWentWrong', 'Error'), t('tracking.submitReviewError', 'Could not submit review: ') + e.message);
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
        <View style={[styles.header, isUrdu && { flexDirection: 'row-reverse' }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.backBtn}>
            <Text style={styles.backArrow}>{isUrdu ? '→' : '←'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('tracking.aiRecoveryEngine', 'AI Recovery Engine')}</Text>
          <View style={{ width: 28 }} />
        </View>
        
        <ScrollView contentContainerStyle={styles.fallbackContent} showsVerticalScrollIndicator={false}>
          <View style={styles.fallbackIcon}>
            <Animated.Text style={{ fontSize: 44, opacity: pulseAnim }}>🔄</Animated.Text>
          </View>
          <Text style={[styles.fallbackTitle, { textAlign: textAlignment }]}>{t('tracking.orchestratorSelfHealing', 'Orchestrator Self-Healing')}</Text>
          <Text style={[styles.fallbackSub, { textAlign: textAlignment }]}>{t('tracking.providerDeclinedRecovering', 'Original provider declined. Instigating backup candidates...')}</Text>

          {/* Stepper Pipeline */}
          <View style={[styles.pipelineRow, isUrdu && { flexDirection: 'row-reverse' }]}>
            {['OBSERVE', 'REASON', 'RECOVER'].map((p, i) => (
              <View key={p} style={[styles.pipeItem, isUrdu && { flexDirection: 'row-reverse' }]}>
                <View style={[styles.pipeChip, i === 2 && { backgroundColor: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.2)' }]}>
                  <Text style={[styles.pipeText, i === 2 && { color: '#EF4444' }]}>{t('tracking.phases.' + p.toLowerCase(), p)}</Text>
                </View>
                {i < 2 && <Text style={{ color: Colors.textMuted, marginHorizontal: 6, fontWeight: '800' }}>{isUrdu ? '←' : '→'}</Text>}
              </View>
            ))}
          </View>

          {/* System Telemetry Logs */}
          <View style={styles.logCard}>
            <Text style={[styles.logTitle, { textAlign: textAlignment }]}>{t('tracking.liveTelemetryLogs', '● Live Telemetry Logs')}</Text>
            <View style={[styles.logEntry, isUrdu && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.logDot, { backgroundColor: Colors.error }]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.logText, { textAlign: textAlignment }]}>{t('tracking.matchRejectedFailover', 'Provider match rejected/timed out. Failover process initiated.')}</Text>
                <Text style={[styles.logTime, { textAlign: textAlignment }]}>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</Text>
              </View>
            </View>
            <View style={[styles.logEntry, isUrdu && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.logDot, { backgroundColor: Colors.primary }]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.logText, { textAlign: textAlignment }]}>{t('tracking.reroutingMatchmaking', 'Rerouting matchmaking query to next top-ranked local provider...')}</Text>
                <Text style={[styles.logTime, { textAlign: textAlignment }]}>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</Text>
              </View>
            </View>
          </View>

          {/* Backup Candidates Analysis Card */}
          <View style={styles.candidateCard}>
            <Text style={[styles.candidateTitle, { textAlign: textAlignment }]}>{t('tracking.dynamicCandidateEvaluation', 'Dynamic Candidate Evaluation')}</Text>
            
            <View style={[styles.candidateRow, isUrdu && { flexDirection: 'row-reverse' }]}>
              <View style={styles.candAvatar}><Text style={styles.candAvatarText}>MT</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.candName, { textAlign: textAlignment }]}>{t('tracking.michaelMechanic')}</Text>
                <Text style={[styles.candMeta, { textAlign: textAlignment }]}>{t('tracking.candMeta1')}</Text>
              </View>
              <Text style={{ color: Colors.textMuted, fontSize: 13, fontWeight: '700' }}>{t('tracking.skipped', 'Skipped')}</Text>
            </View>
            
            <View style={[styles.candidateRow, styles.candSelected, isUrdu && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.candAvatar, { backgroundColor: Colors.primaryBg }]}><Text style={[styles.candAvatarText, { color: Colors.primaryDark }]}>SK</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.candName, { color: Colors.primaryDark, textAlign: textAlignment }]}>{t('tracking.sarahAcSpecialist')}</Text>
                <Text style={[styles.candMeta, { color: Colors.primary, textAlign: textAlignment }]}>{t('tracking.candMeta2')}</Text>
              </View>
              <Text style={{ color: Colors.success, fontWeight: '900', fontSize: 13 }}>{t('tracking.selected', 'SELECTED')}</Text>
            </View>
          </View>
          
          <TouchableOpacity
            style={styles.cancelRequestBtn}
            activeOpacity={0.8}
            onPress={() => {
              Alert.alert(
                t('tracking.cancelConfirmTitle', 'Cancel Request'),
                t('tracking.cancelConfirmMsg', 'Are you sure you want to cancel? PocketFix dispatch operations are free, but high cancel rates lower priority dispatcher standing.'),
                [
                  { text: t('tracking.keepMatching', 'Keep Matching'), style: "cancel" },
                  { 
                    text: t('tracking.yesCancel', 'Yes, Cancel'), 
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
            <Text style={styles.cancelRequestText}>{t('tracking.cancelMatching', 'Cancel Matching Request')}</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  const hasCoordinates = booking?.customerLocation?.lat && booking?.providerLocation?.lat;

  // ─── Normal Tracking View ───
  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      <View style={[styles.header, isUrdu && { flexDirection: 'row-reverse' }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.backBtn}>
          <Text style={styles.backArrow}>{isUrdu ? '→' : '←'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('tracking.matchProgress', 'Match Progress')}</Text>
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
                title={t('tracking.homeAddress', 'Your Home Address')}
                description={t('tracking.specialistDestinationPin', 'Specialist Destination Pin')}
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
                  title={booking.providerName || t('tracking.helper', 'Helper')}
                  description={t('tracking.technicianLiveLocation', 'Technician live location')}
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
                {status === 'en_route' ? '🚗 ' + t('tracking.enRouteUpper', 'EN ROUTE') : status === 'in_progress' ? '🔧 ' + t('tracking.workingUpper', 'WORKING') : '📡 ' + t('tracking.dispatchedUpper', 'DISPATCHED')}
              </Text>
              {status === 'en_route' && (
                <Text style={styles.hudSub}>
                  {t('tracking.remainingEta', 'Remaining: {{distance}} km · {{eta}} mins', { distance: booking.distance?.toFixed(1) || '0.8', eta: booking.eta || '12' })}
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
            {status === 'completed' ? t('tracking.serviceCompleted', 'Service Completed!') :
             status === 'en_route' ? t('tracking.providerEnRoute', 'Provider en route') :
             status === 'in_progress' ? t('tracking.repairsInProgress', 'Repairs in progress') : t('tracking.aiMatchmakingActive', 'AI matchmaking active...')}
          </Text>
          <Text style={styles.statusSubtitle}>
            {status === 'completed' ? t('tracking.rateHelperBelow', 'Please rate your technician helper below.') :
             status === 'en_route' ? t('tracking.providerDrivingEta', 'Technician is driving along the route coordinate path. ETA: ~{{eta}} mins.', { eta: booking?.eta || 12 }) :
             status === 'in_progress' ? t('tracking.providerWorking', 'Technician is addressing your issues.') : t('tracking.securingMatches', 'Orchestration dispatcher securing matches.')}
          </Text>
          {!['completed', 'cancelled_system', 'cancelled'].includes(status) && (
            <View style={[styles.liveRow, isUrdu && { flexDirection: 'row-reverse' }]}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text style={styles.liveText}>{t('tracking.gpsActive', 'GPS TELEMETRY ACTIVE')}</Text>
            </View>
          )}
        </View>

        {/* Dynamic Communication Hub / Active Chat Center Card */}
        {!['completed', 'cancelled_system', 'cancelled'].includes(status) && (
          <View style={styles.commHubCard}>
            <View style={[styles.commHubHeader, isUrdu && { flexDirection: 'row-reverse' }]}>
              <Text style={styles.commHubTitle}>{t('tracking.activeChatCenter', '💬 Active Chat Center')}</Text>
              <View style={[
                styles.commStatusBadge,
                !booking?.providerId ? styles.aiStatusBadge : styles.providerStatusBadge
              ]}>
                <Text style={[
                  styles.commStatusText,
                  !booking?.providerId ? { color: Colors.primaryDark } : { color: Colors.success }
                ]}>
                  {!booking?.providerId ? t('tracking.aiDispatcherActive', 'AI Dispatcher Active') : t('tracking.specialistAssigned', 'Specialist Assigned')}
                </Text>
              </View>
            </View>
            
            <View style={styles.commHubBody}>
              {!booking?.providerId ? (
                <>
                  <Text style={[styles.commHubSub, { textAlign: textAlignment }]}>
                    {t('tracking.aiDispatcherBody', 'Your dispatch is running! Initiate a chat with our AI Orchestration Dispatcher to adjust target details, specify custom issues, or request booking changes.')}
                  </Text>
                  <TouchableOpacity
                    style={styles.commHubBtnPrimary}
                    activeOpacity={0.85}
                    onPress={() => navigation.navigate('AIChat', {
                      prefill: isUrdu
                        ? `میری فعال بکنگ #${bookingId?.slice(-6).toUpperCase()} (${t('home.serviceList.' + (booking?.serviceType || 'Service').toLowerCase().replace(' ', '_'), booking?.serviceType)}) کے بارے میں: `
                        : `Regarding my active booking #${bookingId?.slice(-6).toUpperCase()} (${(booking?.serviceType || 'Service').replace(/_/g, ' ')}): `
                    })}
                  >
                    <Text style={styles.commHubBtnText}>{t('chat.chatAiDispatcher', 'Chat with AI Dispatcher 🤖')}</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <Text style={[styles.commHubSub, { textAlign: textAlignment }]}>
                    {t('tracking.specialistMatchedBody', 'Technician helper matched! You can now communicate directly with your assigned specialist technician to coordinate timeline logistics, access notes, or discuss your repair.')}
                  </Text>
                  <TouchableOpacity
                    style={[styles.commHubBtnPrimary, styles.commHubBtnSuccess]}
                    activeOpacity={0.85}
                    onPress={() => navigation.navigate('ChatScreen', {
                      bookingId,
                      otherUserId: booking?.providerId,
                      otherUserRole: 'provider'
                    })}
                  >
                    <Text style={styles.commHubBtnText}>{t('chat.chatWithSpecialistName', 'Chat with {{name}} ⚡', { name: booking?.providerName || t('chat.chatWithSpecialist', 'Specialist Partner') })}</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        )}

        {/* Assigned Provider Profile Card */}
        {booking?.providerId && (
          <View style={[styles.providerCard, isUrdu && { flexDirection: 'row-reverse' }]}>
            <View style={styles.provAvatar}>
              <Text style={{ fontSize: 18, fontWeight: '900', color: Colors.primaryDark }}>
                {(booking?.providerName || 'Partner').slice(0, 2).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.provTitle, { textAlign: textAlignment }]}>{t('tracking.assignedHelper', 'Assigned Helper')}</Text>
              <Text style={[styles.provName, { textAlign: textAlignment }]}>{booking?.providerName || t('chat.chatWithSpecialist', 'Specialist Partner')}</Text>
              <Text style={[styles.provMeta, { textAlign: textAlignment }]}>⏱ {t('tracking.eta', 'ETA')}: ~{booking?.eta || 12} {t('tracking.mins', 'mins')}</Text>
            </View>
            <TouchableOpacity 
              style={styles.chatCircle}
              onPress={() => navigation.navigate('ChatScreen', {
                bookingId,
                otherUserId: booking?.providerId,
                otherUserRole: 'provider'
              })}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 18 }}>💬</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Dynamic Booking Details summary card block */}
        <TouchableOpacity
          style={[styles.detailsBlockBtn, isUrdu && { flexDirection: 'row-reverse' }]}
          onPress={() => navigation.navigate('BookingDetails', { bookingId })}
          activeOpacity={0.85}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.detailsBlockTitle, { textAlign: textAlignment }]}>{t('booking.bookingDetails', 'View Service Details')}</Text>
            <Text style={[styles.detailsBlockSub, { textAlign: textAlignment }]}>{t('tracking.serviceDetailsSub', 'Address coordinates, itemized price & lifecycle receipts')}</Text>
          </View>
          <Text style={styles.detailsBlockArrow}>{isUrdu ? '← 📋' : '📋 →'}</Text>
        </TouchableOpacity>

        {/* Timeline stepper */}
        <Text style={[styles.timelineHeader, { textAlign: textAlignment }]}>{t('tracking.matchResolutionTimeline', 'Match Resolution Timeline')}</Text>
        <View style={styles.timelineContainer}>
          {TIMELINE.map((step, i) => {
            const reached = i <= currentIdx;
            const current = STATUS_ORDER[i] === status;
            return (
              <View key={step.key} style={[styles.tlStep, isUrdu && { flexDirection: 'row-reverse' }]}>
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
                <View style={[styles.tlContent, isUrdu ? { paddingRight: Spacing.md, paddingLeft: 0 } : { paddingLeft: Spacing.md }]}>
                  <Text style={[styles.tlLabel, reached ? styles.tlLabelActive : styles.tlLabelInactive, { textAlign: textAlignment }]}>
                    {t('tracking.steps.' + step.key, step.label)}
                  </Text>
                  {current && <Text style={[styles.tlSub, { textAlign: textAlignment }]}>{t('tracking.activeStep', 'Currently active step...')}</Text>}
                </View>
                <View style={styles.tlPhaseBadge}>
                  <Text style={styles.tlPhase}>{t('tracking.phases.' + step.phase.toLowerCase(), step.phase)}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Action Controls */}
        <View style={{ marginTop: Spacing.xl }}>
          {status === 'completed' && <AppButton label={t('tracking.rateServiceInvoice', 'Rate Service & Invoice ⭐')} onPress={() => setReviewModalVisible(true)} />}
          {status === 'cancelled_system' && <AppButton label={t('tracking.tryAnotherSearch', 'Try Another Search')} onPress={() => navigation.navigate('ExploreTab')} />}
          {status === 'cancelled' && <AppButton label={t('tracking.backToHome', 'Back to Home')} onPress={() => navigation.navigate('ExploreTab')} />}
          {!['completed', 'cancelled_system', 'cancelled'].includes(status) && (
            <TouchableOpacity
              style={styles.cancelBookingGhostBtn}
              activeOpacity={0.8}
              onPress={() => {
                Alert.alert(
                  t('booking.cancelBooking', 'Cancel Booking'),
                  t('booking.cancelConfirmMsg', 'Are you sure you want to cancel?'),
                  [
                    { text: t('booking.keepMatching', 'No, Keep Match'), style: "cancel" },
                    { 
                      text: t('booking.yesCancel', 'Yes, Cancel'), 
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
              <Text style={styles.cancelBookingGhostText}>{t('tracking.cancelMatching', 'Cancel Matching Request')}</Text>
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
            <Text style={styles.modalTitle}>{t('tracking.rateHelper', 'Rate Helper')}</Text>
            <Text style={styles.modalSubtitle}>{t('tracking.rateHelperSub', 'How was your repair resolution experience?')}</Text>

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
              placeholder={t('tracking.commentPlaceholder', 'Describe your provider experience here (optional)...')}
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
                <Text style={styles.cancelBtnText}>{t('common.cancel', 'Skip')}</Text>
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
                  <Text style={styles.submitBtnText}>{t('tracking.submitRating', 'Submit Rating')}</Text>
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
  commHubCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.lg,
    borderWidth: 1.5, borderColor: Colors.primaryMuted, marginBottom: Spacing.xl, ...Shadows.sm,
  },
  commHubHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight, paddingBottom: Spacing.sm,
    marginBottom: Spacing.md,
  },
  commHubTitle: { fontSize: 13, fontWeight: '900', color: Colors.text },
  commStatusBadge: {
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.sm,
  },
  aiStatusBadge: { backgroundColor: Colors.primaryBg },
  providerStatusBadge: { backgroundColor: Colors.successBg },
  commStatusText: { fontSize: 9, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.5 },
  commHubBody: { gap: Spacing.sm },
  commHubSub: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18, fontWeight: '500' },
  commHubBtnPrimary: {
    backgroundColor: Colors.primary, paddingVertical: Spacing.md, borderRadius: Radius.lg,
    alignItems: 'center', justifyContent: 'center', marginTop: Spacing.xs, ...Shadows.glow,
  },
  commHubBtnSuccess: {
    backgroundColor: Colors.success,
    shadowColor: Colors.success,
  },
  commHubBtnText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  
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

  // Service summary card block style
  detailsBlockBtn: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg,
    borderWidth: 1, borderColor: Colors.border, ...Shadows.sm, marginBottom: Spacing.xl,
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
  },
  detailsBlockTitle: { fontSize: 14, fontWeight: '800', color: Colors.text },
  detailsBlockSub: { fontSize: 11, color: Colors.textMuted, marginTop: 2, fontWeight: '500' },
  detailsBlockArrow: { fontSize: 14, fontWeight: '900', color: Colors.primary },
});
