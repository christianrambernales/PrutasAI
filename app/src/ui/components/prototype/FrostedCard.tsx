import React, { useEffect, useRef } from 'react';
import {
  AccessibilityRole,
  AccessibilityState,
  Animated,
  Easing,
  Pressable,
  StyleProp,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { isMotionInstant, NATIVE_DRIVER, usePressScale, useReducedMotion } from '../../motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type FrostedCardAccent =
  | 'forest'
  | 'orange'
  | 'amber'
  | 'healthy'
  | 'info'
  | 'severe'
  | 'dashed-orange'
  | 'none';

export interface FrostedCardProps {
  children?: React.ReactNode;
  accentBorder?: FrostedCardAccent;
  surfaceColor?: string;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityRole?: AccessibilityRole;
  accessibilityLabel?: string;
  accessibilityState?: AccessibilityState;
}

const ACCENT_STYLES: Record<Exclude<FrostedCardAccent, 'none'>, ViewStyle> = {
  forest: {
    borderLeftWidth: 4,
    borderLeftColor: '#154d2e',
  },
  orange: {
    borderLeftWidth: 4,
    borderLeftColor: '#c2410c',
  },
  amber: {
    borderLeftWidth: 4,
    borderLeftColor: '#b45309',
    backgroundColor: '#fffbeb',
  },
  healthy: {
    borderLeftWidth: 4,
    borderLeftColor: '#166534',
  },
  info: {
    borderLeftWidth: 4,
    borderLeftColor: '#0369a1',
    backgroundColor: '#f0f9ff',
  },
  severe: {
    borderLeftWidth: 4,
    borderLeftColor: '#b91c1c',
    backgroundColor: '#fef2f2',
  },
  'dashed-orange': {
    borderWidth: 1.5,
    borderColor: '#c2410c',
    borderStyle: 'dashed',
    backgroundColor: '#fff7ed',
  },
};

export function FrostedCard({
  children,
  accentBorder = 'none',
  surfaceColor,
  onPress,
  disabled,
  style,
  testID,
  accessibilityRole,
  accessibilityLabel,
  accessibilityState,
}: FrostedCardProps) {
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const mountOpacity = useRef(new Animated.Value(instant ? 1 : 0)).current;
  const mountTranslateY = useRef(new Animated.Value(instant ? 0 : 8)).current;
  const mountedRef = useRef(false);
  const press = usePressScale(Boolean(disabled), 0.98);

  useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;
    if (instant) {
      mountOpacity.setValue(1);
      mountTranslateY.setValue(0);
      return;
    }
    Animated.parallel([
      Animated.timing(mountOpacity, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }),
      Animated.timing(mountTranslateY, {
        toValue: 0,
        duration: 250,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }),
    ]).start();
  }, [instant, mountOpacity, mountTranslateY]);

  const accentStyle = accentBorder !== 'none' ? ACCENT_STYLES[accentBorder] : null;

  const cardStyle: StyleProp<ViewStyle> = [
    styles.card,
    accentStyle,
    surfaceColor !== undefined ? { backgroundColor: surfaceColor } : null,
    style,
  ];

  if (onPress) {
    return (
      <AnimatedPressable
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        disabled={disabled}
        accessibilityRole={accessibilityRole ?? 'button'}
        accessibilityLabel={accessibilityLabel}
        accessibilityState={accessibilityState}
        testID={testID}
        style={[
          cardStyle,
          press.pressed && !disabled && styles.pressed,
          disabled && { opacity: 0.55 },
          !instant && {
            opacity: disabled ? 0.55 : mountOpacity,
            transform: [{ translateY: mountTranslateY }, { scale: press.scale }],
          },
        ]}
      >
        {children}
      </AnimatedPressable>
    );
  }

  return (
    <Animated.View
      testID={testID}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      style={[
        cardStyle,
        !instant && {
          opacity: mountOpacity,
          transform: [{ translateY: mountTranslateY }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(21, 77, 46, 0.14)',
    paddingVertical: 14,
    paddingHorizontal: 15,
    shadowColor: '#0f2316',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
    position: 'relative',
  },
  pressed: {
    opacity: 0.92,
  },
});
