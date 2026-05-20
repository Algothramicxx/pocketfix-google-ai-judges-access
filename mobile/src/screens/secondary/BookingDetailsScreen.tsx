import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, Linking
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
});
