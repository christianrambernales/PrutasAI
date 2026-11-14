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
  Badge,
  Button,
  Card,
  Col,
  COLORS,
  CropIllustration,
  Header,
  Icon,
  RADIUS,
  Row,
  SPACING,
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
 * Banana, Mango, or Papaya. Offers Retake and manual crop choice only (no varieties).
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
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <Header
        title={t.titleCapture}
        onBack={onBack ?? onRetake}
        backLabel={t.a11yBack}
      />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + SPACING.lg }]}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.noticeCard}>
          <Col gap={SPACING.md}>
            <Row gap={SPACING.sm} align="flex-start">
              <View style={styles.iconWrap}>
                <Icon name="warning" size={22} color={COLORS.warningText} />
              </View>
              <Col gap={SPACING.xs} style={styles.flexText}>
                <AppText variant="heading" accessibilityRole="header" allowFontScaling>
                  {t.unsupportedFruitTitle}
                </AppText>
                <AppText variant="body" color={COLORS.textSecondary} allowFontScaling>
                  {t.unsupportedFruitBody}
                </AppText>
              </Col>
            </Row>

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
              <Button
                label={t.retakePhoto}
                variant="accent"
                icon="camera"
                onPress={onRetake}
                fullWidth
                testID="unsupported-retake-button"
              />
              {onDiscard ? (
                <Button
                  label={t.discardScan}
                  variant="outline"
                  onPress={onDiscard}
                  fullWidth
                  testID="unsupported-discard-button"
                />
              ) : null}
            </Col>
          </Col>
        </Card>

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
                    <CropIllustration crop={crop} size={44} decorative />
                    <Col gap={2} style={styles.flexText}>
                      <AppText variant="bodySemi" allowFontScaling>
                        {label}
                      </AppText>
                      <AppText variant="secondary" color={COLORS.textSecondary} allowFontScaling>
                        {getCropScientificName(crop)}
                      </AppText>
                    </Col>
                    <Badge label={t.selectFruitLabel} variant="primary" />
                  </Row>
                </Pressable>
              );
            })}
          </Col>
        </Col>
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
    gap: SPACING.md,
  },
  noticeCard: {
    borderColor: COLORS.warningText,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.warningSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flexText: {
    flex: 1,
    minWidth: 0,
  },
  previewImage: {
    width: '100%',
    height: 160,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.darkBg,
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
