import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Radius, Typography } from '../theme/tokens';

const STATUS_CONFIG: Record<string, { bg: string; text: string; label: string }> = {
  requested:        { bg: Colors.warningBg, text: Colors.warning, label: 'Requested' },
  dispatched:       { bg: Colors.primaryMuted, text: Colors.primaryDark, label: 'Dispatched' },
  accepted:         { bg: Colors.primaryMuted, text: Colors.primaryDark, label: 'Accepted' },
  confirmed:        { bg: Colors.successBg, text: Colors.success, label: 'Confirmed' },
  en_route:         { bg: Colors.infoBg, text: Colors.info, label: 'En Route' },
  in_progress:      { bg: Colors.primaryMuted, text: Colors.primaryDark, label: 'In Progress' },
  completed:        { bg: Colors.successBg, text: Colors.success, label: 'Completed' },
  cancelled:        { bg: Colors.errorBg, text: Colors.error, label: 'Cancelled' },
  cancelled_system: { bg: Colors.errorBg, text: Colors.error, label: 'Cancelled' },
  declined:         { bg: Colors.errorBg, text: Colors.error, label: 'Declined' },
  reassigning:      { bg: Colors.warningBg, text: Colors.warning, label: 'Reassigning' },
  pending:          { bg: Colors.warningBg, text: Colors.warning, label: 'Pending' },
  high_priority:    { bg: Colors.errorBg, text: Colors.error, label: '⚠ High Priority' },
};

interface StatusChipProps {
  status: string;
  size?: 'sm' | 'md';
}

export default function StatusChip({ status, size = 'md' }: StatusChipProps) {
  const config = STATUS_CONFIG[status] || { bg: Colors.borderLight, text: Colors.textSecondary, label: status };
  return (
    <View style={[styles.chip, { backgroundColor: config.bg }, size === 'sm' && styles.chipSm]}>
      <Text style={[styles.label, { color: config.text }, size === 'sm' && styles.labelSm]}>
        {config.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full, alignSelf: 'flex-start' },
  chipSm: { paddingHorizontal: 8, paddingVertical: 2 },
  label: { fontSize: 12, fontWeight: '700' },
  labelSm: { fontSize: 10 },
});
