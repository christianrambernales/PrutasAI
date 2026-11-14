// PrutasAI Mobile App Theme & Design System
export const COLORS = {
  // Primary - deep forest green (WCAG AA/AAA verified on white)
  primary: '#123D24',
  primaryLight: '#226b42',
  primaryDark: '#0b2b19',
  primarySurface: '#eaf4ed',

  // Accent - high-contrast warm harvest amber/terracotta
  accent: '#9A3412',
  accentLight: '#fef3c7',
  accentDark: '#7C2D12',

  // Semantic palette aliases
  canopyDeep: '#123D24',
  fieldParchment: '#F4F6F3',
  cardSurface: '#FFFFFF',
  leafBorder: 'rgba(18, 61, 36, 0.14)',
  soilInk: '#0F1D14',
  barkMuted: '#3B4F41',
  harvestAmber: '#9A3412',

  // Severity colors (WCAG 2.2 AA paired with respective surfaces)
  severityMild: '#854D0E',
  severityEarly: '#854D0E',
  severityModerate: '#9A3412',
  severitySevere: '#991B1B',
  healthy: '#14532D',
  awareness: '#1E3A8A',
  healthySurface: '#DCFCE7',
  mildSurface: '#FEF9C3',
  moderateSurface: '#FFEDD5',
  severeSurface: '#FEE2E2',
  awarenessSurface: '#DBEAFE',
  warningSurface: '#FEF9C3',
  warningText: '#854D0E',
  errorSurface: '#FEE2E2',
  infoSurface: '#DBEAFE',
  focus: '#0284c7',

  // Progress status
  improving: '#14532D',
  worsening: '#991B1B',
  stable: '#0369a1',
  newDisease: '#991B1B',
  resolved: '#226b42',

  // Neutrals
  background: '#F4F6F3',
  surface: '#FFFFFF',
  surfaceAlt: '#eaf4ed',
  text: '#0F1D14',
  textSecondary: '#3B4F41',
  textLight: '#4f6356',
  border: 'rgba(18, 61, 36, 0.14)',
  borderStrong: '#4A5D50',

  // Dark mode
  darkBg: '#0d1117',
  darkSurface: '#161b22',
  darkText: '#f0f6fc',
  darkBorder: '#30363d',

  // Alerts
  error: '#991B1B',
  warning: '#854D0E',
  success: '#14532D',
  info: '#1E3A8A',
} as const;

export const FONTS = {
  regular: 'PlusJakartaSans-Regular',
  medium: 'PlusJakartaSans-SemiBold',
  semiBold: 'PlusJakartaSans-SemiBold',
  bold: 'PlusJakartaSans-Bold',
  extraBold: 'PlusJakartaSans-Bold',
  sizes: {
    // Redesign 16/14/12 dp type scale
    badge: 12,
    secondary: 14,
    body: 16,
    heading: 18,
    display: 24,
    // Legacy scale preserved for screen-by-screen migration
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    xxl: 24,
    title: 28,
    hero: 34,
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
