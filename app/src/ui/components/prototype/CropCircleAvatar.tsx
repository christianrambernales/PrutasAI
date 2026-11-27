import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { CropVectorArt, normalizeCropKey } from '../CropVectorArt';

export type CropType = 'mango' | 'banana' | 'papaya' | 'unknown' | string;

export interface CropCircleAvatarProps {
  crop?: CropType;
  /** Retained for caller compatibility; zero emojis are ever rendered. */
  emoji?: string;
  size?: number;
  backgroundColor?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityLabel?: string;
}

export function CropCircleAvatar({
  crop,
  emoji: _emoji,
  size = 40,
  backgroundColor = '#eaf4ed',
  style,
  testID,
  accessibilityLabel,
}: CropCircleAvatarProps) {
  const normalizedCrop = normalizeCropKey(crop);

  return (
    <View
      testID={testID}
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size / 2),
          backgroundColor,
        },
        style,
      ]}
    >
      <CropVectorArt crop={normalizedCrop} size={size} testID={`crop-vector-${normalizedCrop}`} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
