import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, Linking, Image
} from 'react-native';
import { doc, onSnapshot, updateDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import StatusChip from '../../components/StatusChip';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/authStore';
import { useTranslation } from 'react-i18next';

const TIMELINE_STEPS = [
  { key: 'requested', icon: '📋' },
  { key: 'accepted', icon: '🤝' },
  { key: 'en_route', icon: '🚗' },
  { key: 'in_progress', icon: '🔧' },
  { key: 'completed', icon: '✅' },
];

export default function BookingDetailsScreen({ route, navigation }: any) {
  const { bookingId } = route.params || {};
  const user = useAuthStore((s) => s.user);
  const role = useAuthStore((s) => s.role);
  const insets = useSafeAreaInsets();
  const { t, i18n } = useTranslation();
  const isUrdu = i18n.language === 'ur';
  const textAlignment = isUrdu ? 'right' : 'left';
  const flexDirection = isUrdu ? 'row-reverse' : 'row';

  const [booking, setBooking] = useState<any>(null);
  const [otherUser, setOtherUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!bookingId) {
      setLoading(false);
      return;
    }

    const unsub = onSnapshot(doc(db, 'bookings', bookingId), async (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setBooking(data);

        // Fetch other participant profile
        const targetId = role === 'customer' ? data.providerId : data.customerId;
        const targetCollection = role === 'customer' ? 'providers' : 'customers';

        if (targetId) {
          try {
            const userSnap = await getDoc(doc(db, targetCollection, targetId));
            if (userSnap.exists()) {
              setOtherUser({ id: targetId, ...userSnap.data() });
            } else {
              setOtherUser({
                id: targetId,
                name: role === 'customer' ? data.providerName || 'Provider' : data.customerName || 'Client',
                phone: data.providerPhone || data.customerPhone || ''
              });
            }
          } catch (err) {
            setOtherUser({
              id: targetId,
              name: role === 'customer' ? data.providerName || 'Provider' : data.customerName || 'Client'
            });
          }
        }
      }
      setLoading(false);
    }, (err) => {
      console.error("Booking detail sync failed:", err);
      setLoading(false);
    });

    return () => unsub();
  }, [bookingId, role]);

  const handleUpdateStatus = async (newStatus: string) => {
    if (!bookingId) return;
    setUpdating(true);
    try {
      await updateDoc(doc(db, 'bookings', bookingId), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });
      Alert.alert(
        t('provider.statusUpdatedTitle'),
        t('provider.statusUpdatedMsg') + newStatus.replace('_', ' ').toUpperCase()
      );
    } catch (e: any) {
      Alert.alert(
        t('provider.statusUpdatedError'),
        e.message
      );
    } finally {
      setUpdating(false);
    }
  };

  const handleCancelBooking = async () => {
    Alert.alert(
      t('bookingDetails.cancelBookingTitle'),
      t('bookingDetails.cancelBookingMsg'),
      [
        { text: t('bookingDetails.noBtn'), style: "cancel" },
        { 
          text: t('bookingDetails.yesCancelBtn'), 
          style: "destructive", 
          onPress: async () => {
            setUpdating(true);
            try {
              await updateDoc(doc(db, 'bookings', bookingId), {
                status: 'cancelled',
                updatedAt: serverTimestamp()
              });
              Alert.alert(
                t('provider.cancelledTitle'),
                t('provider.cancelledMsg')
              );
            } catch (e: any) {
              Alert.alert(
                t('provider.cancellationFailedTitle'),
                e.message
              );
            } finally {
              setUpdating(false);
            }
          }
        }
      ]
    );
  };

  const handleCall = () => {
    const phoneNumber = otherUser?.phone || booking?.providerPhone || booking?.customerPhone;
    if (!phoneNumber) {
      Alert.alert(
        t('provider.cancellationFailedTitle'),
        t('provider.unavailableContactNumber')
      );
      return;
    }
    Linking.openURL(`tel:${phoneNumber}`);
  };

  if (loading) {
    return (
      <View style={styles.loadingBg}>
        <ActivityIndicator size="small" color={Colors.primary} />
        <Text style={styles.loadingText}>{t('bookingDetails.fetchingLog')}</Text>
      </View>
    );
  }

  if (!booking) {
    return (
      <View style={styles.loadingBg}>
        <Text style={{ fontSize: 40, marginBottom: Spacing.md }}>📭</Text>
        <Text style={styles.loadingText}>{t('bookingDetails.notFound')}</Text>
        <TouchableOpacity style={styles.backBtnHeader} onPress={() => navigation.goBack()}>
          <Text style={{ color: Colors.primary, fontWeight: '700' }}>{t('bookingDetails.return')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const otherParticipantName = otherUser?.name || booking?.providerName || booking?.customerName || t('home.guest');
  const serviceTitle = t('home.serviceList.' + booking.serviceType, { defaultValue: (booking.serviceType || booking.parsedIntent?.service || 'Specialized Service').replace(/_/g, ' ') });
  
  // Financial parameters
  const finalPrice = booking.price || booking.estimatedCost || 2500;
  const providerPayout = booking.payout || Math.round(finalPrice * 0.85);

  const isCompleted = booking.status === 'completed';
  const isCancellable = ['requested', 'dispatched', 'accepted'].includes(booking.status);
  const esc = booking.escalationContext || booking.parsedIntent?.escalationContext;

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      
      {/* Header */}
      <View style={[styles.header, isUrdu && { flexDirection: 'row-reverse' }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtnHeader} activeOpacity={0.7}>
          <Text style={styles.backTextHeader}>{isUrdu ? '→' : '←'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('bookingDetails.headerTitle')}</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]} showsVerticalScrollIndicator={false}>
        
        {/* Top Summary Card */}
        <View style={styles.summaryCard}>
          <View style={[styles.rowBetween, isUrdu && { flexDirection: 'row-reverse' }]}>
            <Text style={[styles.serviceTitle, { textAlign: textAlignment }]}>{serviceTitle}</Text>
            <StatusChip status={booking.status} size="md" />
          </View>
          <Text style={[styles.bookingIdLabel, { textAlign: textAlignment }]}>
            {t('provider.jobs.bookingId', { id: bookingId?.slice(-8).toUpperCase() })}
          </Text>
          <Text style={[styles.timestampLabel, { textAlign: textAlignment }]}>
            {t('bookingDetails.loggedTime', { time: booking.createdAt?.toDate?.()?.toLocaleString() || t('provider.jobs.justNow') })}
          </Text>
          
          <View style={styles.divider} />
          
          <View style={[styles.rowBetween, isUrdu && { flexDirection: 'row-reverse' }]}>
            <Text style={styles.priceLabel}>
              {role === 'customer' ? t('bookingDetails.totalCost') : t('bookingDetails.earningsPayout')}
            </Text>
            <Text style={styles.priceVal}>
              Rs. {role === 'customer' ? finalPrice.toLocaleString() : providerPayout.toLocaleString()}
            </Text>
          </View>
        </View>

        {/* Participant details */}
        <Text style={[styles.sectionHeader, { textAlign: textAlignment }]}>
          {role === 'customer' ? t('bookingDetails.assignedPartner') : t('bookingDetails.clientProfile')}
        </Text>
        <View style={styles.detailsCard}>
          <View style={[styles.userRow, isUrdu && { flexDirection: 'row-reverse' }]}>
            <View style={styles.userAvatar}>
              <Text style={styles.avatarText}>{otherParticipantName[0].toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1, alignItems: isUrdu ? 'flex-end' : 'flex-start' }}>
              <Text style={styles.userName}>{otherParticipantName}</Text>
              <Text style={styles.userRoleText}>
                {role === 'customer' ? t('bookingDetails.professionalSpecialist') : t('bookingDetails.verifiedCustomer')}
              </Text>
            </View>
          </View>
          
          <View style={[styles.buttonRow, isUrdu && { flexDirection: 'row-reverse' }]}>
            <TouchableOpacity 
              style={[styles.actionBtn, { backgroundColor: Colors.primaryBg, borderColor: Colors.primaryMuted }]}
              onPress={() => navigation.navigate('ChatScreen', {
                bookingId,
                otherUserId: role === 'customer' ? booking.providerId : booking.customerId,
                otherUserRole: role === 'customer' ? 'provider' : 'customer'
              })}
              activeOpacity={0.8}
            >
              <Text style={[styles.actionBtnText, { color: Colors.primary }]}>{t('bookingDetails.messageBtn')}</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.actionBtn, { backgroundColor: Colors.borderLight, borderColor: Colors.border }]}
              onPress={handleCall}
              activeOpacity={0.8}
            >
              <Text style={[styles.actionBtnText, { color: Colors.text }]}>{t('bookingDetails.callBtn')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Booking Details / Locations */}
        <Text style={[styles.sectionHeader, { textAlign: textAlignment }]}>{t('bookingDetails.serviceParameters')}</Text>
        <View style={styles.detailsCard}>
          <View style={{ alignItems: isUrdu ? 'flex-end' : 'flex-start' }}>
            <Text style={[styles.paramTitle, { textAlign: textAlignment }]}>{t('bookingDetails.addressDescription')}</Text>
            <Text style={[styles.paramText, { textAlign: textAlignment }]}>
              {booking.address || booking.customerLocation?.address || t('common.fallbackAddress')}
            </Text>
          </View>

          {booking.customerInstructions && (
            <View style={[styles.paramItem, { marginTop: Spacing.md, alignItems: isUrdu ? 'flex-end' : 'flex-start' }]}>
              <Text style={[styles.paramTitle, { textAlign: textAlignment }]}>{t('bookingDetails.specialInstructions')}</Text>
              <Text style={[styles.paramText, { textAlign: textAlignment }]}>{booking.customerInstructions}</Text>
            </View>
          )}
        </View>

        {/* AI Hybrid Assist Console */}
        {esc ? (
          <View style={{ marginBottom: Spacing.lg }}>
            <Text style={[styles.sectionHeader, { textAlign: textAlignment }]}>
              🤖 {t('bookingDetails.aiAssistConsole', { defaultValue: 'AI Assisted Repair Console' })}
            </Text>
            <View style={[styles.detailsCard, styles.aiConsoleCard]}>
              {/* Glowing Header Badges */}
              <View style={[styles.rowBetween, { marginBottom: Spacing.md, flexDirection: flexDirection }]}>
                <View style={styles.aiBadge}>
                  <Text style={styles.aiBadgeText}>🤖 AI TELEMETRY ACTIVE</Text>
                </View>
                <View style={[styles.riskBadge, { backgroundColor: esc.riskLevel === 'high' ? Colors.errorBg : esc.riskLevel === 'medium' ? Colors.warningBg : Colors.successBg }]}>
                  <Text style={[styles.riskBadgeText, { color: esc.riskLevel === 'high' ? Colors.error : esc.riskLevel === 'medium' ? Colors.warning : Colors.success }]}>
                    {(esc.riskLevel || 'medium').toUpperCase()} RISK
                  </Text>
                </View>
              </View>

              {/* Title & Before Image */}
              <Text style={[styles.aiIssueTitle, { textAlign: textAlignment }]}>{esc.title || 'Visual Repair Session'}</Text>
              <Text style={[styles.aiDiagnosisText, { textAlign: textAlignment }]}>{esc.diagnosis || 'AI assisted home repair diagnosis.'}</Text>

              {esc.beforeImage ? (
                <View style={styles.beforeImageContainer}>
                  <Image source={{ uri: esc.beforeImage }} style={styles.beforeImage} resizeMode="cover" />
                  <View style={styles.beforeImageLabel}>
                    <Text style={styles.beforeImageLabelText}>📷 ORIGINAL DIAGNOSIS PHOTO</Text>
                  </View>
                </View>
              ) : null}

              {/* Value Insight Banner */}
              <View style={styles.insightBanner}>
                <Text style={[styles.insightText, { textAlign: textAlignment }]}>
                  💡 {role === 'customer' ? 'Your active' : 'Client attempted'} DIY session was escalated at Step {esc.currentStepIndex}. Completed {esc.completedSteps?.length || 0} step(s) before professional assistance was requested.
                </Text>
              </View>

              {/* Tools Section */}
              {esc.requiredTools && esc.requiredTools.length > 0 ? (
                <View style={{ marginTop: Spacing.md, alignItems: isUrdu ? 'flex-end' : 'flex-start' }}>
                  <Text style={styles.consoleSectionTitle}>🔧 Tools Gathered / Required</Text>
                  <View style={[styles.toolsRow, { flexDirection: flexDirection }]}>
                    {esc.requiredTools.map((tool: string, idx: number) => (
                      <View key={idx} style={styles.toolPill}>
                        <Text style={styles.toolPillText}>{tool}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              {/* Telemetry checklist */}
              <View style={{ marginTop: Spacing.lg, alignItems: isUrdu ? 'flex-end' : 'flex-start' }}>
                <Text style={styles.consoleSectionTitle}>📋 Step History Telemetry</Text>
                
                {/* Completed steps */}
                {esc.completedSteps && esc.completedSteps.length > 0 ? (
                  esc.completedSteps.map((stepStr: string, idx: number) => (
                    <View key={`completed-${idx}`} style={[styles.telemetryRow, { flexDirection: flexDirection }]}>
                      <Text style={styles.telemetryIcon}>✅</Text>
                      <Text style={styles.telemetryTextApproved}>{stepStr}</Text>
                    </View>
                  ))
                ) : null}

                {/* Failed steps / Current struggle */}
                {esc.failedSteps && esc.failedSteps.length > 0 ? (
                  esc.failedSteps.map((stepStr: string, idx: number) => (
                    <View key={`failed-${idx}`} style={[styles.telemetryRow, { flexDirection: flexDirection }]}>
                      <Text style={styles.telemetryIcon}>⚠️</Text>
                      <Text style={styles.telemetryTextFailed}>{stepStr}</Text>
                    </View>
                  ))
                ) : null}

                {(!esc.completedSteps || esc.completedSteps.length === 0) && (!esc.failedSteps || esc.failedSteps.length === 0) ? (
                  <Text style={[styles.noTelemetryText, { textAlign: textAlignment }]}>No steps attempted yet. Session was escalated directly from diagnosis screen.</Text>
                ) : null}
              </View>

              {/* Safety Precautions Alert */}
              {esc.safetyPrecautions && esc.safetyPrecautions.length > 0 ? (
                <View style={[styles.safetyBox, { alignItems: isUrdu ? 'flex-end' : 'flex-start' }]}>
                  <Text style={styles.safetyBoxTitle}>⚠️ Critical Safety Advisories</Text>
                  {esc.safetyPrecautions.map((prec: string, idx: number) => (
                    <Text key={idx} style={[styles.safetyBoxText, { textAlign: textAlignment }]}>• {prec}</Text>
                  ))}
                </View>
              ) : null}

            </View>
          </View>
        ) : null}

        {/* Timeline stepper */}
        <Text style={[styles.sectionHeader, { textAlign: textAlignment }]}>{t('bookingDetails.processStepper')}</Text>
        <View style={styles.detailsCard}>
          {TIMELINE_STEPS.map((step, idx) => {
            const isCompletedStep = idx <= TIMELINE_STEPS.findIndex(s => s.key === booking.status);
            const isCurrentStep = step.key === booking.status;
            
            return (
              <View key={step.key} style={[styles.timelineRow, isUrdu && { flexDirection: 'row-reverse' }]}>
                <View style={styles.tlIndicator}>
                  <View style={[
                    styles.tlDot, 
                    isCompletedStep && styles.tlDotActive, 
                    isCurrentStep && styles.tlDotCurrent
                  ]}>
                    <Text style={{ fontSize: 10, color: '#FFF' }}>{step.icon}</Text>
                  </View>
                  {idx < TIMELINE_STEPS.length - 1 && <View style={[styles.tlLine, isCompletedStep && styles.tlLineActive]} />}
                </View>
                <View style={[styles.tlTextContent, { alignItems: isUrdu ? 'flex-end' : 'flex-start' }]}>
                  <Text style={[styles.tlLabel, isCompletedStep && styles.tlLabelActive, { textAlign: textAlignment }]}>
                    {t('bookingDetails.' + step.key)}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Lifecycle Operations Actions */}
        {updating ? (
          <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: Spacing.xl }} />
        ) : (
          <View style={styles.lifecycleActionsContainer}>
            {/* Customer Cancellation */}
            {role === 'customer' && isCancellable && (
              <TouchableOpacity 
                style={styles.cancelBtn} 
                onPress={handleCancelBooking}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelBtnText}>{t('bookingDetails.cancelBookingRequest')}</Text>
              </TouchableOpacity>
            )}

            {/* Provider Lifecycle Shifts */}
            {role === 'provider' && booking.status === 'accepted' && (
              <TouchableOpacity 
                style={styles.primaryActionBtn} 
                onPress={() => handleUpdateStatus('en_route')}
                activeOpacity={0.8}
              >
                <Text style={styles.primaryActionText}>{t('bookingDetails.startTravelBtn')}</Text>
              </TouchableOpacity>
            )}

            {role === 'provider' && booking.status === 'en_route' && (
              <TouchableOpacity 
                style={styles.primaryActionBtn} 
                onPress={() => handleUpdateStatus('in_progress')}
                activeOpacity={0.8}
              >
                <Text style={styles.primaryActionText}>{t('bookingDetails.arrivedBtn')}</Text>
              </TouchableOpacity>
            )}

            {role === 'provider' && booking.status === 'in_progress' && (
              <TouchableOpacity 
                style={styles.primaryActionBtn} 
                onPress={() => handleUpdateStatus('completed')}
                activeOpacity={0.8}
              >
                <Text style={styles.primaryActionText}>{t('bookingDetails.completeJobBtn')}</Text>
              </TouchableOpacity>
            )}

            {/* Customer Rating Review */}
            {role === 'customer' && isCompleted && (
              <TouchableOpacity 
                style={styles.primaryActionBtn} 
                onPress={() => navigation.navigate('Tracking', { bookingId })}
                activeOpacity={0.8}
              >
                <Text style={styles.primaryActionText}>{t('bookingDetails.rateReviewBtn')}</Text>
              </TouchableOpacity>
            )}

            {/* Global Dispute Triggers */}
            {!['completed', 'cancelled', 'reviewed'].includes(booking.status) && (
              <TouchableOpacity 
                style={styles.disputeBtn} 
                onPress={() => navigation.navigate('Dispute', { bookingId })}
                activeOpacity={0.8}
              >
                <Text style={styles.disputeBtnText}>{t('bookingDetails.disputeBtn')}</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: Colors.bg },
  loadingBg: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.bg },
  loadingText: { fontSize: 13, color: Colors.textMuted, marginTop: Spacing.md, fontWeight: '600' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  backBtnHeader: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.bg,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border,
  },
  backTextHeader: { fontSize: 20, fontWeight: '700', color: Colors.textSecondary },
  headerTitle: { ...Typography.h3, fontWeight: '900', color: Colors.text },
  scroll: { padding: Spacing.xl },
  summaryCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.xl,
    borderWidth: 1, borderColor: Colors.border, ...Shadows.sm, marginBottom: Spacing.lg,
  },
  serviceTitle: { ...Typography.h2, color: Colors.text, textTransform: 'capitalize' },
  bookingIdLabel: { fontSize: 11, fontWeight: '700', color: Colors.textMuted, marginTop: Spacing.xs },
  timestampLabel: { fontSize: 10, fontWeight: '500', color: Colors.textMuted, marginTop: 2 },
  divider: { height: 1, backgroundColor: Colors.borderLight, marginVertical: Spacing.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  priceLabel: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },
  priceVal: { fontSize: 18, fontWeight: '900', color: Colors.primary },
  sectionHeader: { fontSize: 13, fontWeight: '900', color: Colors.textMuted, marginBottom: Spacing.sm, textTransform: 'uppercase', letterSpacing: 0.5 },
  detailsCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg,
    borderWidth: 1, borderColor: Colors.border, ...Shadows.sm, marginBottom: Spacing.lg,
  },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  userAvatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primaryMuted,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: Colors.primary,
  },
  avatarText: { fontSize: 16, fontWeight: '800', color: Colors.primaryDark },
  userName: { fontSize: 15, fontWeight: '800', color: Colors.text },
  userRoleText: { fontSize: 11, color: Colors.textMuted, fontWeight: '600', marginTop: 2 },
  buttonRow: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md },
  actionBtn: {
    flex: 1, height: 40, borderRadius: Radius.md, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center',
  },
  actionBtnText: { fontSize: 13, fontWeight: '800' },
  paramItem: {},
  paramTitle: { fontSize: 12, fontWeight: '800', color: Colors.textSecondary, marginBottom: 4 },
  paramText: { fontSize: 13, color: Colors.text, lineHeight: 18, fontWeight: '500' },
  // Timeline styles
  timelineRow: { flexDirection: 'row', gap: Spacing.lg, minHeight: 48 },
  tlIndicator: { alignItems: 'center' },
  tlDot: {
    width: 24, height: 24, borderRadius: 12, backgroundColor: Colors.border,
    alignItems: 'center', justifyContent: 'center', zIndex: 2,
  },
  tlDotActive: { backgroundColor: Colors.primaryBg, borderWidth: 1.5, borderColor: Colors.primaryMuted },
  tlDotCurrent: { backgroundColor: Colors.primary, ...Shadows.glow },
  tlLine: { width: 2, flex: 1, backgroundColor: Colors.border, marginVertical: -2, zIndex: 1 },
  tlLineActive: { backgroundColor: Colors.primary },
  tlTextContent: { flex: 1, paddingTop: 3 },
  tlLabel: { fontSize: 13, fontWeight: '600', color: Colors.textMuted },
  tlLabelActive: { color: Colors.text, fontWeight: '800' },
  // Buttons
  lifecycleActionsContainer: { gap: Spacing.md, marginTop: Spacing.md },
  primaryActionBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.lg, height: 48,
    alignItems: 'center', justifyContent: 'center', ...Shadows.glow,
  },
  primaryActionText: { color: '#FFF', fontSize: 14, fontWeight: '800' },
  cancelBtn: {
    backgroundColor: Colors.errorBg, borderRadius: Radius.lg, height: 46,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.2)',
  },
  cancelBtnText: { color: Colors.error, fontSize: 13, fontWeight: '800' },
  disputeBtn: {
    backgroundColor: 'transparent', height: 40, alignItems: 'center', justifyContent: 'center',
  },
  disputeBtnText: { color: Colors.textMuted, fontSize: 12, fontWeight: '700', textDecorationLine: 'underline' },
  aiConsoleCard: {
    borderColor: 'rgba(124, 58, 237, 0.3)',
    borderWidth: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  aiBadge: {
    backgroundColor: Colors.primaryBg,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: Radius.sm,
  },
  aiBadgeText: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '800',
  },
  riskBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: Radius.sm,
  },
  riskBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  aiIssueTitle: {
    ...Typography.h3,
    color: Colors.text,
    marginTop: Spacing.sm,
    fontWeight: '800',
  },
  aiDiagnosisText: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
    lineHeight: 18,
    fontWeight: '500',
  },
  beforeImageContainer: {
    marginTop: Spacing.md,
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  beforeImage: {
    width: '100%',
    height: 160,
  },
  beforeImageLabel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingVertical: 4,
    alignItems: 'center',
  },
  beforeImageLabelText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '800',
  },
  insightBanner: {
    backgroundColor: Colors.bg,
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginTop: Spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  insightText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
    lineHeight: 16,
  },
  consoleSectionTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: Colors.text,
    marginBottom: Spacing.sm,
    marginTop: Spacing.xs,
  },
  toolsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  toolPill: {
    backgroundColor: Colors.borderLight,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: Radius.md,
  },
  toolPillText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  telemetryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  telemetryIcon: {
    fontSize: 14,
  },
  telemetryTextApproved: {
    fontSize: 13,
    color: Colors.success,
    fontWeight: '600',
  },
  telemetryTextFailed: {
    fontSize: 13,
    color: Colors.warning,
    fontWeight: '600',
  },
  noTelemetryText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  safetyBox: {
    backgroundColor: Colors.errorBg,
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginTop: Spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.1)',
  },
  safetyBoxTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.error,
    marginBottom: Spacing.xs,
  },
  safetyBoxText: {
    fontSize: 11,
    color: Colors.error,
    lineHeight: 16,
    fontWeight: '600',
  },
});
