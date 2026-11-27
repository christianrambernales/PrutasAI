import React, { useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { isMotionInstant, useReducedMotion } from '../../motion';
import { FONTS } from '../../tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function usePressScale(disabled?: boolean, scaleTo = 0.97) {
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const scale = useRef(new Animated.Value(1)).current;
  const [pressed, setPressed] = useState(false);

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

  return {
    pressed,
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

export interface PrototypeButtonProps {
  label: string;
  icon?: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  testID?: string;
  accessibilityLabel?: string;
}

export interface BtnSubtleProps extends PrototypeButtonProps {
  textColor?: string;
  onDark?: boolean;
}

export function BtnOrangeFull({
  label,
  icon,
  onPress,
  disabled,
  style,
  textStyle,
  testID,
  accessibilityLabel,
}: PrototypeButtonProps) {
  const flattened = StyleSheet.flatten(style);
  const minHeight = flattened?.minHeight ?? 48;
  const press = usePressScale(disabled);

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
      testID={testID}
      style={[
        styles.orangeContainer,
        { minHeight },
        style,
        disabled && styles.disabled,
        press.pressed && !disabled && styles.pressed,
        press.scaleStyle,
      ]}
    >
      <LinearGradient
        colors={['#c2410c', '#ea580c']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.gradientFill, { minHeight }]}
      >
        {icon ? <View style={styles.iconContainer}>{icon}</View> : null}
        <Text style={[styles.orangeText, textStyle]}>{label}</Text>
      </LinearGradient>
    </AnimatedPressable>
  );
}

export function BtnForestFull({
  label,
  icon,
  onPress,
  disabled,
  style,
  textStyle,
  testID,
  accessibilityLabel,
}: PrototypeButtonProps) {
  const press = usePressScale(disabled);

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
      testID={testID}
      style={[
        styles.forestButton,
        style,
        disabled && styles.disabled,
        press.pressed && !disabled && styles.pressed,
        press.scaleStyle,
      ]}
    >
      {icon ? <View style={styles.iconContainer}>{icon}</View> : null}
      <Text style={[styles.forestText, textStyle]}>{label}</Text>
    </AnimatedPressable>
  );
}

export function BtnOutline({
  label,
  icon,
  onPress,
  disabled,
  style,
  textStyle,
  testID,
  accessibilityLabel,
}: PrototypeButtonProps) {
  const press = usePressScale(disabled);

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
      testID={testID}
      style={[
        styles.outlineButton,
        style,
        disabled && styles.disabled,
        press.pressed && !disabled && styles.pressed,
        press.scaleStyle,
      ]}
    >
      {icon ? <View style={styles.iconContainer}>{icon}</View> : null}
      <Text style={[styles.outlineText, textStyle]}>{label}</Text>
    </AnimatedPressable>
  );
}

export function BtnSubtle({
  label,
  icon,
  onPress,
  disabled,
  style,
  textStyle,
  textColor,
  onDark = false,
  testID,
  accessibilityLabel,
}: BtnSubtleProps) {
  const press = usePressScale(disabled);

  if (onDark) {
    return (
      <AnimatedPressable
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityState={{ disabled: !!disabled }}
        accessibilityLabel={accessibilityLabel ?? label}
        testID={testID}
        style={[
          styles.onDarkHitTarget,
          style,
          disabled && styles.disabled,
          press.pressed && !disabled && { opacity: 0.78 },
          press.scaleStyle,
        ]}
      >
        <View style={styles.onDarkPill}>
          {icon ? <View style={styles.iconContainer}>{icon}</View> : null}
          {label ? (
            <Text style={[styles.subtleText, styles.onDarkText, textColor ? { color: textColor } : null, textStyle]}>
              {label}
            </Text>
          ) : null}
        </View>
      </AnimatedPressable>
    );
  }

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      disabled={disabled}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
      testID={testID}
      style={[
        styles.subtleButton,
        style,
        disabled && styles.disabled,
        press.pressed && !disabled && styles.pressedSubtle,
        press.scaleStyle,
      ]}
    >
      {icon ? <View style={styles.iconContainer}>{icon}</View> : null}
      <Text
        style={[
          styles.subtleText,
          textColor ? { color: textColor } : null,
          textStyle,
        ]}
      >
        {label}
      </Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  orangeContainer: {
    width: '100%',
    borderRadius: 14,
    shadowColor: '#c2410c',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 4,
  },
  gradientFill: {
    width: '100%',
    borderRadius: 14,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  orangeText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    textAlign: 'center',
  },
  forestButton: {
    width: '100%',
    minHeight: 48,
    backgroundColor: '#154d2e',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#154d2e',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 3,
  },
  forestText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    fontFamily: FONTS.bold,
    textAlign: 'center',
  },
  outlineButton: {
    width: '100%',
    minHeight: 48,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#154d2e',
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  outlineText: {
    color: '#154d2e',
    fontSize: 14,
    fontWeight: '700',
    fontFamily: FONTS.bold,
    textAlign: 'center',
  },
  subtleButton: {
    backgroundColor: 'transparent',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  onDarkHitTarget: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  onDarkPill: {
    minHeight: 30,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  onDarkText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },
  subtleText: {
    color: '#3f5246',
    fontSize: 13,
    fontWeight: '700',
    fontFamily: FONTS.bold,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.85,
  },
  pressedSubtle: {
    opacity: 0.7,
    backgroundColor: 'rgba(0, 0, 0, 0.04)',
  },
});
