import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';

/**
 * Native driver is supported on Android/iOS UI threads; on Web, JS RAF
 * animations run directly without triggering NativeAnimatedModule warnings.
 */
export const NATIVE_DRIVER = Platform.OS !== 'web';

let reducedMotionOverride: boolean | null = null;
const overrideListeners = new Set<(val: boolean) => void>();

export function setReducedMotionOverride(value: boolean | null): void {
  const prevEffective = Boolean(reducedMotionOverride);
  reducedMotionOverride = value;
  const effective = Boolean(reducedMotionOverride);
  if (prevEffective !== effective) {
    overrideListeners.forEach(listener => listener(effective));
  }
}

export function isMotionInstant(reducedMotion: boolean): boolean {
  return process.env.NODE_ENV === 'test' || reducedMotion;
}

/**
 * Returns true only when reduced motion has been explicitly enabled in-app.
 * Note: On Windows 11 with desktop window animations disabled (`MinAnimate=0`)
 * or Android Battery Saver, `AccessibilityInfo.isReduceMotionEnabled()` reports
 * `true` globally and previously disabled 100% of in-app feedback animations.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => Boolean(reducedMotionOverride));

  useEffect(() => {
    setReduced(Boolean(reducedMotionOverride));
    const listener = (next: boolean) => setReduced(next);
    overrideListeners.add(listener);
    return () => {
      overrideListeners.delete(listener);
    };
  }, []);

  return reduced;
}

export function usePressScale(disabled?: boolean, scaleTo = 0.965) {
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const scale = useRef(new Animated.Value(1)).current;
  const [pressed, setPressed] = useState(false);

  const animateTo = (target: number) => {
    if (instant) {
      scale.setValue(1);
      return;
    }
    scale.stopAnimation();
    Animated.spring(scale, {
      toValue: target,
      speed: 32,
      bounciness: 5,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  };

  return {
    pressed,
    scale,
    scaleStyle: !instant ? { transform: [{ scale }] } : undefined,
    onPressIn: () => {
      setPressed(true);
      if (!disabled) animateTo(scaleTo);
    },
    onPressOut: () => {
      setPressed(false);
      animateTo(1);
    },
  };
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface ScalePressableProps extends Omit<PressableProps, 'style'> {
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function ScalePressable({
  scaleTo = 0.965,
  disabled,
  onPressIn,
  onPressOut,
  style,
  children,
  ...rest
}: ScalePressableProps) {
  const press = usePressScale(Boolean(disabled), scaleTo);

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={e => {
        press.onPressIn();
        onPressIn?.(e);
      }}
      onPressOut={e => {
        press.onPressOut();
        onPressOut?.(e);
      }}
      style={[style, press.scaleStyle]}
    >
      {children}
    </AnimatedPressable>
  );
}

export interface RouteTransitionViewProps {
  routeKey: string;
  direction?: 'tab' | 'push' | 'pop';
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Animates screen entrance on initial mount AND whenever `routeKey` changes,
 * while remaining completely inert during in-screen state updates so buttons
 * inside a screen never flash or reset scroll.
 */
export function RouteTransitionView({
  routeKey,
  direction = 'tab',
  style,
  children,
}: RouteTransitionViewProps) {
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const opacity = useRef(new Animated.Value(instant ? 1 : 0)).current;
  const translateX = useRef(
    new Animated.Value(
      instant ? 0 : direction === 'push' ? 24 : direction === 'pop' ? -20 : 0,
    ),
  ).current;
  const translateY = useRef(
    new Animated.Value(instant ? 0 : direction === 'tab' ? 10 : 0),
  ).current;
  const lastAnimatedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (lastAnimatedKeyRef.current === routeKey) return;
    lastAnimatedKeyRef.current = routeKey;

    if (instant) {
      opacity.setValue(1);
      translateX.setValue(0);
      translateY.setValue(0);
      return;
    }

    opacity.stopAnimation();
    translateX.stopAnimation();
    translateY.stopAnimation();

    opacity.setValue(0);
    translateX.setValue(direction === 'push' ? 24 : direction === 'pop' ? -20 : 0);
    translateY.setValue(direction === 'tab' ? 10 : 0);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }),
      Animated.spring(translateX, {
        toValue: 0,
        speed: 22,
        bounciness: 3,
        useNativeDriver: NATIVE_DRIVER,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        speed: 22,
        bounciness: 3,
        useNativeDriver: NATIVE_DRIVER,
      }),
    ]).start();
  }, [routeKey, direction, instant, opacity, translateX, translateY]);

  return (
    <Animated.View
      style={[
        styles.fill,
        style,
        !instant && { opacity, transform: [{ translateX }, { translateY }] },
      ]}
    >
      {children}
    </Animated.View>
  );
}

export interface StaggeredItemProps {
  index?: number;
  delayMs?: number;
  distance?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Runs a soft fade + upward lift strictly ONCE when the item mounts.
 * In-screen re-renders never replay the entrance animation.
 */
export function StaggeredItem({
  index = 0,
  delayMs,
  distance = 10,
  style,
  children,
}: StaggeredItemProps) {
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const opacity = useRef(new Animated.Value(instant ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(instant ? 0 : distance)).current;
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;
    if (instant) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }
    const computedDelay = delayMs ?? Math.min(Math.max(index, 0), 6) * 42;
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 260,
        delay: computedDelay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 280,
        delay: computedDelay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }),
    ]).start();
  }, [delayMs, index, instant, opacity, translateY]);

  return (
    <Animated.View
      style={[style, !instant && { opacity, transform: [{ translateY }] }]}
    >
      {children}
    </Animated.View>
  );
}

export interface ContentSwapViewProps {
  swapKey: string | number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Smoothly cross-fades and lifts local content when an in-screen tab/filter
 * (`swapKey`) changes, without flashing the screen header or losing scroll.
 */
export function ContentSwapView({
  swapKey,
  style,
  children,
}: ContentSwapViewProps) {
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const opacity = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const prevKeyRef = useRef<string | number>(swapKey);

  useEffect(() => {
    if (prevKeyRef.current === swapKey) return;
    prevKeyRef.current = swapKey;
    if (instant) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }
    opacity.stopAnimation();
    translateY.stopAnimation();
    opacity.setValue(0.25);
    translateY.setValue(6);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }),
    ]).start();
  }, [instant, opacity, swapKey, translateY]);

  return (
    <Animated.View
      style={[style, !instant && { opacity, transform: [{ translateY }] }]}
    >
      {children}
    </Animated.View>
  );
}

export interface ExpandableSectionProps {
  expanded: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Smoothly reveals and collapses inline drawers, forms, and attachments.
 * Unmounts synchronously in Jest (`instant === true`) so queries stay deterministic.
 */
export function ExpandableSection({
  expanded,
  style,
  children,
}: ExpandableSectionProps) {
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const [mounted, setMounted] = useState(expanded);
  const opacity = useRef(new Animated.Value(expanded ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(expanded ? 0 : -6)).current;

  useEffect(() => {
    if (instant) {
      setMounted(expanded);
      opacity.setValue(expanded ? 1 : 0);
      translateY.setValue(expanded ? 0 : -6);
      return;
    }

    opacity.stopAnimation();
    translateY.stopAnimation();

    if (expanded) {
      setMounted(true);
      opacity.setValue(0);
      translateY.setValue(-6);
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 210,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: NATIVE_DRIVER,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          speed: 24,
          bounciness: 4,
          useNativeDriver: NATIVE_DRIVER,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 150,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: NATIVE_DRIVER,
        }),
        Animated.timing(translateY, {
          toValue: -6,
          duration: 150,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: NATIVE_DRIVER,
        }),
      ]).start(({ finished }) => {
        if (finished) setMounted(false);
      });
    }
  }, [expanded, instant, opacity, translateY]);

  if (instant ? !expanded : !mounted && !expanded) {
    return null;
  }

  return (
    <Animated.View
      style={[style, !instant && { opacity, transform: [{ translateY }] }]}
    >
      {children}
    </Animated.View>
  );
}

export interface AnimatedProgressBarProps {
  percent: number;
  trackStyle?: StyleProp<ViewStyle>;
  fillStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

export function AnimatedProgressBar({
  percent,
  trackStyle,
  fillStyle,
  testID,
}: AnimatedProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const anim = useRef(new Animated.Value(instant ? clamped : 0)).current;

  useEffect(() => {
    if (instant) {
      anim.setValue(clamped);
      return;
    }
    anim.stopAnimation();
    Animated.timing(anim, {
      toValue: clamped,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [anim, clamped, instant]);

  const widthInterp = anim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View testID={testID} style={[styles.track, trackStyle]}>
      <Animated.View
        style={[
          styles.fillBar,
          fillStyle,
          { width: instant ? `${clamped}%` : widthInterp },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  track: {
    height: 8,
    borderRadius: 999,
    backgroundColor: '#eaf4ed',
    overflow: 'hidden',
  },
  fillBar: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#154d2e',
  },
});
