import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import AppButton from '../../components/AppButton';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';

export default function ProviderProfileScreen({ navigation, route }: any) {
  const p = route.params?.provider || {};
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Provider Profile</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(p.name || 'P').charAt(0)}</Text>
          </View>
          <Text style={styles.name}>{p.name || 'Provider'}</Text>
          <View style={styles.ratingRow}>
            <Text style={styles.rating}>⭐ {p.rating || 4.9}</Text>
            <Text style={styles.dot}>•</Text>
            <Text style={styles.reviews}>{p.reviewsCount || 147} reviews</Text>
            <Text style={styles.dot}>•</Text>
            <Text style={styles.distance}>{p.distance || '1.2km'}</Text>
          </View>
          {p.matchScore && (
            <View style={styles.matchBadge}>
              <Text style={styles.matchText}>⚡ {p.matchScore}% Match</Text>
            </View>
          )}
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          {[
            { label: 'On Time', value: '98%', icon: '⏱' },
            { label: 'Jobs Done', value: '312', icon: '✓' },
            { label: 'Experience', value: `${p.experience || 5}yr`, icon: '📅' },
          ].map((s) => (
            <View key={s.label} style={styles.statCard}>
              <Text style={styles.statIcon}>{s.icon}</Text>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Expertise */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Expertise</Text>
          <View style={styles.chipRow}>
            {(p.skills || ['AC Repair', 'Inverter AC', 'Split AC']).map((s: string) => (
              <View key={s} style={styles.chip}>
                <Text style={styles.chipText}>{s}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Pricing */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pricing</Text>
          <View style={styles.priceCard}>
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Visit Fee</Text>
              <Text style={styles.priceValue}>{p.price || 'PKR 1,500'}</Text>
            </View>
            <View style={styles.priceDivider} />
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Urgency Surcharge</Text>
              <Text style={[styles.priceValue, { color: Colors.error }]}>+PKR 500</Text>
            </View>
          </View>
        </View>

        {/* Service Area */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Service Area</Text>
          <Text style={styles.areaText}>
            📍 Covers {p.serviceRadius || 5}km radius from DHA Phase 5, Karachi
          </Text>
        </View>

        {/* Certifications placeholder */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Certifications</Text>
          <View style={styles.certRow}>
            <View style={styles.certBadge}>
              <Text style={{ fontSize: 16 }}>🏅</Text>
              <Text style={styles.certText}>Verified Provider</Text>
            </View>
            <View style={styles.certBadge}>
              <Text style={{ fontSize: 16 }}>📋</Text>
              <Text style={styles.certText}>Background Checked</Text>
            </View>
          </View>
        </View>

        <AppButton
          label="Book This Provider"
          onPress={() => navigation.goBack()}
          style={{ marginTop: Spacing.sm, marginBottom: Spacing['3xl'] }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md,
  },
  backArrow: { fontSize: 22, fontWeight: '700', color: Colors.text },
  headerTitle: { ...Typography.h3 },
  scroll: { padding: Spacing.xl },
  avatarSection: { alignItems: 'center', marginBottom: Spacing['2xl'] },
  avatar: {
    width: 88, height: 88, borderRadius: 44, backgroundColor: Colors.primaryMuted,
    alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md,
    borderWidth: 3, borderColor: Colors.primary,
  },
  avatarText: { fontSize: 36, fontWeight: '800', color: Colors.primaryDark },
  name: { ...Typography.h2, marginBottom: Spacing.xs },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  rating: { fontSize: 14, fontWeight: '700', color: Colors.textSecondary },
  dot: { color: Colors.textMuted },
  reviews: { fontSize: 13, color: Colors.textMuted },
  distance: { fontSize: 13, color: Colors.textMuted },
  matchBadge: {
    backgroundColor: Colors.successBg, paddingHorizontal: Spacing.md, paddingVertical: 4,
    borderRadius: Radius.md, marginTop: Spacing.md,
  },
  matchText: { fontSize: 13, fontWeight: '700', color: Colors.success },
  statsRow: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing['2xl'] },
  statCard: {
    flex: 1, backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md,
    alignItems: 'center', borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
  },
  statIcon: { fontSize: 20, marginBottom: 4 },
  statValue: { fontSize: 18, fontWeight: '800', color: Colors.text },
  statLabel: { ...Typography.caption, marginTop: 2 },
  section: { marginBottom: Spacing.xl },
  sectionTitle: { ...Typography.h3, marginBottom: Spacing.md },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  chip: {
    backgroundColor: Colors.primaryBg, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: Radius.lg,
  },
  chipText: { fontSize: 13, fontWeight: '600', color: Colors.primaryDark },
  priceCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg,
    borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
  },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  priceLabel: { fontSize: 14, color: Colors.textMuted },
  priceValue: { fontSize: 16, fontWeight: '700', color: Colors.text },
  priceDivider: { height: 1, backgroundColor: Colors.divider, marginVertical: Spacing.md },
  areaText: { ...Typography.bodySm, color: Colors.textSecondary },
  certRow: { flexDirection: 'row', gap: Spacing.md },
  certBadge: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.md,
    borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
  },
  certText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
});
