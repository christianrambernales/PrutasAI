import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { isMotionInstant, NATIVE_DRIVER, usePressScale, useReducedMotion } from '../motion';
import {
  COLORS,
  RADIUS,
  SEVERITY_COLOR,
  SEVERITY_LABEL,
  SEVERITY_TOKENS,
  SeverityKey,
  SPACING,
} from '../tokens';
import { Icon, IconName } from './Icon';
import { AppText, Row } from './primitives';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** A pill. `tone` picks the surface; `dotColor` adds a leading status dot. */
export function Chip({
  label,
  dotColor,
  tone = 'solid',
  icon,
  color,
}: {
  label: string;
  dotColor?: string;
  tone?: 'solid' | 'outline' | 'selected' | 'warning';
  icon?: IconName;
  color?: string;
}) {
  const toneStyle: ViewStyle =
    tone === 'outline'
      ? { backgroundColor: 'transparent', borderWidth: 1, borderColor: COLORS.border }
      : tone === 'selected'
        ? { backgroundColor: COLORS.primary }
        : tone === 'warning'
          ? { backgroundColor: COLORS.warningSurface }
          : { backgroundColor: COLORS.surfaceAlt };

  const textColor =
    color ??
    (tone === 'selected' ? COLORS.surface : tone === 'warning' ? COLORS.warningText : tone === 'outline' ? COLORS.textSecondary : COLORS.primary);
  const constrainForNarrowRows = label.length > 24;

  return (
    <View style={[styles.chip, toneStyle, constrainForNarrowRows && styles.longChip]}>
      {dotColor ? <View style={[styles.dot, { backgroundColor: dotColor }]} /> : null}
      {icon ? <Icon name={icon} size={13} color={textColor} /> : null}
      <AppText variant="xsSemi" color={textColor} style={{ flexShrink: 1 }}>
        {label}
      </AppText>
    </View>
  );
}

/** Chip whose colour and wording come from a severity value the core layer emits. */
export function StatusChip({ status, label }: { status: SeverityKey; label?: string }) {
  return <Chip label={label ?? SEVERITY_LABEL[status]} dotColor={SEVERITY_COLOR[status]} />;
}

export interface ButtonProps {
  label: string;
  accessibilityLabel?: string;
  onPress?: () => void;
  variant?: 'primary' | 'accent' | 'secondary' | 'outline' | 'danger' | 'ghost';
  icon?: IconName;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Button({
  label,
  accessibilityLabel,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  fullWidth,
  style,
  testID,
}: ButtonProps) {
  const [focused, setFocused] = useState(false);
  const isOutline = variant === 'secondary' || variant === 'outline';
  const isGhost = variant === 'ghost';
  const bg =
    variant === 'primary'
      ? COLORS.primary
      : variant === 'accent'
        ? COLORS.accent
        : variant === 'danger'
          ? COLORS.error
          : isGhost
            ? 'transparent'
            : COLORS.surface;
  const fg =
    variant === 'primary' || variant === 'accent' || variant === 'danger'
      ? COLORS.surface
      : COLORS.primary;
  const pressedBg =
    variant === 'primary'
      ? COLORS.primaryDark
      : variant === 'accent'
        ? COLORS.accentDark
        : isOutline || isGhost
          ? COLORS.primarySurface
          : COLORS.error;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: pressed ? pressedBg : bg, opacity: disabled ? 0.5 : 1 },
        isOutline && { borderColor: COLORS.primary },
        fullWidth && { alignSelf: 'stretch', width: '100%' },
        focused && styles.focused,
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <AppText variant="mdSemi" color={fg} center style={{ flexShrink: 1, fontWeight: variant === 'accent' ? '800' : '700' }}>
        {label}
      </AppText>
    </Pressable>
  );
}

export interface IconButtonProps {
  icon: IconName;
  accessibilityLabel: string;
  onPress?: () => void;
  size?: number;
  color?: string;
  variant?: 'ghost' | 'surface' | 'primary' | 'accent' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Accessible icon-only button enforcing a minimum 48x48dp touch target. */
export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  size = 22,
  color,
  variant = 'ghost',
  disabled,
  style,
  testID,
}: IconButtonProps) {
  const [focused, setFocused] = useState(false);
  const bg =
    variant === 'primary'
      ? COLORS.primary
      : variant === 'accent'
        ? COLORS.accent
        : variant === 'danger'
          ? COLORS.error
          : variant === 'surface'
            ? COLORS.surface
            : 'transparent';
  const fg =
    color ??
    (variant === 'primary' || variant === 'accent' || variant === 'danger'
      ? COLORS.surface
      : COLORS.primary);
  const pressedBg =
    variant === 'primary'
      ? COLORS.primaryDark
      : variant === 'accent'
        ? COLORS.accentDark
        : variant === 'danger'
          ? COLORS.error
          : COLORS.primarySurface;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.iconButton,
        { backgroundColor: pressed && !disabled ? pressedBg : bg, opacity: disabled ? 0.5 : 1 },
        variant === 'surface' && { borderColor: COLORS.leafBorder, borderWidth: 1 },
        focused && styles.focused,
        style,
      ]}
    >
      <Icon name={icon} size={size} color={fg} />
    </Pressable>
  );
}

export type BadgeVariant =
  | 'neutral'
  | 'primary'
  | 'mild'
  | 'moderate'
  | 'severe'
  | 'healthy'
  | 'awareness'
  | 'info'
  | 'warning'
  | 'sample'
  | 'offline';

export interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const BADGE_TONES: Record<BadgeVariant, { bg: string; fg: string; border: string; defaultIcon?: IconName }> = {
  neutral: { bg: COLORS.surfaceAlt, fg: COLORS.textSecondary, border: COLORS.leafBorder },
  primary: { bg: COLORS.primarySurface, fg: COLORS.primary, border: COLORS.primary },
  mild: { bg: SEVERITY_TOKENS.mild.bg, fg: SEVERITY_TOKENS.mild.fg, border: SEVERITY_TOKENS.mild.border, defaultIcon: SEVERITY_TOKENS.mild.icon },
  moderate: { bg: SEVERITY_TOKENS.moderate.bg, fg: SEVERITY_TOKENS.moderate.fg, border: SEVERITY_TOKENS.moderate.border, defaultIcon: SEVERITY_TOKENS.moderate.icon },
  severe: { bg: SEVERITY_TOKENS.severe.bg, fg: SEVERITY_TOKENS.severe.fg, border: SEVERITY_TOKENS.severe.border, defaultIcon: SEVERITY_TOKENS.severe.icon },
  healthy: { bg: SEVERITY_TOKENS.healthy.bg, fg: SEVERITY_TOKENS.healthy.fg, border: SEVERITY_TOKENS.healthy.border, defaultIcon: SEVERITY_TOKENS.healthy.icon },
  awareness: { bg: SEVERITY_TOKENS.awareness.bg, fg: SEVERITY_TOKENS.awareness.fg, border: SEVERITY_TOKENS.awareness.border, defaultIcon: SEVERITY_TOKENS.awareness.icon },
  info: { bg: COLORS.infoSurface, fg: COLORS.info, border: COLORS.info, defaultIcon: 'info' },
  warning: { bg: COLORS.warningSurface, fg: COLORS.warningText, border: COLORS.warningText, defaultIcon: 'warning' },
  sample: { bg: COLORS.warningSurface, fg: COLORS.warningText, border: COLORS.warningText, defaultIcon: 'info' },
  offline: { bg: COLORS.surfaceAlt, fg: COLORS.primary, border: COLORS.primary, defaultIcon: 'wifiOff' },
};

/** High-contrast 12dp-floor badge pairing surface/border colors with an optional icon. */
export function Badge({ label, variant = 'neutral', icon, style, testID }: BadgeProps) {
  const tone = BADGE_TONES[variant];
  const resolvedIcon = icon ?? tone.defaultIcon;
  return (
    <View
      testID={testID}
      style={[
        styles.badgePill,
        { backgroundColor: tone.bg, borderColor: tone.border },
        style,
      ]}
    >
      {resolvedIcon ? <Icon name={resolvedIcon} size={13} color={tone.fg} /> : null}
      <AppText variant="badge" color={tone.fg} style={{ flexShrink: 1 }}>
        {label}
      </AppText>
    </View>
  );
}

export interface TabOption {
  key: string;
  label: string;
  icon?: IconName;
}

export interface TabsProps {
  items: TabOption[];
  activeKey: string;
  onChange: (key: string) => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Accessible horizontal tab bar with 48dp touch targets and 8dp gaps. */
export function Tabs({ items, activeKey, onChange, style, testID }: TabsProps) {
  const [focusedKey, setFocusedKey] = useState<string | null>(null);
  return (
    <Row
      testID={testID}
      accessibilityRole="tablist"
      gap={SPACING.sm}
      style={[styles.tabsContainer, style]}
    >
      {items.map(tab => {
        const active = tab.key === activeKey;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(tab.key)}
            onFocus={() => setFocusedKey(tab.key)}
            onBlur={() => setFocusedKey(null)}
            style={({ pressed }) => [
              styles.tabButton,
              active && styles.tabButtonActive,
              pressed && !active && { backgroundColor: COLORS.primarySurface },
              focusedKey === tab.key && styles.focused,
            ]}
          >
            {tab.icon ? (
              <Icon name={tab.icon} size={18} color={active ? COLORS.primary : COLORS.textSecondary} />
            ) : null}
            <AppText
              variant="secondarySemi"
              color={active ? COLORS.primary : COLORS.textSecondary}
              center
              style={{ flexShrink: 1 }}
            >
              {tab.label}
            </AppText>
          </Pressable>
        );
      })}
    </Row>
  );
}

export interface SegmentedControlProps {
  options: Array<string | { value: string; label: string }>;
  value: string;
  onChange?: (value: string) => void;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Accessible segmented control with 48dp touch targets and 8dp gaps. */
export function SegmentedControl({
  options,
  value,
  onChange,
  fullWidth = false,
  accessibilityLabel,
  style,
  testID,
}: SegmentedControlProps) {
  const [focusedOption, setFocusedOption] = useState<string | null>(null);
  return (
    <Row
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      style={[styles.segment, fullWidth && styles.segmentFullWidth, style]}
      gap={SPACING.sm}
    >
      {options.map(option => {
        const optionValue = typeof option === 'string' ? option : option.value;
        const optionLabel = typeof option === 'string' ? option : option.label;
        const active = optionValue === value;
        return (
          <Pressable
            key={optionValue}
            accessibilityRole="button"
            accessibilityLabel={optionLabel}
            accessibilityState={{ selected: active }}
            onPress={() => onChange?.(optionValue)}
            onFocus={() => setFocusedOption(optionValue)}
            onBlur={() => setFocusedOption(null)}
            style={[
              styles.segmentItem,
              fullWidth && styles.segmentItemFullWidth,
              active && styles.segmentItemActive,
              focusedOption === optionValue && styles.focused,
            ]}
          >
            <AppText
              variant="secondarySemi"
              color={active ? COLORS.primary : COLORS.textSecondary}
              center
              style={{ flexShrink: 1 }}
            >
              {optionLabel}
            </AppText>
          </Pressable>
        );
      })}
    </Row>
  );
}

export function Toggle({
  on,
  onPress,
  accessibilityLabel,
}: {
  on: boolean;
  onPress?: () => void;
  /** Required in practice: the switch sits beside its label, never inside it. */
  accessibilityLabel?: string;
}) {
  const [focused, setFocused] = useState(false);
  const pointerRef = React.useRef(false);
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const knobOffset = useRef(new Animated.Value(on ? 22 : 0)).current;
  const press = usePressScale(false, 0.94);

  useEffect(() => {
    if (instant) {
      knobOffset.setValue(on ? 22 : 0);
      return;
    }
    knobOffset.stopAnimation();
    Animated.spring(knobOffset, {
      toValue: on ? 22 : 0,
      speed: 26,
      bounciness: 5,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [instant, knobOffset, on]);

  return (
    <AnimatedPressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: on }}
      onPressIn={() => {
        pointerRef.current = true;
        setFocused(false);
        press.onPressIn();
      }}
      onPressOut={() => {
        press.onPressOut();
      }}
      onPress={() => {
        pointerRef.current = false;
        setFocused(false);
        onPress?.();
      }}
      onFocus={() => {
        if (pointerRef.current) {
          pointerRef.current = false;
          setFocused(false);
          return;
        }
        setFocused(true);
      }}
      onBlur={() => {
        pointerRef.current = false;
        setFocused(false);
      }}
      style={[styles.toggleTarget, focused && styles.focused, press.scaleStyle]}
    >
      <View
        style={[
          styles.track,
          { backgroundColor: on ? COLORS.primary : '#cbd5e1' },
        ]}
      >
        <Animated.View
          style={[
            styles.knob,
            {
              left: 3,
              transform: [{ translateX: instant ? (on ? 22 : 0) : knobOffset }],
            },
          ]}
        >
          {on ? (
            <Icon name="check" size={12} color={COLORS.primary} />
          ) : (
            <View style={styles.knobDot} />
          )}
        </Animated.View>
      </View>
    </AnimatedPressable>
  );
}

export function Segmented({
  options,
  value,
  onChange,
  fullWidth = false,
}: {
  options: Array<string | { value: string; label: string }>;
  value: string;
  onChange?: (v: string) => void;
  /** Give each option an equal share of a narrow parent container. */
  fullWidth?: boolean;
}) {
  const [focusedOption, setFocusedOption] = useState<string | null>(null);
  return (
    <Row style={[styles.segment, fullWidth && styles.segmentFullWidth]} gap={2}>
      {options.map(option => {
        const optionValue = typeof option === 'string' ? option : option.value;
        const optionLabel = typeof option === 'string' ? option : option.label;
        const active = optionValue === value;
        return (
          <Pressable
            key={optionValue}
            accessibilityRole="button"
            accessibilityLabel={optionLabel}
            accessibilityState={{ selected: active }}
            onPress={() => onChange?.(optionValue)}
            onFocus={() => setFocusedOption(optionValue)}
            onBlur={() => setFocusedOption(null)}
            style={[
              styles.segmentItem,
              fullWidth && styles.segmentItemFullWidth,
              active && styles.segmentItemActive,
              focusedOption === optionValue && styles.focused,
            ]}
          >
            <AppText variant="smSemi" color={active ? COLORS.primary : COLORS.textSecondary} center style={{ flexShrink: 1 }}>
              {optionLabel}
            </AppText>
          </Pressable>
        );
      })}
    </Row>
  );
}

/** Tappable row that reveals a chevron — used by lists that drill down. */
export function PressableRow({
  onPress,
  children,
  style,
  accessibilityLabel,
  selected,
  disabled,
}: {
  onPress?: () => void;
  children: React.ReactNode;
  style?: ViewStyle;
  accessibilityLabel?: string;
  /** Surfaces selection to assistive tech and to the interaction tests. */
  selected?: boolean;
  disabled?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={selected === undefined ? { disabled } : { selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [{ minHeight: 48, justifyContent: 'center', opacity: pressed && !disabled ? 0.7 : 1, borderWidth: 2, borderColor: 'transparent', borderRadius: RADIUS.md }, style, focused && styles.focused]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    alignSelf: 'flex-start',
  },
  longChip: { maxWidth: '50%' },
  dot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  button: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingVertical: 12,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.button,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  toggleTarget: {
    minWidth: 52,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: RADIUS.full,
  },
  track: {
    width: 52,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    position: 'relative',
  },
  knob: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0f2316',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 2,
  },
  knobDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#94a3b8',
  },
  segment: { backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.md, padding: 4, flexWrap: 'wrap' },
  segmentFullWidth: { alignSelf: 'stretch' },
  segmentItem: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  segmentItemFullWidth: { flex: 1, minWidth: 0, alignItems: 'center' },
  segmentItemActive: { backgroundColor: COLORS.surface },
  iconButton: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.button,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  tabsContainer: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    padding: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.leafBorder,
  },
  tabButton: {
    flex: 1,
    minWidth: 48,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.sm + 4,
    borderRadius: RADIUS.sm,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  tabButtonActive: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.leafBorder,
  },
  focused: { borderColor: COLORS.focus },
});
