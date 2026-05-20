import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Radius } from '../theme/tokens';
import { useTranslation } from 'react-i18next';

const STATUS_CONFIG: Record<string, { bg: string; text: string; translationKey: string; defaultLabel: string }> = {
  requested:        { bg: Colors.warningBg, text: Colors.warning, translationKey: 'bookingStatus.requested', defaultLabel: 'Requested' },
  dispatched:       { bg: Colors.primaryMuted, text: Colors.primaryDark, translationKey: 'bookingStatus.dispatched', defaultLabel: 'Dispatched' },
  accepted:         { bg: Colors.primaryMuted, text: Colors.primaryDark, translationKey: 'bookingStatus.accepted', defaultLabel: 'Accepted' },
  confirmed:        { bg: Colors.successBg, text: Colors.success, translationKey: 'bookingStatus.accepted', defaultLabel: 'Accepted' },
  en_route:         { bg: Colors.infoBg, text: Colors.info, translationKey: 'bookingStatus.en_route', defaultLabel: 'En Route' },
  in_progress:      { bg: Colors.primaryMuted, text: Colors.primaryDark, translationKey: 'bookingStatus.in_progress', defaultLabel: 'In Progress' },
  completed:        { bg: Colors.successBg, text: Colors.success, translationKey: 'bookingStatus.completed', defaultLabel: 'Completed' },
  cancelled:        { bg: Colors.errorBg, text: Colors.error, translationKey: 'bookingStatus.cancelled', defaultLabel: 'Cancelled' },
  cancelled_system: { bg: Colors.errorBg, text: Colors.error, translationKey: 'bookingStatus.cancelled', defaultLabel: 'Cancelled' },
  declined:         { bg: Colors.errorBg, text: Colors.error, translationKey: 'bookingStatus.cancelled', defaultLabel: 'Cancelled' },
  reassigning:      { bg: Colors.warningBg, text: Colors.warning, translationKey: 'bookingStatus.reassigned', defaultLabel: 'Reassigning' },
  pending:          { bg: Colors.warningBg, text: Colors.warning, translationKey: 'bookingStatus.requested', defaultLabel: 'Pending' },
  high_priority:    { bg: Colors.errorBg, text: Colors.error, translationKey: 'chat.urgent', defaultLabel: 'Urgent ⚡' },
};

interface StatusChipProps {
  status: string;
  size?: 'sm' | 'md';
}

export default function StatusChip({ status, size = 'md' }: StatusChipProps) {
  const { t } = useTranslation();
  const config = STATUS_CONFIG[status] || { bg: Colors.borderLight, text: Colors.textSecondary, translationKey: '', defaultLabel: status };
  
  const displayLabel = config.translationKey ? String(t(config.translationKey, config.defaultLabel)) : status;

  return (
    <View style={[styles.chip, { backgroundColor: config.bg }, size === 'sm' && styles.chipSm]}>
      <Text style={[styles.label, { color: config.text }, size === 'sm' && styles.labelSm]}>
        {displayLabel}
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
