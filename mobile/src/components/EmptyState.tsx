import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Colors, Spacing, Typography } from '../theme/tokens';
import AppButton from './AppButton';

interface EmptyStateProps {
  icon?: string;
  title: string;
  subtitle?: string;
  action?: { label: string; onPress: () => void };
}

export function EmptyState({ icon = '📭', title, subtitle, action }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <View style={styles.iconBg}>
        <Text style={styles.icon}>{icon}</Text>
      </View>
      <Text style={[Typography.h3, { textAlign: 'center', marginBottom: Spacing.sm }]}>{title}</Text>
      {subtitle ? <Text style={[Typography.bodySm, { textAlign: 'center', maxWidth: 280 }]}>{subtitle}</Text> : null}
      {action ? (
        <AppButton label={action.label} onPress={action.onPress} variant="secondary" size="md" style={{ marginTop: Spacing.xl, width: 200 }} />
      ) : null}
    </View>
  );
}

export function LoadingState({ message = 'Loading...', dark = false }: { message?: string; dark?: boolean }) {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={dark ? '#93C5FD' : Colors.primary} />
      <Text style={[Typography.bodySm, { marginTop: Spacing.lg, color: dark ? Colors.darkMuted : Colors.textMuted }]}>{message}</Text>
    </View>
  );
}

export function SkeletonCard() {
  return (
    <View style={styles.skeleton}>
      <View style={[styles.skeletonBar, { width: '40%', height: 14 }]} />
      <View style={[styles.skeletonBar, { width: '70%', height: 12, marginTop: 10 }]} />
      <View style={[styles.skeletonBar, { width: '55%', height: 12, marginTop: 8 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing['3xl'] },
  iconBg: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.primaryBg,
    alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xl,
  },
  icon: { fontSize: 36 },
  skeleton: {
    backgroundColor: Colors.surface, borderRadius: 16, padding: 20, marginBottom: 12,
    borderWidth: 1, borderColor: Colors.border,
  },
  skeletonBar: {
    backgroundColor: '#F1F5F9', borderRadius: 6,
  },
});
