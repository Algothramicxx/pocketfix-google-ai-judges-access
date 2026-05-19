import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';

const DOCS = [
  { title: 'Computerized National Identity Card (CNIC)', status: 'Verified', icon: '💳', date: 'Expiry: 2031' },
  { title: 'Police Clearance Certificate (PCC)', status: 'Verified', icon: '👮', date: 'Cleared in Islamabad' },
  { title: 'Technical Skill Certification (HVAC / Electrician)', status: 'Verified', icon: '🏅', date: 'Issued by NUTECH' },
  { title: 'Home Service Utility Clearance', status: 'Pending Review', icon: '📋', date: 'Submitted 2 days ago' }
];

export default function DocumentsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Verification Status</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Verification status header */}
        <View style={styles.statusHero}>
          <View style={styles.statusIconWrap}>
            <Text style={{ fontSize: 32 }}>🛡️</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.statusTitle}>92% Verified Profile</Text>
            <Text style={styles.statusBody}>Your account has high matchmaking priority. Keep documents updated to maintain rewards.</Text>
          </View>
        </View>

        {/* Documents Checklist */}
        <Text style={styles.sectionTitle}>Verification Documents</Text>
        {DOCS.map((doc, idx) => {
          const isVerified = doc.status === 'Verified';
          return (
            <View key={idx} style={styles.docCard}>
              <View style={styles.docIconWrap}>
                <Text style={{ fontSize: 20 }}>{doc.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.docTitle}>{doc.title}</Text>
                <Text style={styles.docDate}>{doc.date}</Text>
              </View>
              <View style={[styles.statusBadge, isVerified ? styles.badgeVerified : styles.badgePending]}>
                <Text style={[styles.statusText, isVerified ? styles.textVerified : styles.textPending]}>
                  {doc.status}
                </Text>
              </View>
            </View>
          );
        })}

        <TouchableOpacity 
          style={styles.uploadBtn}
          onPress={() => Alert.alert("Upload Document", "Secure camera permission is active. Choose standard PDF / JPG document.")}
        >
          <Text style={styles.uploadBtnText}>+ Upload New Document</Text>
        </TouchableOpacity>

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
  statusHero: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.successBg,
    borderRadius: Radius.xl, padding: Spacing.xl, marginBottom: Spacing.xl,
    borderWidth: 1, borderColor: '#86EFAC', gap: Spacing.lg,
  },
  statusIconWrap: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFF',
    alignItems: 'center', justifyContent: 'center', ...Shadows.sm,
  },
  statusTitle: { fontSize: 16, fontWeight: '900', color: Colors.success, marginBottom: 4 },
  statusBody: { fontSize: 11, color: Colors.textSecondary, lineHeight: 17, fontWeight: '600' },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: Colors.text, marginBottom: Spacing.md, letterSpacing: -0.2 },
  docCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface,
    borderRadius: Radius.lg, padding: Spacing.lg, marginBottom: Spacing.md, gap: Spacing.md,
    borderWidth: 1, borderColor: Colors.border, ...Shadows.sm,
  },
  docIconWrap: {
    width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.primaryBg,
    alignItems: 'center', justifyContent: 'center',
  },
  docTitle: { fontSize: 13, fontWeight: '800', color: Colors.text },
  docDate: { fontSize: 11, color: Colors.textMuted, marginTop: 2, fontWeight: '600' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: Radius.sm },
  badgeVerified: { backgroundColor: Colors.successBg },
  badgePending: { backgroundColor: Colors.warningBg },
  statusText: { fontSize: 10, fontWeight: '800' },
  textVerified: { color: Colors.success },
  textPending: { color: Colors.warning },
  uploadBtn: {
    borderWidth: 2, borderColor: Colors.primaryMuted, borderStyle: 'dashed', borderRadius: Radius.lg,
    paddingVertical: Spacing.lg, alignItems: 'center', backgroundColor: Colors.surface, marginTop: Spacing.md,
  },
  uploadBtnText: { fontSize: 13, fontWeight: '800', color: Colors.primary },
});
