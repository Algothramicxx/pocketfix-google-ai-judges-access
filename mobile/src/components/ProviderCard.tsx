import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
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
  onBook?: () => void;
  onViewProfile?: () => void;
}

export default function ProviderCard({
  name, rating, distance, matchPercent, price, reason,
  specialization, availability, isTopPick = false, onBook, onViewProfile,
}: ProviderCardProps) {
  const { t } = useTranslation();
  return (
    <View style={[styles.card, isTopPick && styles.topCard]}>
      {isTopPick && (
        <View style={styles.topBadge}>
          <Text style={styles.topBadgeText}>⭐ {t('home.topChoice')}</Text>
        </View>
      )}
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

      {price ? (
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>{t('booking.priceBreakdown')}</Text>
          <Text style={styles.priceValue}>{price}</Text>
        </View>
      ) : null}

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
