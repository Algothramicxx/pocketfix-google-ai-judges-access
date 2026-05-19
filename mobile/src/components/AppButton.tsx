import React from 'react';
import {
  TouchableOpacity, Text, ActivityIndicator, StyleSheet, ViewStyle,
} from 'react-native';
import { Colors, Radius, Shadows } from '../theme/tokens';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'lg' | 'md' | 'sm';
  icon?: string;
  style?: ViewStyle;
}

export default function AppButton({
  label, onPress, loading = false, disabled = false,
  variant = 'primary', size = 'lg', icon, style,
}: AppButtonProps) {
  const isDisabled = disabled || loading;

  const theme = {
    primary:   { bg: Colors.primary, text: '#FFF', disabledBg: '#93C5FD', border: 'transparent', shadow: Shadows.glow },
    secondary: { bg: Colors.surface, text: Colors.text, disabledBg: '#F1F5F9', border: Colors.border, shadow: Shadows.sm },
    ghost:     { bg: 'transparent', text: Colors.primary, disabledBg: 'transparent', border: Colors.primary, shadow: {} },
    danger:    { bg: Colors.error, text: '#FFF', disabledBg: '#FCA5A5', border: 'transparent', shadow: Shadows.md },
  }[variant];

  const heights = { lg: 52, md: 44, sm: 36 };
  const fontSizes = { lg: 16, md: 14, sm: 13 };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.75}
      style={[
        styles.base,
        {
          height: heights[size],
          backgroundColor: isDisabled ? theme.disabledBg : theme.bg,
          borderColor: theme.border,
          borderWidth: variant === 'ghost' || variant === 'secondary' ? 1.5 : 0,
          borderRadius: size === 'sm' ? Radius.sm : Radius.md,
        },
        !isDisabled && variant === 'primary' && Shadows.glow,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={theme.text} size="small" />
      ) : (
        <Text style={[styles.label, { color: isDisabled && variant !== 'ghost' ? '#94A3B8' : theme.text, fontSize: fontSizes[size] }]}>
          {icon ? `${icon}  ${label}` : label}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    width: '100%',
  },
  label: { fontWeight: '700', letterSpacing: 0.2 },
});
