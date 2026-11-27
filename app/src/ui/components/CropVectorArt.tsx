import React from 'react';
import { Platform, View } from 'react-native';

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

function renderWebSvg(crop: NormalizedCrop, box: number, color: string) {
  const Svg = 'svg' as unknown as React.ComponentType<Record<string, unknown>>;
  const Path = 'path' as unknown as React.ComponentType<Record<string, unknown>>;
  const svgProps = {
    viewBox: '0 0 64 64',
    width: box,
    height: box,
    fill: 'none',
    stroke: color,
    strokeWidth: 3.6,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  switch (crop) {
    case 'mango':
      return (
        <Svg {...svgProps}>
          <Path d="M31 14V7" />
          <Path d="M31 13c1-6 8-8 12-6 0 5-6 8-12 7z" />
          <Path d="M31 14c13 0 20 10 19 23-1 12-10 20-21 20-8 0-12-4-14-7 2 1 5 0 4-4-4-7-6-15-4-22 2-7 9-10 16-10z" />
          <Path d="M28 19c-6 1-9 6-10 11" />
        </Svg>
      );
    case 'banana':
      return (
        <Svg {...svgProps}>
          <Path d="M41 8l5-1-1 5c7 5 8 16 0 27-8 11-21 17-32 16-3 0-4-3-1-6 10-5 21-15 27-28 2-4 3-8 2-11z" />
          <Path d="M43 18c-4 14-14 27-28 34" />
        </Svg>
      );
    case 'papaya':
      return (
        <Svg {...svgProps}>
          <Path d="M38 8c3 0 6 2 7 7 1 6 5 13 4 22-1 10-10 18-21 19-6 1-11-2-13-9-2-8 1-18 8-26 6-7 11-13 15-13z" />
          <Path d="M35 20c4 6 4 16-2 23-4 5-9 7-11 5-2-3-1-12 4-20 3-4 6-7 9-8z" />
          <Path d="M41 10c1 8 4 16 3 27-1 7-5 13-12 17" />
        </Svg>
      );
    default:
      return (
        <Svg {...svgProps}>
          <Path d="M48 16C30 16 18 28 18 46c18 0 30-12 30-30z" />
          <Path d="M18 46c8-8 16-16 24-24" />
        </Svg>
      );
  }
}

/**
 * Monochrome rounded line-art crop illustrations (exact SVG on Web;
 * React Native View primitives on native/Jest, zero emojis).
 */
export function CropVectorArt({ crop, size, color = '#154d2e', testID }: CropVectorArtProps) {
  const box = Math.max(16, Math.round(size * 0.62));
  const stroke = Math.max(1.5, Number((size * 0.055).toFixed(2)));

  if (Platform.OS === 'web') {
    return (
      <View testID={testID} style={{ width: box, height: box, alignItems: 'center', justifyContent: 'center' }}>
        {renderWebSvg(crop, box, color)}
      </View>
    );
  }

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
                top: box * 0.3,
                left: box * 0.09,
                width: box * 0.82,
                height: box * 0.38,
                borderWidth: stroke,
                borderColor: color,
                borderTopLeftRadius: box * 0.14,
                borderTopRightRadius: box * 0.14,
                borderBottomLeftRadius: box * 0.42,
                borderBottomRightRadius: box * 0.42,
                transform: [{ rotate: '-30deg' }],
              }}
            />
            {/* Inner ridge line */}
            <View
              style={{
                position: 'absolute',
                top: box * 0.39,
                left: box * 0.21,
                width: box * 0.54,
                height: box * 0.18,
                borderBottomWidth: Math.max(1.25, Number((stroke * 0.78).toFixed(2))),
                borderColor: color,
                borderBottomLeftRadius: box * 0.26,
                borderBottomRightRadius: box * 0.26,
                transform: [{ rotate: '-30deg' }],
              }}
            />
            {/* Stem tip */}
            <View
              style={{
                position: 'absolute',
                top: box * 0.14,
                right: box * 0.11,
                width: box * 0.14,
                height: stroke,
                borderRadius: stroke / 2,
                backgroundColor: color,
                transform: [{ rotate: '25deg' }],
              }}
            />
            {/* Blossom tip */}
            <View
              style={{
                position: 'absolute',
                bottom: box * 0.17,
                left: box * 0.08,
                width: stroke * 1.1,
                height: stroke * 1.1,
                borderRadius: stroke,
                backgroundColor: color,
              }}
            />
          </>
        );
      case 'papaya': {
        const cavityBorder = Math.max(1.2, Number((stroke * 0.75).toFixed(2)));
        const seedSize = Math.max(1.5, Number((box * 0.075).toFixed(2)));
        const seedGap = Math.max(1, Number((box * 0.03).toFixed(2)));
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
                  width: box * 0.32,
                  height: box * 0.5,
                  borderWidth: cavityBorder,
                  borderColor: color,
                  borderRadius: box * 0.18,
                  overflow: 'hidden',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: seedGap,
                }}
              >
                <View style={{ width: seedSize, height: seedSize, borderRadius: seedSize / 2, backgroundColor: color }} />
                <View style={{ width: seedSize, height: seedSize, borderRadius: seedSize / 2, backgroundColor: color }} />
                <View style={{ width: seedSize, height: seedSize, borderRadius: seedSize / 2, backgroundColor: color }} />
              </View>
            </View>
          </>
        );
      }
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
