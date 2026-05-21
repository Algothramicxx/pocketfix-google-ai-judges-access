import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import AppButton from '../../components/AppButton';
import StatusChip from '../../components/StatusChip';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';

export default function IntentConfirmationScreen({ navigation, route }: any) {
  const intent = route.params?.intent || {};
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 500));
    setLoading(false);
    navigation.navigate('Matching', { intent });
  };

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Confirm Details</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* AI Summary Banner */}
        <View style={styles.aiBanner}>
          <View style={styles.aiIconBox}>
            <Text style={{ fontSize: 24 }}>🤖</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.aiBannerTitle}>AI Request Summary</Text>
            <Text style={styles.aiBannerSub}>
              We've extracted the following details from your request. Please review and edit if necessary.
            </Text>
          </View>
        </View>

        {/* Details Card */}
        <View style={styles.card}>
          {/* Service */}
          <View style={styles.detailRow}>
            <View style={styles.detailIconBox}>
              <Text style={{ fontSize: 18 }}>🔧</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.detailLabel}>SERVICE REQUIRED</Text>
              <Text style={styles.detailValue}>{intent.service?.replace(/_/g, ' ') || 'AC Repair & Service'}</Text>
            </View>
            <TouchableOpacity style={styles.editBtn}><Text style={styles.editIcon}>✏️</Text></TouchableOpacity>
          </View>

          <View style={styles.divider} />

          {/* Location */}
          <View style={styles.detailRow}>
            <View style={[styles.detailIconBox, { backgroundColor: Colors.successBg }]}>
              <Text style={{ fontSize: 18 }}>📍</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.detailLabel}>LOCATION</Text>
              <Text style={styles.detailValue}>
                {typeof intent.location === 'object' && intent.location
                  ? (intent.location.label || intent.location.address || JSON.stringify(intent.location))
                  : (intent.location || 'DHA Phase 5, Street 12')}
              </Text>
              <Text style={styles.detailSub}>Villa 42-B</Text>
            </View>
            <TouchableOpacity style={styles.editBtn}><Text style={styles.editIcon}>✏️</Text></TouchableOpacity>
          </View>

          <View style={styles.divider} />

          {/* Scheduled For */}
          <View style={styles.detailRow}>
            <View style={[styles.detailIconBox, { backgroundColor: Colors.warningBg }]}>
              <Text style={{ fontSize: 18 }}>📅</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.detailLabel}>SCHEDULED FOR</Text>
              <Text style={styles.detailValue}>Tomorrow</Text>
              <Text style={styles.detailSub}>10:00 AM</Text>
            </View>
            <TouchableOpacity style={styles.editBtn}><Text style={styles.editIcon}>✏️</Text></TouchableOpacity>
          </View>

          <View style={styles.divider} />

          {/* Urgency */}
          <View style={styles.detailRow}>
            <View style={[styles.detailIconBox, { backgroundColor: Colors.errorBg }]}>
              <Text style={{ fontSize: 18 }}>⚠️</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.detailLabel}>URGENCY</Text>
              <StatusChip status={intent.urgency ? 'high_priority' : 'pending'} />
            </View>
          </View>
        </View>

        {/* Confirm */}
        <AppButton
          label="Confirm Request ✓"
          onPress={handleConfirm}
          loading={loading}
          style={{ marginTop: Spacing['2xl'], marginBottom: Spacing.md }}
        />

        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.cancelBtn}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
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
  aiBanner: {
    flexDirection: 'row', backgroundColor: Colors.primaryBg, borderRadius: Radius.lg,
    padding: Spacing.lg, marginBottom: Spacing.xl, gap: Spacing.md, alignItems: 'flex-start',
  },
  aiIconBox: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primaryMuted,
    alignItems: 'center', justifyContent: 'center',
  },
  aiBannerTitle: { fontSize: 16, fontWeight: '700', color: Colors.primaryDark, marginBottom: 4 },
  aiBannerSub: { ...Typography.bodySm, color: Colors.textSecondary },
  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.xl,
    borderWidth: 1, borderColor: Colors.border, ...Shadows.md,
  },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
  detailIconBox: {
    width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.primaryBg,
    alignItems: 'center', justifyContent: 'center',
  },
  detailLabel: { ...Typography.overline, marginBottom: 2 },
  detailValue: { fontSize: 16, fontWeight: '700', color: Colors.text },
  detailSub: { ...Typography.bodySm, marginTop: 1 },
  editBtn: { padding: Spacing.xs },
  editIcon: { fontSize: 16 },
  divider: { height: 1, backgroundColor: Colors.divider, marginVertical: Spacing.lg },
  cancelBtn: { alignSelf: 'center', padding: Spacing.md },
  cancelText: { fontSize: 14, color: Colors.textMuted, fontWeight: '600' },
});
