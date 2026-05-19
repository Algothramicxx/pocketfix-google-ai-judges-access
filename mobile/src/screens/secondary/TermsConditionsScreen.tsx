import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';

export default function TermsConditionsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Terms & Conditions</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>PocketFix Terms of Use</Text>
          <Text style={styles.heroSub}>Please read these terms carefully before utilizing our home service matchmaking console.</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1. Services Matchmaking & Dispatch</Text>
          <Text style={styles.sectionBody}>
            PocketFix is a software orchestration tool that facilitates the matching of service providers with customers in real-time. We strive to verify all provider background credentials, but the final contract is established directly between the user and the provider.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. Cancellation & Reassignment Policies</Text>
          <Text style={styles.sectionBody}>
            Any bookings declined or timed out by providers will automatically trigger our AI Conflict Resolution and scheduling engine to find next highest-ranked alternatives. Users agree to accept dynamic replacements to ensure emergency resolution.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. Pricing & Verification Fees</Text>
          <Text style={styles.sectionBody}>
            Estimated visiting rates and consult fees are shown inside the app catalog. Surcharges might apply for peak emergency hours or special sectors (e.g. DHA Phase 5, Islamabad). Final payments must be processed directly or via digital mockup payment channels.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>4. User Code of Conduct</Text>
          <Text style={styles.sectionBody}>
            Users agree not to submit false dispute entries, fraudulent upload evidence, or abusive chat messages. Violating these terms will result in immediate suspension of account matching logs priority weights.
          </Text>
        </View>

        <Text style={styles.footerNote}>Last Updated: May 2026</Text>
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
  hero: {
    backgroundColor: Colors.primaryBg, borderRadius: Radius.xl, padding: Spacing.xl,
    marginBottom: Spacing.xl, borderWidth: 1, borderColor: Colors.primaryMuted,
  },
  heroTitle: { fontSize: 18, fontWeight: '900', color: Colors.primaryDark, marginBottom: 6 },
  heroSub: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18, fontWeight: '600' },
  section: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg,
    marginBottom: Spacing.md, borderWidth: 1.5, borderColor: Colors.border, ...Shadows.sm,
  },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: Colors.text, marginBottom: 8 },
  sectionBody: { fontSize: 12, color: Colors.textSecondary, lineHeight: 20, fontWeight: '500' },
  footerNote: { fontSize: 11, color: Colors.textMuted, textAlign: 'center', marginTop: Spacing.lg },
});
