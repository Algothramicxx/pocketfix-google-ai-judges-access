import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';

const FAQS = [
  { q: "How long does matching take?", a: "AI matching connects you within 60 seconds. Our agents rank the top 3 closest online providers instantly." },
  { q: "What is an emergency dispatch?", a: "Toggling Emergency sets priority flags, notifying nearest specialists in G-11/F-7/DHA sectors immediately." },
  { q: "How can I dispute a charge?", a: "Tap 'Dispute center' in the sidebar or 'Dispute' inside booking history to submit receipts & photos. Our AI reviews it in 24h." },
  { q: "Is the app only in Islamabad?", a: "Yes, currently optimized for Islamabad sectors and DHA phases, using Islamabad grids for location locks." }
];

export default function HelpSupportScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const triggerCallSupport = () => {
    Alert.alert("Emergency Dispatch Support", "Calling PocketFix Helpline: 111-FIX-HELP (111-349-4357)");
  };

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Help & Support</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Emergency Alert Box */}
        <View style={styles.emergencyCard}>
          <Text style={styles.emergTitle}>🚨 24/7 Emergency Dispatch Helpline</Text>
          <Text style={styles.emergBody}>
            Facing a gas leak, massive plumbing breakdown, or electrical fire? Tap below for instant priority phone support.
          </Text>
          <TouchableOpacity style={styles.emergBtn} onPress={triggerCallSupport}>
            <Text style={styles.emergBtnText}>Call Support Line Now</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Links */}
        <Text style={styles.sectionTitle}>Quick Help Tools</Text>
        <View style={styles.grid}>
          <TouchableOpacity 
            style={styles.toolCard} 
            onPress={() => navigation.navigate('Dispute')}
            activeOpacity={0.8}
          >
            <Text style={styles.toolIcon}>⚖️</Text>
            <Text style={styles.toolLabel}>Dispute Center</Text>
            <Text style={styles.toolSub}>File a refund / job claim</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.toolCard} 
            onPress={() => Alert.alert("Report An Issue", "Write support details. Form loaded successfully.")}
            activeOpacity={0.8}
          >
            <Text style={styles.toolIcon}>📝</Text>
            <Text style={styles.toolLabel}>Report Bug</Text>
            <Text style={styles.toolSub}>Send diagnostic app logs</Text>
          </TouchableOpacity>
        </View>

        {/* FAQ list */}
        <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
        {FAQS.map((faq, i) => {
          const isOpen = expandedFaq === i;
          return (
            <TouchableOpacity 
              key={i} 
              style={styles.faqCard}
              onPress={() => setExpandedFaq(isOpen ? null : i)}
              activeOpacity={0.8}
            >
              <View style={styles.faqHeader}>
                <Text style={styles.faqQ}>{faq.q}</Text>
                <Text style={styles.faqToggle}>{isOpen ? '▲' : '▼'}</Text>
              </View>
              {isOpen && <Text style={styles.faqA}>{faq.a}</Text>}
            </TouchableOpacity>
          );
        })}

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
  emergencyCard: {
    backgroundColor: '#FEF2F2', borderLeftWidth: 4, borderLeftColor: Colors.error,
    borderRadius: Radius.lg, padding: Spacing.lg, marginBottom: Spacing.xl,
    borderWidth: 1, borderColor: '#FEE2E2', ...Shadows.sm,
  },
  emergTitle: { fontSize: 13, fontWeight: '900', color: Colors.error, marginBottom: Spacing.xs },
  emergBody: { fontSize: 11, color: Colors.textSecondary, lineHeight: 17, fontWeight: '600', marginBottom: Spacing.md },
  emergBtn: {
    backgroundColor: Colors.error, borderRadius: Radius.md, height: 40,
    alignItems: 'center', justifyContent: 'center', ...Shadows.sm,
  },
  emergBtnText: { fontSize: 12, fontWeight: '800', color: '#FFF' },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: Colors.text, marginBottom: Spacing.md, letterSpacing: -0.2 },
  grid: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.xl },
  toolCard: {
    flex: 1, backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: Radius.lg, padding: Spacing.lg, ...Shadows.sm,
  },
  toolIcon: { fontSize: 24, marginBottom: 8 },
  toolLabel: { fontSize: 13, fontWeight: '800', color: Colors.text },
  toolSub: { fontSize: 10, color: Colors.textMuted, marginTop: 2, fontWeight: '500' },
  faqCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg,
    borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.md, ...Shadows.sm,
  },
  faqHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  faqQ: { fontSize: 13, fontWeight: '800', color: Colors.text, flex: 1, marginRight: Spacing.md },
  faqToggle: { fontSize: 10, color: Colors.textMuted },
  faqA: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18, marginTop: Spacing.md, fontWeight: '500' },
});
