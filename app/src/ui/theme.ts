// PrutasAI Mobile App Theme & Design System
export const COLORS = {
  // Primary - deep forest green
  primary: '#154d2e',
  primaryLight: '#226b42',
  primaryDark: '#0b2b19',
  primarySurface: '#eaf4ed',

  // Accent - vibrant tropical hue
  accent: '#c2410c',
  accentLight: '#fef3c7',
  accentDark: '#9a3412',

  // Semantic palette aliases (preserved for screen/component compatibility)
  canopyDeep: '#154d2e',
  fieldParchment: '#f2f6f3',
  cardSurface: '#ffffff',
  leafBorder: 'rgba(21, 77, 46, 0.14)',
  soilInk: '#0f1d14',
  barkMuted: '#3f5246',
  harvestAmber: '#c2410c',

  // Severity colors
  severityMild: '#b45309',
  severityEarly: '#b45309',
  severityModerate: '#c2410c',
  severitySevere: '#b91c1c',
  healthy: '#166534',
  awareness: '#1e3a8a',
  healthySurface: '#dcfce7',
  mildSurface: '#fef9c3',
  moderateSurface: '#ffedd5',
  severeSurface: '#fee2e2',
  awarenessSurface: '#dbeafe',
  warningSurface: '#fef3c7',
  warningText: '#92400e',
  errorSurface: '#fee2e2',
  infoSurface: '#e0f2fe',
  focus: '#0284c7',

  // Progress status
  improving: '#166534',
  worsening: '#b91c1c',
  stable: '#0369a1',
  newDisease: '#9b2226',
  resolved: '#226b42',

  // Neutrals
  background: '#f2f6f3',
  surface: '#ffffff',
  surfaceAlt: '#eaf4ed',
  text: '#0f1d14',
  textSecondary: '#3f5246',
  textLight: '#4f6356',
  border: 'rgba(21, 77, 46, 0.14)',
  borderStrong: '#4a5d50',

  // Dark mode
  darkBg: '#0d1117',
  darkSurface: '#161b22',
  darkText: '#f0f6fc',
  darkBorder: '#30363d',

  // Alerts
  error: '#b91c1c',
  warning: '#b45309',
  success: '#166534',
  info: '#0369a1',
} as const;

export const FONTS = {
  regular: 'PlusJakartaSans-Regular',
  medium: 'PlusJakartaSans-Medium',
  semiBold: 'PlusJakartaSans-SemiBold',
  bold: 'PlusJakartaSans-Bold',
  extraBold: 'PlusJakartaSans-ExtraBold',
  sizes: {
    // Original f29cb2a 5-weight scale
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    xxl: 24,
    title: 28,
    hero: 34,
    // Semantic aliases preserved for screen-by-screen migration
    badge: 12,
    secondary: 14,
    body: 16,
    heading: 18,
    display: 24,
  },
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  card: 18,
  button: 14,
  full: 999,
} as const;

export const SHADOWS = {
  sm: {
    shadowColor: '#0f2316',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 8,
  },
} as const;
