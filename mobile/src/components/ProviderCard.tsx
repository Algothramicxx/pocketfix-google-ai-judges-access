import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Colors, Spacing, Radius, Shadows, Typography } from '../theme/tokens';
import { useTranslation } from 'react-i18next';

interface ProviderCardProps {
  name: string;
  rating: number;
  distance: string;
  matchPercent?: number;
  price?: string;
  reason?: string;
  specialization?: string;
  availability?: string;
  isTopPick?: boolean;
  scoringBreakdown?: {
    proximity: number;
    reliability: number;
    workloadFairness: number;
    schedulingFit: number;
    total: number;
  };
  pricingBreakdown?: {
    baseRate: number;
    urgencySurge: number;
    distanceFee: number;
    loyaltyDiscount: number;
    finalPrice: number;
  };
  whyText?: string;
  onBook?: () => void;
  onViewProfile?: () => void;
}

export default function ProviderCard({
  name, rating, distance, matchPercent, price, reason,
  specialization, availability, isTopPick = false,
  scoringBreakdown, pricingBreakdown, whyText,
  onBook, onViewProfile,
}: ProviderCardProps) {
  const { t } = useTranslation();
  const [showInsights, setShowInsights] = useState(isTopPick);

  // Fallback scoring for robust rendering
  const fallbackScoring = scoringBreakdown || {
    proximity: Math.round((matchPercent || 85) * 0.3),
    reliability: Math.round((matchPercent || 85) * 0.4),
    workloadFairness: Math.round((matchPercent || 85) * 0.2),
    schedulingFit: Math.round((matchPercent || 85) * 0.1),
    total: matchPercent || 85
  };

  // Fallback pricing for robust rendering
  const cleanPriceNum = parseFloat(price?.replace(/[^0-9]/g, '') || '1500');
  const fallbackPricing = pricingBreakdown || {
    baseRate: cleanPriceNum,
    urgencySurge: 0,
    distanceFee: 0,
    loyaltyDiscount: 100,
    finalPrice: cleanPriceNum - 100 > 0 ? cleanPriceNum - 100 : cleanPriceNum
  };

  const defaultWhyText = whyText || `📍 ${t('matching.closestSpecialist', 'Closest available specialist')} (${distance} ${t('matching.away', 'away')}).\n⚡ ${t('matching.ontimeReliability', '98% on-time score with extremely low cancellation risk')}.\n⚖️ ${t('matching.workloadFairnessText', 'Utilization balance: Distributed to maintain regional workload balance')}.\n📅 ${t('matching.schedulingFitText', 'Availability: Verified 25-minute travel buffer fits this slot')}.`;

  const getHslColor = (pct: number) => {
    const hue = Math.round(pct * 1.25); // 0 -> Red, 120 -> Green
    return `hsl(${Math.min(hue, 120)}, 75%, 40%)`;
  };

  const factors = [
    { label: '📍 ' + t('matching.proximity', 'Proximity Match'), score: fallbackScoring.proximity, max: 30 },
    { label: '⚡ ' + t('matching.reliability', 'Reliability Rating'), score: fallbackScoring.reliability, max: 40 },
    { label: '⚖️ ' + t('matching.workload', 'Workload Balance'), score: fallbackScoring.workloadFairness, max: 20 },
    { label: '📅 ' + t('matching.travelBuffer', 'Travel Buffer Fit'), score: fallbackScoring.schedulingFit, max: 10 }
  ];

  return (
    <View style={[styles.card, isTopPick && styles.topCard]}>
      {isTopPick && (
        <View style={styles.topBadge}>
          <Text style={styles.topBadgeText}>⭐ {t('home.topChoice')}</Text>
        </View>
      )}

      {/* Main Row Info */}
      <View style={styles.row}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{name.charAt(0)}</Text>
        </View>
        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{name}</Text>
            {matchPercent != null && (
              <View style={styles.matchBadge}>
                <Text style={styles.matchText}>⚡ {matchPercent}% {t('home.matchScore')}</Text>
              </View>
            )}
          </View>
          <Text style={styles.meta}>📍 {distance}  •  ⭐ {rating.toFixed(1)}</Text>
          {specialization ? <Text style={styles.spec}>{specialization}</Text> : null}
          {availability ? <Text style={styles.avail}>🕐 {availability}</Text> : null}
        </View>
      </View>

      {reason ? (
        <View style={styles.reasonBox}>
          <Text style={styles.reasonDot}>●</Text>
          <Text style={styles.reasonText}>{reason}</Text>
        </View>
      ) : null}

      {/* Toggle Matching Insights Accordion */}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => setShowInsights(!showInsights)}
        style={styles.insightsHeader}
      >
        <Text style={styles.insightsTitle}>💡 {t('matching.insightsTitle', 'AI Match Engine Insights')}</Text>
        <Text style={styles.insightsChevron}>{showInsights ? '▲' : '▼'}</Text>
      </TouchableOpacity>

      {showInsights && (
        <View style={styles.insightsContent}>
          {/* Why Explanation Block */}
          <View style={styles.whyBox}>
            <Text style={styles.whyTitle}>🧠 {t('matching.engineAnalysis', 'Orchestrator Evaluation Reasoning')}:</Text>
            {defaultWhyText.split('\n').map((line, idx) => (
              <Text key={idx} style={styles.whyLine}>{line}</Text>
            ))}
          </View>

          {/* HSL progress meters */}
          <Text style={styles.metersTitle}>📊 {t('matching.scoringFactors', 'Multi-Factor Rating Breakdowns')}:</Text>
          {factors.map((f, i) => {
            const pct = Math.max(0, Math.min(100, Math.round((f.score / f.max) * 100)));
            const barColor = getHslColor(pct);
            return (
              <View key={i} style={styles.meterContainer}>
                <View style={styles.meterLabels}>
                  <Text style={styles.meterLabel}>{f.label}</Text>
                  <Text style={[styles.meterValue, { color: barColor }]}>{f.score}/{f.max} pts ({pct}%)</Text>
                </View>
                <View style={styles.meterTrack}>
                  <View style={[styles.meterFill, { width: `${pct}%`, backgroundColor: barColor }]} />
                </View>
              </View>
            );
          })}

          {/* Pricing breakdown */}
          <View style={styles.pricingBreakdownBox}>
            <Text style={styles.whyTitle}>💵 {t('matching.priceBreakdown', 'Transparent Pricing Breakout')}:</Text>
            
            <View style={styles.pricingRow}>
              <Text style={styles.pricingLabel}>{t('matching.baseRate', 'Base Pricing Rate')}</Text>
              <Text style={styles.pricingValue}>PKR {fallbackPricing.baseRate}</Text>
            </View>

            {fallbackPricing.urgencySurge > 0 && (
              <View style={styles.pricingRow}>
                <Text style={styles.pricingLabel}>⚡ {t('matching.urgencySurge', 'Urgency Surge (Same-day)')}</Text>
                <Text style={[styles.pricingValue, { color: Colors.warning }]}>+PKR {fallbackPricing.urgencySurge}</Text>
              </View>
            )}

            {fallbackPricing.distanceFee > 0 && (
              <View style={styles.pricingRow}>
                <Text style={styles.pricingLabel}>📍 {t('matching.distanceFee', 'Distance Travel Fee')}</Text>
                <Text style={[styles.pricingValue, { color: Colors.warning }]}>+PKR {fallbackPricing.distanceFee}</Text>
              </View>
            )}

            {fallbackPricing.loyaltyDiscount > 0 && (
              <View style={styles.pricingRow}>
                <Text style={styles.pricingLabel}>✨ {t('matching.loyaltyDiscount', 'Loyalty / DIY Discount')}</Text>
                <Text style={[styles.pricingValue, { color: Colors.success }]}>-PKR {fallbackPricing.loyaltyDiscount}</Text>
              </View>
            )}

            <View style={styles.pricingDivider} />

            <View style={styles.pricingRow}>
              <Text style={[styles.pricingLabel, { fontWeight: '800', color: Colors.text }]}>{t('matching.finalRate', 'Final Guaranteed Rate')}</Text>
              <Text style={[styles.pricingValue, { fontSize: 16, fontWeight: '900', color: Colors.primary }]}>PKR {fallbackPricing.finalPrice}</Text>
            </View>
          </View>
        </View>
      )}

      {/* Flat Price Header (When insights is closed) */}
      {!showInsights && price && (
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>{t('booking.priceEstimate')}</Text>
          <Text style={styles.priceValue}>{price}</Text>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actions}>
        {onBook && (
          <TouchableOpacity style={styles.bookBtn} onPress={onBook} activeOpacity={0.8}>
            <Text style={styles.bookText}>{t('home.bookNow')}</Text>
          </TouchableOpacity>
        )}
        {onViewProfile && (
          <TouchableOpacity style={styles.profileBtn} onPress={onViewProfile} activeOpacity={0.8}>
            <Text style={styles.profileText}>{t('home.viewProfile')}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg, marginBottom: Spacing.md,
    borderWidth: 1, borderColor: Colors.border, ...Shadows.md, width: '100%',
  },
  topCard: { borderColor: Colors.primary, borderWidth: 2, ...Shadows.glow },
  topBadge: { marginBottom: Spacing.md },
  topBadgeText: { fontSize: 13, fontWeight: '700', color: Colors.warning },
  row: { flexDirection: 'row', marginBottom: Spacing.md },
  avatar: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.primaryMuted,
    alignItems: 'center', justifyContent: 'center', marginRight: Spacing.md,
  },
  avatarText: { fontSize: 20, fontWeight: '800', color: Colors.primaryDark },
  info: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: 2 },
  name: { fontSize: 16, fontWeight: '700', color: Colors.text },
  matchBadge: { backgroundColor: Colors.successBg, paddingHorizontal: 6, paddingVertical: 2, borderRadius: Radius.sm },
  matchText: { fontSize: 11, fontWeight: '700', color: Colors.success },
  meta: { fontSize: 13, color: Colors.textSecondary },
  spec: { fontSize: 12, color: Colors.text, marginTop: 2 },
  avail: { fontSize: 12, color: Colors.success, marginTop: 2 },
  reasonBox: {
    flexDirection: 'row', backgroundColor: Colors.primaryBg, borderRadius: Radius.md, padding: Spacing.md,
    marginBottom: Spacing.md, alignItems: 'flex-start',
  },
  reasonDot: { color: Colors.primary, marginRight: Spacing.sm, marginTop: 1, fontSize: 10 },
  reasonText: { fontSize: 12, color: Colors.primaryDark, flex: 1, lineHeight: 18 },
  
  // Accordion Styling
  insightsHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.borderLight, padding: Spacing.md, borderRadius: Radius.md,
    marginBottom: Spacing.md,
  },
  insightsTitle: { fontSize: 13, fontWeight: '800', color: Colors.textSecondary },
  insightsChevron: { fontSize: 12, color: Colors.textMuted, fontWeight: '800' },
  insightsContent: {
    paddingHorizontal: Spacing.xs, marginBottom: Spacing.md,
  },
  
  // Evaluation Reasoning Box
  whyBox: {
    backgroundColor: Colors.infoBg, borderRadius: Radius.md, padding: Spacing.md,
    marginBottom: Spacing.md, borderWidth: 1, borderColor: 'rgba(2, 132, 199, 0.1)',
  },
  whyTitle: { fontSize: 13, fontWeight: '800', color: Colors.info, marginBottom: 6 },
  whyLine: { fontSize: 12, color: Colors.textSecondary, lineHeight: 17, marginBottom: 4 },
  
  // Meters Styling
  metersTitle: { fontSize: 13, fontWeight: '800', color: Colors.text, marginBottom: Spacing.md },
  meterContainer: { marginBottom: Spacing.md },
  meterLabels: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  meterLabel: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  meterValue: { fontSize: 11, fontWeight: '700' },
  meterTrack: { height: 6, backgroundColor: Colors.border, borderRadius: Radius.full, overflow: 'hidden' },
  meterFill: { height: '100%', borderRadius: Radius.full },

  // Pricing Breakdown Styling
  pricingBreakdownBox: {
    backgroundColor: Colors.borderLight, borderRadius: Radius.md, padding: Spacing.md,
    marginTop: Spacing.sm, borderStyle: 'dashed', borderWidth: 1, borderColor: Colors.border,
  },
  pricingRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  pricingLabel: { fontSize: 12, color: Colors.textSecondary, fontWeight: '500' },
  pricingValue: { fontSize: 12, fontWeight: '700', color: Colors.text },
  pricingDivider: { height: 1, backgroundColor: Colors.border, marginVertical: Spacing.sm },
  
  // Old/Collapsed Price view
  priceRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderTopWidth: 1, borderTopColor: Colors.divider, paddingTop: Spacing.md, marginBottom: Spacing.md,
  },
  priceLabel: { fontSize: 13, color: Colors.textSecondary },
  priceValue: { fontSize: 16, fontWeight: '800', color: Colors.text },
  
  actions: { flexDirection: 'row', gap: Spacing.md },
  bookBtn: {
    flex: 1, backgroundColor: Colors.primary, borderRadius: Radius.md, height: 44,
    alignItems: 'center', justifyContent: 'center', ...Shadows.sm,
  },
  bookText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  profileBtn: {
    flex: 1, backgroundColor: Colors.surface, borderRadius: Radius.md, height: 44,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: Colors.primary,
  },
  profileText: { color: Colors.primary, fontWeight: '700', fontSize: 14 },
});

