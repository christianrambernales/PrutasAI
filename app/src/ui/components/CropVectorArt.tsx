import React from 'react';
import { View } from 'react-native';

export type NormalizedCrop = 'mango' | 'banana' | 'papaya' | 'unknown';

export function normalizeCropKey(crop?: string): NormalizedCrop {
  if (typeof crop !== 'string') return 'unknown';
  const normalized = crop.trim().toLowerCase();
  if (normalized === 'mango' || normalized === 'banana' || normalized === 'papaya') {
    return normalized;
  }
  return 'unknown';
}

export interface CropVectorArtProps {
  crop: NormalizedCrop;
  size: number;
  color?: string;
  testID?: string;
}

/**
 * Monochrome rounded line-art crop illustrations rendered strictly with
 * React Native View primitives (zero emojis, zero external SVG dependencies).
 */
export function CropVectorArt({ crop, size, color = '#154d2e', testID }: CropVectorArtProps) {
  const box = Math.max(16, Math.round(size * 0.62));
  const stroke = Math.max(1.5, Number((size * 0.055).toFixed(2)));

  const renderVector = () => {
    switch (crop) {
      case 'mango':
        return (
          <>
            {/* Stem */}
            <View
              style={{
                position: 'absolute',
                top: box * 0.04,
                left: box * 0.46,
                width: stroke,
                height: box * 0.14,
                borderRadius: stroke / 2,
                backgroundColor: color,
              }}
            />
            {/* Leaf */}
            <View
              style={{
                position: 'absolute',
                top: box * 0.07,
                left: box * 0.49,
                width: box * 0.24,
                height: box * 0.14,
                borderWidth: stroke,
                borderColor: color,
                borderTopLeftRadius: box * 0.12,
                borderBottomRightRadius: box * 0.12,
                transform: [{ rotate: '-18deg' }],
              }}
            />
            {/* Mango body outline */}
            <View
              style={{
                position: 'absolute',
                top: box * 0.18,
                left: box * 0.2,
                width: box * 0.6,
                height: box * 0.72,
                borderWidth: stroke,
                borderColor: color,
                borderTopLeftRadius: box * 0.32,
                borderTopRightRadius: box * 0.28,
                borderBottomLeftRadius: box * 0.34,
                borderBottomRightRadius: box * 0.18,
                transform: [{ rotate: '14deg' }],
              }}
            />
            {/* Inner contour line */}
            <View
              style={{
                position: 'absolute',
                top: box * 0.31,
                left: box * 0.32,
                width: box * 0.18,
                height: box * 0.24,
                borderLeftWidth: stroke,
                borderTopWidth: stroke,
                borderColor: color,
                borderTopLeftRadius: box * 0.16,
              }}
            />
          </>
        );
      case 'banana':
        return (
          <>
            {/* Banana crescent outline */}
            <View
              style={{
                position: 'absolute',
                top: box * 0.28,
                left: box * 0.08,
                width: box * 0.8,
                height: box * 0.44,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: box * 0.36,
                borderTopLeftRadius: box * 0.08,
                borderTopRightRadius: box * 0.08,
                transform: [{ rotate: '-28deg' }],
              }}
            />
            {/* Inner ridge line */}
            <View
              style={{
                position: 'absolute',
                top: box * 0.39,
                left: box * 0.2,
                width: box * 0.56,
                height: box * 0.2,
                borderBottomWidth: stroke,
                borderColor: color,
                borderBottomLeftRadius: box * 0.26,
                borderBottomRightRadius: box * 0.26,
                transform: [{ rotate: '-28deg' }],
              }}
            />
            {/* Stem tip */}
            <View
              style={{
                position: 'absolute',
                top: box * 0.12,
                right: box * 0.12,
                width: box * 0.14,
                height: stroke * 1.1,
                borderRadius: stroke / 2,
                backgroundColor: color,
                transform: [{ rotate: '28deg' }],
              }}
            />
          </>
        );
      case 'papaya':
        return (
          <>
            {/* Halved papaya outer outline */}
            <View
              style={{
                position: 'absolute',
                top: box * 0.1,
                left: box * 0.21,
                width: box * 0.58,
                height: box * 0.8,
                borderWidth: stroke,
                borderColor: color,
                borderTopLeftRadius: box * 0.24,
                borderTopRightRadius: box * 0.24,
                borderBottomLeftRadius: box * 0.3,
                borderBottomRightRadius: box * 0.3,
                alignItems: 'center',
                justifyContent: 'center',
                transform: [{ rotate: '-10deg' }],
              }}
            >
              {/* Inner seed cavity outline */}
              <View
                style={{
                  width: box * 0.3,
                  height: box * 0.48,
                  borderWidth: Math.max(1.25, stroke * 0.85),
                  borderColor: color,
                  borderRadius: box * 0.18,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: Math.max(2, box * 0.05),
                }}
              >
                <View style={{ width: stroke * 1.2, height: stroke * 1.2, borderRadius: stroke, backgroundColor: color }} />
                <View style={{ width: stroke * 1.2, height: stroke * 1.2, borderRadius: stroke, backgroundColor: color }} />
                <View style={{ width: stroke * 1.2, height: stroke * 1.2, borderRadius: stroke, backgroundColor: color }} />
              </View>
            </View>
          </>
        );
      default:
        return (
          <>
            {/* Monochrome leaf outline */}
            <View
              style={{
                position: 'absolute',
                top: box * 0.14,
                left: box * 0.2,
                width: box * 0.62,
                height: box * 0.62,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: box * 0.31,
                borderBottomLeftRadius: 0,
              }}
            />
            {/* Leaf midrib / stem */}
            <View
              style={{
                position: 'absolute',
                bottom: box * 0.12,
                left: box * 0.1,
                width: box * 0.48,
                height: stroke,
                borderRadius: stroke / 2,
                backgroundColor: color,
                transform: [{ rotate: '-42deg' }],
              }}
            />
          </>
        );
    }
  };

  return (
    <View testID={testID} style={{ width: box, height: box, alignItems: 'center', justifyContent: 'center' }}>
      {renderVector()}
    </View>
  );
}
