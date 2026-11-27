// app/src/ui/__tests__/tokensAndContrast.test.ts
import { COLORS, FONTS, SEVERITY_TOKENS, SPACING, TEXT } from '../tokens';
import { contrastRatio } from '../contrast';

describe('Design tokens and WCAG 2.2 AA contrast (Deliverable 2)', () => {
  it('restores f29cb2a 5-weight font scale and xs..hero typography ramp', () => {
    expect(FONTS.medium).toBe('PlusJakartaSans-Medium');
    expect(FONTS.extraBold).toBe('PlusJakartaSans-ExtraBold');
    expect(FONTS.sizes).toMatchObject({
      xs: 11,
      sm: 13,
      md: 15,
      lg: 17,
      xl: 20,
      xxl: 24,
      title: 28,
      hero: 34,
    });
    expect(TEXT.xs.fontSize).toBe(11);
    expect(TEXT.sm.fontSize).toBe(13);
    expect(TEXT.md.fontSize).toBe(15);
    expect(TEXT.hero.fontSize).toBe(34);
  });

  it('enforces 16dp body, 14dp secondary, and 12dp badge floor', () => {
    expect(FONTS.sizes.body).toBe(16);
    expect(FONTS.sizes.secondary).toBe(14);
    expect(FONTS.sizes.badge).toBe(12);
    expect(TEXT.body.fontSize).toBe(16);
    expect(TEXT.secondary.fontSize).toBe(14);
    expect(TEXT.badge.fontSize).toBe(12);
  });

  it('uses an 8dp spacing grid', () => {
    expect(SPACING.xs).toBe(4);
    expect(SPACING.sm).toBe(8);
    expect(SPACING.md).toBe(16);
    expect(SPACING.lg).toBe(24);
    expect(SPACING.xl).toBe(32);
    expect(SPACING.xxl).toBe(48);
  });

  it('renames early severity to mild and pairs each level with an icon', () => {
    expect(SEVERITY_TOKENS.mild.icon).toBeDefined();
    expect(SEVERITY_TOKENS.moderate.icon).toBeDefined();
    expect(SEVERITY_TOKENS.severe.icon).toBeDefined();
    expect('early' in SEVERITY_TOKENS).toBe(false);
  });

  it('meets 4.5:1 contrast for all text pairs and 3:1 for UI borders/focus', () => {
    expect(contrastRatio(COLORS.text, COLORS.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(COLORS.textSecondary, COLORS.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(COLORS.surface, COLORS.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(COLORS.surface, COLORS.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(SEVERITY_TOKENS.mild.fg, SEVERITY_TOKENS.mild.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(SEVERITY_TOKENS.moderate.fg, SEVERITY_TOKENS.moderate.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(SEVERITY_TOKENS.severe.fg, SEVERITY_TOKENS.severe.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(COLORS.focus, COLORS.surface)).toBeGreaterThanOrEqual(3.0);
    expect(contrastRatio(COLORS.borderStrong, COLORS.surface)).toBeGreaterThanOrEqual(3.0);
  });
});
