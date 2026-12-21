export const fontFamilies = {
  heading: 'sans-serif',
  body: 'sans-serif',
  mono: 'monospace',
} as const;

export const colors = {
  primary: '#611F69',
  primaryPressed: '#4A154B',
  primaryActive: '#481A54',
  primaryContainer: '#F9F0FF',
  onPrimary: '#FFFFFF',
  onPrimaryContainer: '#611F69',
  link: '#1264A3',
  linkPressed: '#0D4080',
  linkActive: '#0A2540',
  dark: '#1D1D1D',
  darkSurface: '#4A154B',
  onDark: '#FFFFFF',
  gold: '#FFEEAA',
  yellow: '#FCC003',
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceVariant: '#F5F5F5',
  surfacePressed: '#E8E0ED',
  textPrimary: '#000000',
  textSecondary: '#1D1D1D',
  textTertiary: '#696969',
  textDisabled: '#696969',
  placeholder: '#696969',
  border: '#EFEFEF',
  borderStrong: '#E8E0ED',
  inputBorder: '#D0D0D0',
  inputBorderSoft: '#D0D0D0',
  divider: '#EFEFEF',
  success: '#45C65A',
  successText: '#2E7D32',
  successContainer: '#EBF7E6',
  warning: '#FCC003',
  warningText: '#8A6100',
  warningContainer: '#FBF3E0',
  danger: '#C62828',
  dangerPressed: '#9E1F1F',
  dangerContainer: '#FEF0F3',
  inputErrorBackground: '#FEF0F3',
  info: '#1264A3',
  infoContainer: '#EAF5FE',
  overlay: 'rgba(0, 0, 0, 0.4)',
  white: '#FFFFFF',
  transparent: 'transparent',
  status: {
    pending: { background: '#F9F0FF', foreground: '#611F69', border: '#611F69' },
    completed: { background: '#EBF7E6', foreground: '#2E7D32', border: '#45C65A' },
    overdue: { background: '#FEF0F3', foreground: '#C62828', border: '#C62828' },
    swapped: { background: '#EAF5FE', foreground: '#1264A3', border: '#1264A3' },
    canceled: { background: '#F5F5F5', foreground: '#696969', border: '#D0D0D0' },
    warning: { background: '#FBF3E0', foreground: '#8A6100', border: '#FCC003' },
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
  giant: 64,
} as const;

export const layout = {
  screenPadding: spacing.lg,
  minTouchTarget: 48,
  maxContentWidth: 560,
  inputMinHeight: 48,
  multilineMinHeight: 112,
  brandMarkSize: 72,
  badgePaddingVertical: 6,
} as const;

export const radii = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
  button: 4,
  input: 4,
  card: 12,
  badge: 16,
} as const;

export const borderWidths = {
  thin: 1,
  thick: 2,
  emphasized: 3,
} as const;

export const iconSizes = {
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
} as const;

export const fontSizes = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

export const lineHeights = {
  xs: 18,
  sm: 20,
  md: 24,
  lg: 26,
  xl: 30,
  xxl: 40,
} as const;

export const fontWeights = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extraBold: '800',
} as const;

export const typography = {
  title: {
    fontFamily: fontFamilies.heading,
    fontSize: fontSizes.xxl,
    lineHeight: lineHeights.xxl,
    fontWeight: fontWeights.bold,
  },
  subtitle: {
    fontFamily: fontFamilies.heading,
    fontSize: fontSizes.xl,
    lineHeight: lineHeights.xl,
    fontWeight: fontWeights.bold,
  },
  body: {
    fontFamily: fontFamilies.body,
    fontSize: fontSizes.md,
    lineHeight: lineHeights.md,
    fontWeight: fontWeights.regular,
  },
  label: {
    fontFamily: fontFamilies.body,
    fontSize: fontSizes.sm,
    lineHeight: lineHeights.sm,
    fontWeight: fontWeights.bold,
  },
  caption: {
    fontFamily: fontFamilies.body,
    fontSize: fontSizes.sm,
    lineHeight: lineHeights.sm,
    fontWeight: fontWeights.regular,
  },
  button: {
    fontFamily: fontFamilies.body,
    fontSize: 15,
    lineHeight: lineHeights.sm,
    fontWeight: fontWeights.regular,
  },
  code: {
    fontFamily: fontFamilies.mono,
    fontSize: fontSizes.sm,
    lineHeight: lineHeights.sm,
    fontWeight: fontWeights.regular,
  },
} as const;

export const shadows = {
  sm: {
    boxShadow: '0px 0px 32px rgba(0, 0, 0, 0.1)',
  },
  md: {
    boxShadow: '0px 8px 40px rgba(0, 0, 0, 0.15)',
  },
  lg: {
    boxShadow: '0px 16px 48px rgba(0, 0, 0, 0.2)',
  },
  xl: {
    boxShadow: '0px 20px 56px rgba(0, 0, 0, 0.25)',
  },
  focus: {
    boxShadow: '0px 0px 0px 3px rgba(18, 100, 163, 0.1)',
  },
} as const;
