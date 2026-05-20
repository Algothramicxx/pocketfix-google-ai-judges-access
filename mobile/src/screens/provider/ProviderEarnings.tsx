import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuthStore } from '../../store/authStore';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { useTranslation } from 'react-i18next';

export default function ProviderEarnings() {
  const { t, i18n } = useTranslation();
  const isUrdu = i18n.language === 'ur';
  const textAlignment = isUrdu ? 'right' : 'left';

  const user = useAuthStore(state => state.user);
  const [completedJobs, setCompletedJobs] = useState<any[]>([]);
  const [allJobs, setAllJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) return;

    // Listen to all jobs for analytics
    const qAll = query(
      collection(db, 'bookings'),
      where('providerId', '==', user.uid)
    );
    
    const unsub = onSnapshot(qAll, (snap) => {
      const jobs = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
      setAllJobs(jobs);
      setCompletedJobs(jobs.filter(j => j.status === 'completed'));
      setLoading(false);
    });

    return () => unsub();
  }, [user]);

  if (loading) {
    return (
      <View style={[styles.bg, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  // Calculate dynamic stats
  const totalNet = completedJobs.reduce((acc, job) => acc + (job.price || job.baseRate || 1500), 0);
  const averageJob = completedJobs.length > 0 ? totalNet / completedJobs.length : 0;
  
  // Basic mock hours calculation (assumes 1.5h per job on average)
  const hoursOnline = (completedJobs.length * 1.5).toFixed(1);

  // Acceptance rate (completed + in_progress + en_route vs cancelled/declined)
  const nonPendingJobs = allJobs.filter(j => j.status !== 'dispatched' && j.status !== 'pending');
  const acceptedJobs = nonPendingJobs.filter(j => ['accepted', 'en_route', 'in_progress', 'completed'].includes(j.status));
  const acceptanceRate = nonPendingJobs.length > 0 ? Math.round((acceptedJobs.length / nonPendingJobs.length) * 100) : 100;

  // Cancellation rate
  const providerCancelled = allJobs.filter(j => j.status === 'provider_cancelled');
  const cancellationRate = allJobs.length > 0 ? ((providerCancelled.length / allJobs.length) * 100).toFixed(1) : '0.0';

  // Dynamic weekly chart data based on completed jobs timestamps
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const todayDate = new Date();
  
  const weeklyData = days.map((day, index) => {
    // Determine the actual amount for this day in the last 7 days
    const dayJobs = completedJobs.filter(job => {
      if (!job.updatedAt) return false;
      const date = job.updatedAt.toDate ? job.updatedAt.toDate() : new Date(job.updatedAt);
      return date.getDay() === index && (todayDate.getTime() - date.getTime() < 7 * 24 * 60 * 60 * 1000);
    });
    const amount = dayJobs.reduce((acc, job) => acc + (job.price || job.baseRate || 1500), 0);
    return { day, amount, height: Math.max(10, (amount / Math.max(totalNet, 1000)) * 100) };
  });

  // Reorder weekly data to start from 6 days ago to today
  const sortedWeeklyData = [];
  for (let i = 6; i >= 0; i--) {
    const targetDayIndex = (todayDate.getDay() - i + 7) % 7;
    sortedWeeklyData.push(weeklyData[targetDayIndex]);
  }

  // Performance Insights Logic
  const bestDayData = [...weeklyData].sort((a, b) => b.amount - a.amount)[0];
  const bestDayInsight = bestDayData.amount > 0 
    ? t('provider.earnings.bestDayInsight', { day: t(`days.${bestDayData.day}`), amount: bestDayData.amount })
    : t('provider.earnings.noDayInsight');

  const cancellationImpact = allJobs.length > 0 && providerCancelled.length > 0
    ? t('provider.earnings.cancellationImpactBad', { rate: cancellationRate })
    : t('provider.earnings.cancellationImpactGood');

  return (
    <ScrollView style={styles.bg} contentContainerStyle={styles.container}>
      <Text style={[styles.headerTitle, { textAlign: textAlignment }]}>
        {t('provider.earnings.headerTitle')}
      </Text>

      {/* Revenue summary dashboard */}
      <View style={styles.summaryCard}>
        <View style={[styles.summaryRow, isUrdu && { flexDirection: 'row-reverse' }]}>
          <View style={{ alignItems: isUrdu ? 'flex-end' : 'flex-start' }}>
            <Text style={[styles.summaryLabel, { textAlign: textAlignment }]}>
              {t('provider.earnings.totalRevenue')}
            </Text>
            <Text style={[styles.summaryAmount, { textAlign: textAlignment }]}>
              {t('common.pkr')} {totalNet.toLocaleString()}
            </Text>
          </View>
          <View style={styles.trendBadge}>
            <Text style={styles.trendText}>{t('provider.earnings.liveData')}</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={[styles.gridStats, isUrdu && { flexDirection: 'row-reverse' }]}>
          <View style={styles.statCell}>
            <Text style={styles.cellLabel}>{t('provider.earnings.completedJobs')}</Text>
            <Text style={styles.cellVal}>{completedJobs.length}</Text>
          </View>
          <View style={styles.statCell}>
            <Text style={styles.cellLabel}>{t('provider.earnings.estHours')}</Text>
            <Text style={styles.cellVal}>{hoursOnline}{t('provider.earnings.hSuffix')}</Text>
          </View>
          <View style={styles.statCell}>
            <Text style={styles.cellLabel}>{t('provider.earnings.avgPerJob')}</Text>
            <Text style={styles.cellVal}>{t('common.pkr')} {Math.round(averageJob).toLocaleString()}</Text>
          </View>
        </View>
      </View>

      {/* Performance Insights Dashboard */}
      <View style={styles.aiCard}>
        <View style={[styles.aiHeader, isUrdu && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.aiSparkIcon, isUrdu ? { marginLeft: 0, marginRight: 8 } : { marginRight: 8, marginLeft: 0 }]}>🧠</Text>
          <Text style={[styles.aiTitle, { textAlign: textAlignment }]}>{t('provider.earnings.aiInsightsTitle')}</Text>
        </View>
        <View style={[styles.aiTipRow, isUrdu && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.aiTipBullet, isUrdu ? { marginLeft: Spacing.sm, marginRight: 0 } : { marginRight: Spacing.sm, marginLeft: 0 }]}>💡</Text>
          <Text style={[styles.aiTipText, { textAlign: textAlignment }]}>
            {bestDayInsight} {bestDayData.amount > 0 ? t('provider.earnings.bestDayTip') : ''}
          </Text>
        </View>
        <View style={[styles.aiTipRow, isUrdu && { flexDirection: 'row-reverse' }]}>
          <Text style={[styles.aiTipBullet, isUrdu ? { marginLeft: Spacing.sm, marginRight: 0 } : { marginRight: Spacing.sm, marginLeft: 0 }]}>🛡️</Text>
          <Text style={[styles.aiTipText, { textAlign: textAlignment }]}>{cancellationImpact}</Text>
        </View>
      </View>

      {/* Premium Pure-CSS Bar Chart */}
      <Text style={[styles.sectionTitle, { textAlign: textAlignment }]}>{t('provider.earnings.revenueTrendTitle')}</Text>
      <View style={styles.chartCard}>
        <View style={[styles.chartCanvas, isUrdu && { flexDirection: 'row-reverse' }]}>
          {sortedWeeklyData.map((d, index) => (
            <View key={index} style={styles.chartCol}>
              <Text style={styles.colAmount}>{(d.amount / 1000).toFixed(1)}{t('provider.earnings.kSuffix')}</Text>
              <View style={[styles.chartBar, { height: d.height }]} />
              <Text style={styles.colDay}>{t(`days.${d.day}`)}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Quality Score Metrics */}
      <Text style={[styles.sectionTitle, { textAlign: textAlignment }]}>{t('provider.earnings.performanceMetricsTitle')}</Text>
      <View style={styles.metricsCard}>
        <View style={[styles.metricItem, isUrdu && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.metricLabelCol, { alignItems: isUrdu ? 'flex-end' : 'flex-start' }]}>
            <Text style={[styles.metricTitle, { textAlign: textAlignment }]}>{t('provider.earnings.acceptanceRate')}</Text>
            <Text style={[styles.metricSub, { textAlign: textAlignment }]}>{t('provider.earnings.acceptanceRateSub')}</Text>
          </View>
          <Text style={[styles.metricValue, { color: Colors.success }]}>{acceptanceRate}%</Text>
        </View>
        <View style={styles.divider} />

        <View style={[styles.metricItem, isUrdu && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.metricLabelCol, { alignItems: isUrdu ? 'flex-end' : 'flex-start' }]}>
            <Text style={[styles.metricTitle, { textAlign: textAlignment }]}>{t('provider.earnings.cancellationSafetyRate')}</Text>
            <Text style={[styles.metricSub, { textAlign: textAlignment }]}>{t('provider.earnings.cancellationSafetyRateSub')}</Text>
          </View>
          <Text style={[styles.metricValue, { color: parseFloat(cancellationRate) > 10 ? Colors.error : Colors.success }]}>
            {cancellationRate}%
          </Text>
        </View>
        <View style={styles.divider} />

        <View style={[styles.metricItem, isUrdu && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.metricLabelCol, { alignItems: isUrdu ? 'flex-end' : 'flex-start' }]}>
            <Text style={[styles.metricTitle, { textAlign: textAlignment }]}>{t('provider.earnings.customerSatisfaction')}</Text>
            <Text style={[styles.metricSub, { textAlign: textAlignment }]}>{t('provider.earnings.customerSatisfactionSub')}</Text>
          </View>
          <Text style={[styles.metricValue, { color: Colors.warning }]}>4.9⭐</Text>
        </View>
      </View>

      {/* Payout Options */}
      <TouchableOpacity style={styles.payoutBtn}>
        <Text style={styles.payoutBtnText}>🏦 {t('provider.earnings.withdrawBtn')}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: Colors.bg },
  container: { padding: Spacing.xl, paddingBottom: 60 },
  headerTitle: { ...Typography.h2, marginBottom: Spacing.lg, color: Colors.text },
  sectionTitle: { ...Typography.h3, marginTop: Spacing.xl, marginBottom: Spacing.md, color: Colors.text },
  summaryCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1,
    borderColor: Colors.border, padding: Spacing.lg, ...Shadows.md,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  summaryAmount: { fontSize: 26, fontWeight: '800', color: Colors.text, marginTop: 4 },
  trendBadge: { backgroundColor: Colors.successBg, paddingHorizontal: Spacing.sm, paddingVertical: 4, borderRadius: Radius.sm },
  trendText: { fontSize: 11, fontWeight: '800', color: Colors.success },
  divider: { height: 1, backgroundColor: Colors.borderLight, marginVertical: Spacing.md },
  gridStats: { flexDirection: 'row', justifyContent: 'space-between' },
  statCell: { flex: 1, alignItems: 'center' },
  cellLabel: { fontSize: 10, color: Colors.textMuted, marginBottom: 2 },
  cellVal: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },

  aiCard: {
    backgroundColor: Colors.infoBg, borderRadius: Radius.lg, borderWidth: 1,
    borderColor: Colors.info, padding: Spacing.lg, marginTop: Spacing.lg,
  },
  aiHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm },
  aiSparkIcon: { fontSize: 16, marginRight: 8 },
  aiTitle: { fontSize: 13, fontWeight: '800', color: Colors.info },
  aiTipRow: { flexDirection: 'row', marginTop: Spacing.sm, alignItems: 'flex-start' },
  aiTipBullet: { fontSize: 12, marginRight: Spacing.sm, marginTop: 1 },
  aiTipText: { fontSize: 11, color: Colors.info, flex: 1, lineHeight: 16 },
  
  chartCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1,
    borderColor: Colors.border, padding: Spacing.lg, ...Shadows.sm,
  },
  chartCanvas: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 150, paddingTop: Spacing.lg },
  chartCol: { alignItems: 'center', flex: 1 },
  colAmount: { fontSize: 9, fontWeight: '700', color: Colors.textSecondary, marginBottom: 4 },
  chartBar: { width: 14, backgroundColor: Colors.primary, borderRadius: Radius.sm },
  colDay: { fontSize: 10, color: Colors.textMuted, marginTop: Spacing.sm },

  metricsCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, borderWidth: 1,
    borderColor: Colors.border, paddingVertical: Spacing.md, paddingHorizontal: Spacing.lg,
    ...Shadows.sm,
  },
  metricItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Spacing.sm },
  metricLabelCol: { flex: 1, marginRight: Spacing.md },
  metricTitle: { fontSize: 13, fontWeight: '700', color: Colors.text },
  metricSub: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  metricValue: { fontSize: 15, fontWeight: '800', color: Colors.textSecondary },

  payoutBtn: {
    backgroundColor: Colors.primary, height: 48, borderRadius: Radius.lg,
    alignItems: 'center', justifyContent: 'center', marginTop: Spacing.xl, ...Shadows.glow,
  },
  payoutBtnText: { fontSize: 13, fontWeight: '800', color: '#FFF' },
});
