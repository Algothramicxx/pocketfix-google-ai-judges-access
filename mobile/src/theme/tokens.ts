/**
 * PocketFix Design System Tokens
 * ─────────────────────────────────
 * Single source of truth for all visual properties.
 * Inspired by Uber/Airbnb/Linear mobile UX.
 */

export const Colors = {
  // Brand
  primary:    '#2563EB',
  primaryDark:'#1D4ED8',
  primaryLight:'#3B82F6',
  primaryBg:  '#EFF6FF',
  primaryMuted:'#DBEAFE',

  // Neutrals
  bg:         '#F8FAFC',
  surface:    '#FFFFFF',
  border:     '#E2E8F0',
  borderLight:'#F1F5F9',
  divider:    '#F1F5F9',

  // Text
  text:       '#0F172A',
  textSecondary: '#475569',
  textMuted:  '#94A3B8',
  textInverse:'#FFFFFF',

  // Semantic
  success:    '#059669',
  successBg:  '#ECFDF5',
  warning:    '#D97706',
  warningBg:  '#FFFBEB',
  error:      '#DC2626',
  errorBg:    '#FEF2F2',
  info:       '#0284C7',
  infoBg:     '#F0F9FF',

  // Dark (for traces/logs)
  dark:       '#0F172A',
  darkCard:   '#1E293B',
  darkBorder: '#334155',
  darkText:   '#E2E8F0',
  darkMuted:  '#64748B',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 48,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  full: 999,
} as const;

export const Shadows = {
  sm: {
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  md: {
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  lg: {
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  glow: {
    shadowColor: '#2563EB',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
} as const;

export const Typography = {
  h1:   { fontSize: 28, fontWeight: '800' as const, letterSpacing: -0.5, color: Colors.text },
  h2:   { fontSize: 22, fontWeight: '700' as const, letterSpacing: -0.3, color: Colors.text },
  h3:   { fontSize: 18, fontWeight: '700' as const, color: Colors.text },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 22, color: Colors.text },
  bodySm: { fontSize: 13, fontWeight: '400' as const, lineHeight: 19, color: Colors.textSecondary },
  caption: { fontSize: 12, fontWeight: '500' as const, color: Colors.textMuted },
  label: { fontSize: 13, fontWeight: '600' as const, color: Colors.textSecondary },
  overline: { fontSize: 10, fontWeight: '700' as const, letterSpacing: 0.8, color: Colors.textMuted, textTransform: 'uppercase' as const },
} as const;

// Standard card styling
export const CardStyle = {
  backgroundColor: Colors.surface,
  borderRadius: Radius.lg,
  borderWidth: 1,
  borderColor: Colors.border,
  ...Shadows.md,
} as const;
