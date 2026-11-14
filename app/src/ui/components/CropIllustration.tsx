import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { SupportedCrop } from '../../core/config/cropMatrix';
import { COLORS } from '../tokens';

export interface CropIllustrationProps {
  crop: SupportedCrop | string;
  size?: number;
  accessibilityLabel?: string;
  decorative?: boolean;
  style?: ViewStyle;
}

/**
 * Crisp geometric React Native vector/primitive illustrations for Banana, Mango,
 * and Papaya (no emojis, zero external SVG dependencies).
 */
export function CropIllustration({
  crop,
  size = 40,
  accessibilityLabel,
  decorative = true,
  style,
}: CropIllustrationProps) {
  const normalized = typeof crop === 'string' ? crop.trim().toLowerCase() : 'unknown';
  const key =
    normalized === 'banana' || normalized === 'mango' || normalized === 'papaya'
      ? normalized
      : 'unknown';

  const bgByCrop: Record<string, string> = {
    banana: '#FEF9C3',
    mango: '#FFEDD5',
    papaya: '#DCFCE7',
    unknown: COLORS.surfaceAlt,
  };

  const borderByCrop: Record<string, string> = {
    banana: '#854D0E',
    mango: '#9A3412',
    papaya: '#14532D',
    unknown: COLORS.primary,
  };

  const renderShape = () => {
    switch (key) {
      case 'banana':
        return (
          <View style={{ width: size * 0.64, height: size * 0.64, alignItems: 'center', justifyContent: 'center' }}>
            {/* Curved banana crescent */}
            <View
              style={{
                width: size * 0.52,
                height: size * 0.3,
                borderRadius: size * 0.25,
                borderBottomWidth: size * 0.16,
                borderBottomColor: '#CA8A04',
                borderLeftWidth: size * 0.04,
                borderLeftColor: 'transparent',
                borderRightWidth: size * 0.04,
                borderRightColor: 'transparent',
                transform: [{ rotate: '-28deg' }],
              }}
            />
            {/* Highlight arc */}
            <View
              style={{
                position: 'absolute',
                width: size * 0.44,
                height: size * 0.22,
                borderRadius: size * 0.2,
                borderBottomWidth: size * 0.07,
                borderBottomColor: '#FACC15',
                transform: [{ rotate: '-28deg' }, { translateY: -size * 0.02 }],
              }}
            />
            {/* Stem tip */}
            <View
              style={{
                position: 'absolute',
                right: size * 0.06,
                top: size * 0.1,
                width: size * 0.09,
                height: size * 0.09,
                borderRadius: size * 0.03,
                backgroundColor: '#713F12',
                transform: [{ rotate: '18deg' }],
              }}
            />
          </View>
        );
      case 'mango':
        return (
          <View style={{ width: size * 0.64, height: size * 0.64, alignItems: 'center', justifyContent: 'center' }}>
            {/* Plump mango body */}
            <View
              style={{
                width: size * 0.42,
                height: size * 0.5,
                borderTopLeftRadius: size * 0.24,
                borderTopRightRadius: size * 0.2,
                borderBottomLeftRadius: size * 0.22,
                borderBottomRightRadius: size * 0.12,
                backgroundColor: '#EA580C',
                transform: [{ rotate: '16deg' }],
              }}
            />
            {/* Golden cheek highlight */}
            <View
              style={{
                position: 'absolute',
                bottom: size * 0.12,
                right: size * 0.14,
                width: size * 0.22,
                height: size * 0.26,
                borderRadius: size * 0.12,
                backgroundColor: '#F59E0B',
              }}
            />
            {/* Leaf */}
            <View
              style={{
                position: 'absolute',
                top: size * 0.02,
                left: size * 0.24,
                width: size * 0.2,
                height: size * 0.11,
                borderTopLeftRadius: size * 0.1,
                borderBottomRightRadius: size * 0.1,
                backgroundColor: COLORS.primary,
                transform: [{ rotate: '-24deg' }],
              }}
            />
          </View>
        );
      case 'papaya':
        return (
          <View style={{ width: size * 0.64, height: size * 0.64, alignItems: 'center', justifyContent: 'center' }}>
            {/* Outer green-gold rind */}
            <View
              style={{
                width: size * 0.42,
                height: size * 0.54,
                borderRadius: size * 0.22,
                backgroundColor: '#16A34A',
                alignItems: 'center',
                justifyContent: 'center',
                transform: [{ rotate: '-10deg' }],
              }}
            >
              {/* Inner coral flesh */}
              <View
                style={{
                  width: size * 0.3,
                  height: size * 0.4,
                  borderRadius: size * 0.16,
                  backgroundColor: '#FB923C',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: Math.max(2, size * 0.04),
                }}
              >
                <View style={{ width: size * 0.07, height: size * 0.07, borderRadius: size * 0.04, backgroundColor: '#1F2937' }} />
                <View style={{ width: size * 0.07, height: size * 0.07, borderRadius: size * 0.04, backgroundColor: '#1F2937' }} />
              </View>
            </View>
          </View>
        );
      default:
        return (
          <View style={{ width: size * 0.58, height: size * 0.58, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: size * 0.36,
                height: size * 0.36,
                borderTopLeftRadius: size * 0.2,
                borderBottomRightRadius: size * 0.2,
                borderWidth: Math.max(2, size * 0.07),
                borderColor: COLORS.primary,
              }}
            />
            <View
              style={{
                position: 'absolute',
                bottom: size * 0.08,
                left: size * 0.12,
                width: size * 0.26,
                height: Math.max(2, size * 0.07),
                borderRadius: 2,
                backgroundColor: COLORS.primary,
                transform: [{ rotate: '-40deg' }],
              }}
            />
          </View>
        );
    }
  };

  return (
    <View
      testID={`crop-illustration-${key}`}
      accessible={!decorative && Boolean(accessibilityLabel)}
      accessibilityRole={!decorative && accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={!decorative ? accessibilityLabel : undefined}
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bgByCrop[key],
          borderColor: borderByCrop[key],
        },
        style,
      ]}
    >
      {renderShape()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
});
