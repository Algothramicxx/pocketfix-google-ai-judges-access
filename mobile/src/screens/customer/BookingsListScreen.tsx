import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { collection, query, where, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuthStore } from '../../store/authStore';
import StatusChip from '../../components/StatusChip';
import { EmptyState, LoadingState, SkeletonCard } from '../../components/EmptyState';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { useTranslation } from 'react-i18next';

export default function BookingsListScreen({ navigation }: any) {
  const { t, i18n } = useTranslation();
  const isUr = i18n.language === 'ur';
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const user = useAuthStore((s) => s.user);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!user?.uid) return;
    setLoading(true);
    const statuses = tab === 'upcoming'
      ? ['requested', 'dispatched', 'accepted', 'en_route', 'in_progress']
      : ['completed', 'cancelled', 'cancelled_system', 'declined'];
    const q = query(
      collection(db, 'bookings'),
      where('customerId', '==', user.uid),
      where('status', 'in', statuses),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const unsub = onSnapshot(q, (snap) => {
      setBookings(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
  }, [user, tab]);

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.brand}>✦ PocketFix</Text>
        <TouchableOpacity style={styles.avatarBtn}>
          <Text style={styles.avatarText}>{(user?.name || 'U').charAt(0)}</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(['upcoming', 'past'] as const).map((tValue) => (
          <TouchableOpacity key={tValue} style={[styles.tab, tab === tValue && styles.tabActive]} onPress={() => setTab(tValue)}>
            <Text style={[styles.tabText, tab === tValue && styles.tabTextActive]}>
              {tValue === 'upcoming' ? t('booking.tabUpcoming') : t('booking.tabPast')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={{ padding: Spacing.xl }}>
          <SkeletonCard /><SkeletonCard /><SkeletonCard />
        </View>
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={tab === 'upcoming' ? '📋' : '📦'}
          title={tab === 'upcoming' ? t('booking.noUpcomingBookings') : t('booking.noPastBookings')}
          subtitle={t('booking.bookingsEmptySub')}
          action={{ label: t('booking.bookServiceBtn'), onPress: () => navigation.navigate('ExploreTab') }}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {bookings.map((b) => (
            <TouchableOpacity
              key={b.id}
              style={styles.card}
              onPress={() => navigation.navigate('Tracking', { bookingId: b.id })}
              activeOpacity={0.8}
            >
              <View style={styles.cardHeader}>
                <View style={styles.cardIcon}>
                  <Text style={{ fontSize: 18 }}>🔧</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardService, isUr && { textAlign: 'right' }]}>
                    {b.serviceType ? t('home.serviceList.' + b.serviceType) : (b.parsedIntent?.service ? t('home.serviceList.' + b.parsedIntent.service) : t('common.details'))}
                  </Text>
                  <Text style={[styles.cardProvider, isUr && { textAlign: 'right' }]}>
                    {b.providerName || t('booking.noProviderAssigned')}
                  </Text>
                </View>
                <StatusChip status={b.status} size="sm" />
              </View>
              <View style={[styles.cardMeta, isUr && { flexDirection: 'row-reverse' }]}>
                <Text style={styles.metaItem}>📅 {b.createdAt?.toDate?.()?.toLocaleDateString() || t('common.loading')}</Text>
                <Text style={styles.metaItem}>🕐 {b.createdAt?.toDate?.()?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) || ''}</Text>
              </View>
              {tab === 'upcoming' && ['dispatched', 'accepted'].includes(b.status) && (
                <View style={styles.cardActions}>
                  <TouchableOpacity style={styles.actionBtn}>
                    <Text style={[styles.actionText, { color: Colors.primary }]}>{t('booking.reschedule')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.actionBtn, { backgroundColor: Colors.errorBg }]}>
                    <Text style={[styles.actionText, { color: Colors.error }]}>{t('booking.cancel')}</Text>
                  </TouchableOpacity>
                </View>
              )}
            </TouchableOpacity>
          ))}
          <View style={{ height: 100 }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md,
  },
  brand: { ...Typography.h2, color: Colors.primary, fontSize: 20 },
  avatarBtn: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primaryMuted,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '800', color: Colors.primaryDark },
  // Tabs
  tabs: {
    flexDirection: 'row', marginHorizontal: Spacing.xl, backgroundColor: Colors.borderLight,
    borderRadius: Radius.md, padding: 3, marginBottom: Spacing.lg,
  },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: Colors.surface, ...Shadows.sm },
  tabText: { fontSize: 14, fontWeight: '600', color: Colors.textMuted },
  tabTextActive: { color: Colors.primary, fontWeight: '700' },
  scroll: { paddingHorizontal: Spacing.xl },
  // Cards
  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg,
    marginBottom: Spacing.md, borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.md },
  cardIcon: {
    width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.primaryBg,
    alignItems: 'center', justifyContent: 'center',
  },
  cardService: { fontSize: 16, fontWeight: '700', color: Colors.text, textTransform: 'capitalize' },
  cardProvider: { fontSize: 13, color: Colors.textMuted, marginTop: 1 },
  cardMeta: { flexDirection: 'row', gap: Spacing.lg },
  metaItem: { fontSize: 13, color: Colors.textSecondary },
  cardActions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  actionBtn: {
    flex: 1, backgroundColor: Colors.primaryBg, borderRadius: Radius.sm,
    paddingVertical: 10, alignItems: 'center',
  },
  actionText: { fontWeight: '700', fontSize: 13 },
});
