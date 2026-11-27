import { TextStyle } from 'react-native';
import type { IconName } from './components/Icon';
import { COLORS, FONTS } from './theme';

export { COLORS, FONTS, RADIUS, SHADOWS, SPACING } from './theme';

/** The type ramp. Sizes come from FONTS.sizes; line heights are set here. */
export const TEXT = {
  // Redesign WCAG-grounded scale (400 / 600 / 700 weights, 12dp floor)
  display: { fontSize: FONTS.sizes.display, lineHeight: 32, fontWeight: '700', letterSpacing: -0.4 },
  heading: { fontSize: FONTS.sizes.heading, lineHeight: 24, fontWeight: '700', letterSpacing: -0.2 },
  body: { fontSize: FONTS.sizes.body, lineHeight: 24, fontWeight: '400' },
  bodySemi: { fontSize: FONTS.sizes.body, lineHeight: 24, fontWeight: '600' },
  secondary: { fontSize: FONTS.sizes.secondary, lineHeight: 20, fontWeight: '400' },
  secondarySemi: { fontSize: FONTS.sizes.secondary, lineHeight: 20, fontWeight: '600' },
  badge: { fontSize: FONTS.sizes.badge, lineHeight: 16, fontWeight: '700' },
  // Legacy scale preserved for gradual screen migration
  hero: { fontSize: FONTS.sizes.hero, lineHeight: 42, fontWeight: '800', letterSpacing: -0.7 },
  title: { fontSize: FONTS.sizes.title, lineHeight: 35, fontWeight: '800', letterSpacing: -0.5 },
  xxl: { fontSize: FONTS.sizes.xxl, lineHeight: 31, fontWeight: '800', letterSpacing: -0.4 },
  xl: { fontSize: FONTS.sizes.xl, lineHeight: 26, fontWeight: '800', letterSpacing: -0.3 },
  lg: { fontSize: FONTS.sizes.lg, lineHeight: 23, fontWeight: '700' },
  md: { fontSize: FONTS.sizes.md, lineHeight: 21, fontWeight: '400' },
  mdSemi: { fontSize: FONTS.sizes.md, lineHeight: 20, fontWeight: '600' },
  sm: { fontSize: FONTS.sizes.sm, lineHeight: 18, fontWeight: '400' },
  smSemi: { fontSize: FONTS.sizes.sm, lineHeight: 18, fontWeight: '600' },
  xs: { fontSize: FONTS.sizes.xs, lineHeight: 14, fontWeight: '500' },
  xsSemi: { fontSize: FONTS.sizes.xs, lineHeight: 14, fontWeight: '600' },
} satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof TEXT;

export type SeverityLevel = 'mild' | 'moderate' | 'severe';

export interface SeverityToken {
  fg: string;
  bg: string;
  border: string;
  icon: IconName;
  labelKey: string;
}

/** WCAG 2.2 AA severity and status tokens pairing foreground/background/border with icons. */
export const SEVERITY_TOKENS: Record<
  SeverityLevel | 'healthy' | 'awareness' | 'undetermined',
  SeverityToken
> = {
  mild: {
    fg: '#854D0E',
    bg: '#FEF9C3',
    border: '#854D0E',
    icon: 'info',
    labelKey: 'mild',
  },
  moderate: {
    fg: '#9A3412',
    bg: '#FFEDD5',
    border: '#9A3412',
    icon: 'warning',
    labelKey: 'moderate',
  },
  severe: {
    fg: '#991B1B',
    bg: '#FEE2E2',
    border: '#991B1B',
    icon: 'warning',
    labelKey: 'severe',
  },
  healthy: {
    fg: '#14532D',
    bg: '#DCFCE7',
    border: '#14532D',
    icon: 'check',
    labelKey: 'healthy',
  },
  awareness: {
    fg: '#1E3A8A',
    bg: '#DBEAFE',
    border: '#1E3A8A',
    icon: 'info',
    labelKey: 'awareness',
  },
  undetermined: {
    fg: '#3B4F41',
    bg: '#F4F6F3',
    border: '#4A5D50',
    icon: 'search',
    labelKey: 'undetermined',
  },
} as const;

/** Severity and progress colours, keyed by the values the core layer emits. */
export const SEVERITY_COLOR = {
  mild: COLORS.severityMild,
  early: COLORS.severityEarly,
  moderate: COLORS.severityModerate,
  severe: COLORS.severitySevere,
  undetermined: COLORS.textLight,
  healthy: COLORS.healthy,
} as const;

export const SEVERITY_LABEL = {
  mild: 'Mild',
  early: 'Early',
  moderate: 'Moderate',
  severe: 'Severe',
  undetermined: 'Undetermined',
  healthy: 'Healthy',
} as const;

export type SeverityKey = keyof typeof SEVERITY_COLOR;
