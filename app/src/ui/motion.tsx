import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';

export function isMotionInstant(reducedMotion: boolean): boolean {
  return process.env.NODE_ENV === 'test' || reducedMotion;
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === 'test') return;
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(val => {
        if (active) setReduced(Boolean(val));
      })
      .catch(() => {});

    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', val => {
      if (active) setReduced(Boolean(val));
    });
    return () => {
      active = false;
      sub?.remove?.();
    };
  }, []);

  return reduced;
}

export interface ScalePressableProps extends Omit<PressableProps, 'style'> {
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function ScalePressable({
  scaleTo = 0.97,
  disabled,
  onPressIn,
  onPressOut,
  style,
  children,
  ...rest
}: ScalePressableProps) {
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = (target: number) => {
    if (instant) {
      scale.setValue(1);
      return;
    }
    Animated.spring(scale, {
      toValue: target,
      speed: 28,
      bounciness: 4,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      onPressIn={e => {
        if (!disabled) animateTo(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={e => {
        animateTo(1);
        onPressOut?.(e);
      }}
    >
      <Animated.View style={[style, !instant && { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

export interface RouteTransitionViewProps {
  routeKey: string;
  direction?: 'tab' | 'push' | 'pop';
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function RouteTransitionView({
  routeKey,
  direction = 'tab',
  style,
  children,
}: RouteTransitionViewProps) {
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const opacity = useRef(new Animated.Value(1)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const prevKeyRef = useRef<string>(routeKey);

  useEffect(() => {
    if (prevKeyRef.current === routeKey) return;
    prevKeyRef.current = routeKey;
    if (instant) {
      opacity.setValue(1);
      translateX.setValue(0);
      translateY.setValue(0);
      return;
    }

    opacity.setValue(0);
    translateX.setValue(direction === 'push' ? 18 : direction === 'pop' ? -14 : 0);
    translateY.setValue(direction === 'tab' ? 5 : 0);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateX, {
        toValue: 0,
        duration: 230,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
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
  const anim = useRef(new Animated.Value(clamped)).current;

  useEffect(() => {
    if (instant) {
      anim.setValue(clamped);
      return;
    }
    Animated.timing(anim, {
      toValue: clamped,
      duration: 320,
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
