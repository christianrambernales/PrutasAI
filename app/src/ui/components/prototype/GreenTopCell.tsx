import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { isMotionInstant, NATIVE_DRIVER, useReducedMotion } from '../../motion';
import { FONTS } from '../../tokens';
import { StatusBadge, StatusBadgeVariant } from './StatusBadge';

export interface GreenTopCellBadge {
  label: string;
  variant?: StatusBadgeVariant;
  testID?: string;
}

export interface GreenTopCellProps {
  title: string;
  subtitle?: string;
  badge?: GreenTopCellBadge;
  leftAction?: React.ReactNode;
  rightAction?: React.ReactNode;
  headerIcon?: React.ReactNode;
  centered?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function GreenTopCell({
  title,
  subtitle,
  badge,
  leftAction,
  rightAction,
  headerIcon,
  centered = false,
  style,
  testID,
}: GreenTopCellProps) {
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const opacity = useRef(new Animated.Value(instant ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(instant ? 0 : -6)).current;
  const mountedRef = useRef(false);

  useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;
    if (instant) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 230,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }),
    ]).start();
  }, [instant, opacity, translateY]);

  return (
    <Animated.View
      testID={testID}
      style={[
        styles.outerContainer,
        style,
        !instant && { opacity, transform: [{ translateY }] },
      ]}
    >
      <LinearGradient
        colors={['#154d2e', '#0b2b19']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.gradient,
          centered && styles.centeredGradient,
        ]}
      >
        {leftAction && rightAction && !centered ? (
          <View style={styles.dualHeaderWrap}>
            <View style={styles.dualTopRow}>
              <View style={styles.dualLeftGroup}>
                <View style={styles.leftAction}>{leftAction}</View>
                <Text accessibilityRole="header" style={[styles.title, styles.dualTitle]} numberOfLines={1}>
                  {title}
                </Text>
              </View>
              <View style={styles.rightAction}>{rightAction}</View>
            </View>
            {badge ? (
              <View style={styles.dualBadgeRow}>
                <StatusBadge
                  testID={badge.testID}
                  variant={badge.variant ?? 'offline'}
                  label={badge.label}
                />
              </View>
            ) : null}
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
        ) : (
          <View style={[styles.row, centered && styles.centeredRow]}>
            {leftAction ? <View style={styles.leftAction}>{leftAction}</View> : null}

            <View
              style={[
                styles.contentCol,
                centered && styles.centeredCol,
                Boolean(leftAction || rightAction) && styles.flexContent,
              ]}
            >
              {headerIcon ? <View style={styles.headerIcon}>{headerIcon}</View> : null}
              {badge ? (
                <View style={[styles.badgeWrapper, centered && styles.centeredBadge]}>
                  <StatusBadge
                    testID={badge.testID}
                    variant={badge.variant ?? 'offline'}
                    label={badge.label}
                    style={centered ? { alignSelf: 'center' } : undefined}
                  />
                </View>
              ) : null}
              <Text
                accessibilityRole="header"
                style={[
                  styles.title,
                  centered && styles.centeredText,
                ]}
              >
                {title}
              </Text>
              {subtitle ? (
                <Text
                  style={[
                    styles.subtitle,
                    centered && styles.centeredText,
                  ]}
                >
                  {subtitle}
                </Text>
              ) : null}
            </View>

            {rightAction ? <View style={styles.rightAction}>{rightAction}</View> : null}
          </View>
        )}
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    shadowColor: '#0f2d19',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 5,
    flexShrink: 0,
    width: '100%',
  },
  gradient: {
    borderRadius: 20,
    overflow: 'hidden',
    paddingVertical: 16,
    paddingHorizontal: 18,
    width: '100%',
  },
  centeredGradient: {
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  dualHeaderWrap: {
    width: '100%',
    gap: 6,
  },
  dualTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  dualLeftGroup: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dualTitle: {
    flexShrink: 1,
  },
  dualBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  centeredRow: {
    justifyContent: 'center',
    width: '100%',
  },
  leftAction: {
    marginRight: 10,
  },
  rightAction: {
    marginLeft: 10,
    flexShrink: 0,
  },
  contentCol: {
    flexDirection: 'column',
    flex: 1,
    minWidth: 0,
  },
  flexContent: {
    flex: 1,
    minWidth: 0,
  },
  centeredCol: {
    alignItems: 'center',
    alignSelf: 'stretch',
    width: '100%',
  },
  headerIcon: {
    marginBottom: 6,
  },
  badgeWrapper: {
    marginBottom: 6,
  },
  centeredBadge: {
    alignItems: 'center',
  },
  title: {
    color: '#ffffff',
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    letterSpacing: -0.4,
    maxWidth: '100%',
  },
  subtitle: {
    color: '#d1fae5',
    fontSize: 12.5,
    lineHeight: 17.5,
    fontWeight: '500',
    fontFamily: FONTS.medium,
    marginTop: 3,
    maxWidth: '100%',
    textAlign: 'justify',
  },
  centeredText: {
    textAlign: 'center',
  },
});
