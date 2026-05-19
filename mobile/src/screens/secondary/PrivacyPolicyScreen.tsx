import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';

export default function PrivacyPolicyScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Privacy Policy</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>Your Privacy Matters</Text>
          <Text style={styles.heroSub}>At PocketFix, we are committed to safeguarding your data and maintaining complete trust.</Text>
        </View>

        {/* Grouped sections */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📍 Location Privacy & Tracking</Text>
          <Text style={styles.sectionBody}>
            We collect real-time background location coordinates to coordinate dispatch matching between customers and service providers. Customers can see the provider's ETA on the live map only during an active booking. Location sharing can be disabled at any time in system settings.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📊 Data Usage Summary</Text>
          <Text style={styles.sectionBody}>
            We log chat interactions, diagnostic inputs, service types, and transaction amounts to improve your overall matchmaking speed. We do not sell or lease your personal information to third-party advertisers.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🧠 AI Orchestrator Logs Policy</Text>
          <Text style={styles.sectionBody}>
            Intent extraction inputs and system outputs are processed using secure Google Antigravity reasoning models. Technical execution traces (including message parameters and telemetry logs) are stored under strict compliance rules for audit and debug priority mapping.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚖️ Demo & Educational Notice</Text>
          <Text style={styles.sectionBody}>
            This application operates as a high-fidelity operational prototype. Profile details, payment references, CNIC matches, and chat dialogs are simulated under strict sandbox guidelines for demo representation and verification testing.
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
