import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getCropScientificName,
  SUPPORTED_CROPS,
  type SupportedCrop,
} from '../../core/config/cropMatrix';
import {
  AppText,
  BtnOrangeFull,
  BtnOutline,
  Col,
  COLORS,
  FrostedCard,
  GreenTopCell,
  RADIUS,
  SPACING,
  StatusBadge,
  useT,
} from '../../ui';

export interface UnsupportedFruitScreenProps {
  photoUri?: string | null;
  onRetake: () => void;
  onSelectFruit: (fruit: SupportedCrop) => void;
  onDiscard?: () => void;
  onBack?: () => void;
}

/**
 * Recovery screen shown when fruit confidence is below 85% or the crop is not
 * Banana, Mango, or Papaya. Restores `GreenTopCell` / `FrostedCard` / `BtnForestFull` /
 * `BtnOutline` chrome while keeping Banana/Mango/Papaya-only selection (zero varieties,
 * zero emojis, justified body copy).
 */
export function UnsupportedFruitScreen({
  photoUri,
  onRetake,
  onSelectFruit,
  onDiscard,
  onBack,
}: UnsupportedFruitScreenProps) {
  const t = useT();
  const insets = useSafeAreaInsets();

  const cropLabel = (crop: SupportedCrop): string => {
    switch (crop) {
      case 'banana':
        return t.fruitBanana;
      case 'mango':
        return t.fruitMango;
      case 'papaya':
        return t.fruitPapaya;
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + SPACING.sm }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + SPACING.lg },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <GreenTopCell
          title={t.titleCapture}
          subtitle={t.cropEncyclopediaNoVarietiesNotice}
          badge={{ label: t.resultAnalysisUnavailable, variant: 'warning' }}
        />

        <FrostedCard accentBorder="amber" surfaceColor="#fffbeb">
          <Col gap={SPACING.md}>
            <Col gap={SPACING.xs}>
              <AppText variant="heading" accessibilityRole="header" color={COLORS.warningText} allowFontScaling>
                {t.unsupportedFruitTitle}
              </AppText>
              <AppText
                variant="body"
                color={COLORS.textSecondary}
                style={styles.justifiedText}
                allowFontScaling
              >
                {t.unsupportedFruitBody}
              </AppText>
            </Col>

            {photoUri ? (
              <Image
                source={{ uri: photoUri }}
                style={styles.previewImage}
                resizeMode="cover"
                accessible
                accessibilityLabel={t.resultActionReviewPhoto}
              />
            ) : null}

            <Col gap={SPACING.sm}>
              <BtnOrangeFull
                label={t.retakePhoto}
                onPress={onRetake}
                testID="unsupported-retake-button"
              />
              {onDiscard ? (
                <BtnOutline
                  label={t.discardScan}
                  onPress={onDiscard}
                  testID="unsupported-discard-button"
                  style={styles.discardBtn}
                  textStyle={styles.discardBtnText}
                />
              ) : null}
            </Col>
          </Col>
        </FrostedCard>

        <FrostedCard accentBorder="forest">
          <Col gap={SPACING.sm}>
            <AppText variant="heading" accessibilityRole="header" allowFontScaling>
              {t.unsupportedFruitChooseManually}
            </AppText>
            <View style={styles.cropGrid}>
              {SUPPORTED_CROPS.map((crop) => {
                const label = cropLabel(crop);
                return (
                  <Pressable
                    key={crop}
                    testID={`manual-crop-${crop}`}
                    accessibilityRole="button"
                    accessibilityLabel={label}
                    onPress={() => onSelectFruit(crop)}
                    style={({ pressed }) => [
                      styles.cropOption,
                      pressed && styles.cropOptionPressed,
                    ]}
                  >
                    <AppText variant="secondarySemi" center allowFontScaling>
                      {label}
                    </AppText>
                    <AppText variant="badge" color={COLORS.textSecondary} center style={styles.italic} numberOfLines={1} allowFontScaling>
                      {getCropScientificName(crop)}
                    </AppText>
                    <StatusBadge variant="healthy" label={t.selectFruitLabel} />
                  </Pressable>
                );
              })}
            </View>
          </Col>
        </FrostedCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.md,
    gap: 12,
  },
  flexText: {
    flex: 1,
    minWidth: 0,
  },
  justifiedText: {
    textAlign: 'justify',
  },
  italic: {
    fontStyle: 'italic',
  },
  previewImage: {
    width: '100%',
    height: 160,
    borderRadius: RADIUS.md,
    backgroundColor: '#16241a',
  },
  discardBtn: {
    borderColor: COLORS.error,
  },
  discardBtnText: {
    color: COLORS.error,
  },
  cropGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  cropOption: {
    flex: 1,
    minHeight: 82,
    minWidth: 48,
    backgroundColor: COLORS.cardSurface,
    borderWidth: 1,
    borderColor: COLORS.leafBorder,
    borderRadius: 14,
    paddingHorizontal: SPACING.xs + 2,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  cropOptionPressed: {
    backgroundColor: COLORS.primarySurface,
    borderColor: COLORS.primary,
  },
  cropOptionRow: {
    width: '100%',
  },
});
