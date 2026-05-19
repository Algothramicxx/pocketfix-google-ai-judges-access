import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';

const REVIEWS = [
  { customer: 'Pankaj Kumar', date: 'Yesterday', rating: 5, comment: 'Bohot achi service thi! AI chat did the intent matching and provider arrived right on time. Highly recommended!', service: 'AC Repair' },
  { customer: 'Ayesha Khan', date: '3 days ago', rating: 5, comment: 'Quick repairs on my kitchen sink. Very professional and polite provider.', service: 'Plumber' },
  { customer: 'Zainab Bibi', date: '1 week ago', rating: 4, comment: 'Satisfied with the wiring resolution inside F-7 Blue Area. Slightly delayed due to sector traffic.', service: 'Electrician' },
];

export default function ReviewsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Customer Reviews</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Rating summary */}
        <View style={styles.ratingHero}>
          <Text style={styles.ratingNumber}>4.9</Text>
          <View>
            <Text style={styles.ratingStars}>⭐⭐⭐⭐⭐</Text>
            <Text style={styles.ratingCount}>Based on 147 completed bookings</Text>
          </View>
        </View>

        {/* Reviews List */}
        <Text style={styles.sectionTitle}>Recent Customer Feedback</Text>
        {REVIEWS.map((rev, idx) => (
          <View key={idx} style={styles.revCard}>
            <View style={styles.revHeader}>
              <View>
                <Text style={styles.revCustomer}>{rev.customer}</Text>
                <Text style={styles.revService}>Category: {rev.service} • {rev.date}</Text>
              </View>
              <Text style={styles.revStars}>{'⭐'.repeat(rev.rating)}</Text>
            </View>
            <Text style={styles.revComment}>{rev.comment}</Text>
          </View>
        ))}

        <View style={{ height: 40 }} />
      </ScrollView>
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
  ratingHero: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface,
    borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.xl,
    padding: Spacing.xl, marginBottom: Spacing.xl, gap: Spacing.xl, ...Shadows.md,
  },
  ratingNumber: { fontSize: 36, fontWeight: '900', color: Colors.text },
  ratingStars: { fontSize: 16, marginBottom: 4 },
  ratingCount: { fontSize: 11, color: Colors.textMuted, fontWeight: '600' },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: Colors.text, marginBottom: Spacing.md, letterSpacing: -0.2 },
  revCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg,
    borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.md, ...Shadows.sm,
  },
  revHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: Spacing.sm },
  revCustomer: { fontSize: 13, fontWeight: '800', color: Colors.text },
  revService: { fontSize: 10, color: Colors.textMuted, marginTop: 1, fontWeight: '600' },
  revStars: { fontSize: 10 },
  revComment: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18, fontWeight: '500' },
});
