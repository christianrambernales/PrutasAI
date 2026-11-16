import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { SupportedCrop } from '../../core/config/cropMatrix';
import { COLORS } from '../tokens';
import { CropVectorArt, normalizeCropKey } from './CropVectorArt';

export interface CropIllustrationProps {
  crop: SupportedCrop | string;
  size?: number;
  accessibilityLabel?: string;
  decorative?: boolean;
  style?: ViewStyle;
}

/**
 * Monochrome rounded line-art crop illustrations for Banana, Mango,
 * and Papaya (zero emojis, zero external SVG dependencies).
 */
export function CropIllustration({
  crop,
  size = 40,
  accessibilityLabel,
  decorative = true,
  style,
}: CropIllustrationProps) {
  const key = normalizeCropKey(typeof crop === 'string' ? crop : 'unknown');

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
          backgroundColor: COLORS.primarySurface,
          borderColor: COLORS.primary,
        },
        style,
      ]}
    >
      <CropVectorArt crop={key} size={size} color={COLORS.primary} />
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
