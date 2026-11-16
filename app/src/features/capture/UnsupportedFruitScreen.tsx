import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getCropScientificName,
  SUPPORTED_CROPS,
  type SupportedCrop,
} from '../../core/config/cropMatrix';
import {
  AppText,
  BtnForestFull,
  BtnOutline,
  Col,
  COLORS,
  CropCircleAvatar,
  FONTS,
  FrostedCard,
  GreenTopCell,
  RADIUS,
  Row,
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
          leftAction={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.a11yBack}
              onPress={onBack ?? onRetake}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={({ pressed }) => [styles.topCellBackBtn, pressed && { opacity: 0.75 }]}
            >
              <Text style={styles.topCellBackText}>{t.a11yBack}</Text>
            </Pressable>
          }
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
              <BtnForestFull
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
            <Col gap={SPACING.sm}>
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
                    <Row gap={SPACING.md} align="center" style={styles.cropOptionRow}>
                      <CropCircleAvatar crop={crop} size={42} />
                      <Col gap={2} style={styles.flexText}>
                        <AppText variant="bodySemi" allowFontScaling>
                          {label}
                        </AppText>
                        <AppText variant="secondary" color={COLORS.textSecondary} style={styles.italic} allowFontScaling>
                          {getCropScientificName(crop)}
                        </AppText>
                      </Col>
                      <StatusBadge variant="healthy" label={t.selectFruitLabel} />
                    </Row>
                  </Pressable>
                );
              })}
            </Col>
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
  topCellBackBtn: {
    minWidth: 48,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCellBackText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: FONTS.bold,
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
  cropOption: {
    minHeight: 56,
    minWidth: 48,
    backgroundColor: COLORS.cardSurface,
    borderWidth: 1,
    borderColor: COLORS.leafBorder,
    borderRadius: RADIUS.card,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    justifyContent: 'center',
  },
  cropOptionPressed: {
    backgroundColor: COLORS.primarySurface,
    borderColor: COLORS.primary,
  },
  cropOptionRow: {
    width: '100%',
  },
});
