import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isSupportedCrop, SupportedCrop } from '../../core/config/cropMatrix';
import {
  AppText,
  BtnForestFull,
  BtnOutline,
  BtnSubtle,
  Col,
  COLORS,
  FONTS,
  FrostedCard,
  FruitChip,
  GreenTopCell,
  Icon,
  RADIUS,
  Row,
  SPACING,
  StatusBadge,
  useT,
} from '../../ui';

export interface CaptureResultRecordSummary {
  title: string;
  detail: string;
  timeLabel: string;
}

export interface CaptureResultScreenProps {
  photoUri?: string | null;
  view?: 'summary' | 'photo';
  record?: CaptureResultRecordSummary;
  savedScanId?: string | null;
  selectedFruit?: SupportedCrop | string | null;
  onSelectFruit?: (crop: SupportedCrop) => void;
  onChangeCrop?: (crop: SupportedCrop) => void;
  onSave?: () => void;
  onDiscard?: () => void;
  onRetake?: () => void;
  onBrowseKnowledge?: () => void;
  onBrowseGuidance?: () => void;
  onStartMonitoring?: () => void;
  onOpenDemoResult?: () => void;
  onReviewPhoto?: () => void;
  onBackToSummary?: () => void;
  onBack?: () => void;
  isSample?: boolean;
}

function normalizeCrop(value: SupportedCrop | string | null | undefined): SupportedCrop | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().toLowerCase();
  return isSupportedCrop(trimmed) ? trimmed : null;
}

/**
 * Honest no-model capture result screen restored to `f29cb2a` visual design
 * (`GreenTopCell`, `FrostedCard`, `StatusBadge`, `BtnForestFull`, `BtnOutline`, `BtnSubtle`),
 * zero emojis, `textAlign: 'justify'` on descriptions/notices, and zero fabricated demo data.
 */
export function CaptureResultScreen({
  photoUri,
  view = 'summary',
  record,
  savedScanId,
  selectedFruit,
  onSelectFruit,
  onChangeCrop,
  onSave,
  onDiscard,
  onRetake,
  onBrowseKnowledge,
  onBrowseGuidance,
  onStartMonitoring,
  onReviewPhoto,
  onBackToSummary,
  onBack,
  isSample = false,
}: CaptureResultScreenProps) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [localFruit, setLocalFruit] = useState<SupportedCrop | null>(() =>
    normalizeCrop(selectedFruit),
  );

  useEffect(() => {
    if (selectedFruit !== undefined) {
      setLocalFruit(normalizeCrop(selectedFruit));
    }
  }, [selectedFruit]);

  const activeFruit = selectedFruit !== undefined ? normalizeCrop(selectedFruit) : localFruit;
  const hasPhoto = typeof photoUri === 'string' && photoUri.trim().length > 0;
  const showSampleBadge = Boolean(isSample && typeof __DEV__ !== 'undefined' && __DEV__);
  const browseHandler = onBrowseKnowledge ?? onBrowseGuidance;

  const handleSelectFruit = (crop: SupportedCrop) => {
    setLocalFruit(crop);
    onSelectFruit?.(crop);
    onChangeCrop?.(crop);
  };

  if (view === 'photo') {
    const backAction = onBackToSummary ?? onBack;
    return (
      <ScrollView
        testID="capture-result-photo-screen"
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingBottom: insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <GreenTopCell
          testID="capture-result-top-cell"
          title={t.resultActionReviewPhoto}
          badge={{ label: t.captureOnDeviceBadge, variant: 'offline' }}
          leftAction={
            backAction ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.a11yBack}
                onPress={backAction}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={({ pressed }) => [styles.topCellBackBtn, pressed && { opacity: 0.75 }]}
              >
                <Text style={styles.topCellBackText}>{t.a11yBack}</Text>
              </Pressable>
            ) : undefined
          }
        />

        <FrostedCard accentBorder="forest">
          <Col gap={SPACING.sm}>
            {hasPhoto ? (
              <>
                <Image
                  source={{ uri: photoUri as string }}
                  accessible
                  accessibilityLabel={t.resultActionReviewPhoto}
                  resizeMode="cover"
                  style={styles.fullPhoto}
                />
                <AppText
                  variant="secondary"
                  color={COLORS.textSecondary}
                  style={styles.justifiedText}
                >
                  {t.photoStaysHere}
                </AppText>
              </>
            ) : (
              <Row gap={SPACING.sm} align="center">
                <Icon name="camera" size={22} color={COLORS.textSecondary} />
                <AppText
                  variant="body"
                  color={COLORS.textSecondary}
                  style={[styles.flexText, styles.justifiedText]}
                >
                  {t.photoNotOnThisDevice}
                </AppText>
              </Row>
            )}
          </Col>
        </FrostedCard>

        {backAction ? (
          <BtnForestFull
            label={t.resultBackToSummary}
            onPress={backAction}
          />
        ) : null}
      </ScrollView>
    );
  }

  const backHandler = onBack ?? onBackToSummary;

  return (
    <ScrollView
      testID="capture-result-screen"
      style={styles.scroll}
      contentContainerStyle={[
        styles.scrollContainer,
        { paddingBottom: insets.bottom + 24 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <GreenTopCell
        testID="capture-result-top-cell"
        title={t.resultHeaderTitle}
        subtitle={t.aboutPlainSummary}
        badge={{ label: t.captureOnDeviceBadge, variant: 'offline' }}
        leftAction={
          backHandler ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.a11yBack}
              onPress={backHandler}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={({ pressed }) => [styles.topCellBackBtn, pressed && { opacity: 0.75 }]}
            >
              <Text style={styles.topCellBackText}>{t.a11yBack}</Text>
            </Pressable>
          ) : undefined
        }
      />

      {showSampleBadge ? (
        <Row gap={SPACING.sm}>
          <StatusBadge label={t.sampleBadge} variant="sample" testID="sample-badge" />
        </Row>
      ) : null}

      <FrostedCard
        testID="no-model-card"
        accentBorder="amber"
        surfaceColor="#fffbeb"
      >
        <Col gap={SPACING.sm}>
          <Row justify="space-between" align="center" gap={SPACING.sm} wrap>
            <StatusBadge label={t.resultNotAnalyzed} variant="info" />
            {savedScanId || record ? (
              <StatusBadge label={t.offlineSavedLocally} variant="offline" />
            ) : null}
          </Row>
          <AppText variant="heading" accessibilityRole="header" color={COLORS.text}>
            {t.resultNoModelHeadline}
          </AppText>
          <AppText
            variant="body"
            color={COLORS.textSecondary}
            style={styles.justifiedText}
          >
            {t.resultNoModelBody}
          </AppText>
        </Col>
      </FrostedCard>

      {record ? (
        <FrostedCard testID="saved-scan-record-card" accentBorder="forest">
          <Col gap={SPACING.xs}>
            <AppText variant="bodySemi" color={COLORS.text}>
              {record.title}
            </AppText>
            <AppText
              variant="secondary"
              color={COLORS.textSecondary}
              style={styles.justifiedText}
            >
              {record.detail}
            </AppText>
            <AppText variant="secondary" color={COLORS.textSecondary}>
              {record.timeLabel}
            </AppText>
          </Col>
        </FrostedCard>
      ) : null}

      <FrostedCard testID="capture-photo-card" accentBorder="forest">
        <Col gap={SPACING.sm}>
          {hasPhoto ? (
            <>
              <Image
                source={{ uri: photoUri as string }}
                accessible
                accessibilityLabel={t.resultActionReviewPhoto}
                resizeMode="cover"
                style={styles.photoPreview}
              />
              <AppText
                variant="secondary"
                color={COLORS.textSecondary}
                style={styles.justifiedText}
              >
                {savedScanId || record ? t.offlineSavedLocally : t.photoStaysHere}
              </AppText>
              {onReviewPhoto ? (
                <BtnOutline
                  label={t.resultActionReviewPhoto}
                  onPress={onReviewPhoto}
                />
              ) : null}
            </>
          ) : (
            <Row gap={SPACING.sm} align="center">
              <Icon name="camera" size={20} color={COLORS.textSecondary} />
              <AppText
                variant="secondary"
                color={COLORS.textSecondary}
                style={[styles.flexText, styles.justifiedText]}
              >
                {record ? t.photoNotOnThisDevice : t.missingPhoto}
              </AppText>
            </Row>
          )}
        </Col>
      </FrostedCard>

      <FruitChip crop={activeFruit} onChangeCrop={handleSelectFruit} />

      <Col gap={SPACING.sm}>
        {onSave ? (
          <BtnForestFull
            label={t.saveScan}
            onPress={onSave}
          />
        ) : null}
        {onDiscard ? (
          <BtnOutline
            label={t.discardScan}
            onPress={onDiscard}
            style={styles.discardBtn}
            textStyle={styles.discardBtnText}
          />
        ) : null}
        {onStartMonitoring ? (
          onSave ? (
            <BtnOutline
              label={t.resultActionStartMonitoring}
              onPress={onStartMonitoring}
            />
          ) : (
            <BtnForestFull
              label={t.resultActionStartMonitoring}
              onPress={onStartMonitoring}
            />
          )
        ) : null}
        {browseHandler ? (
          <BtnOutline
            label={t.resultBrowseCropKnowledge}
            onPress={browseHandler}
          />
        ) : null}
        {onRetake ? (
          <BtnSubtle
            label={t.retakePhoto}
            onPress={onRetake}
          />
        ) : null}
      </Col>

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContainer: {
    padding: 16,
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
  },
  justifiedText: {
    textAlign: 'justify',
  },
  photoPreview: {
    width: '100%',
    height: 196,
    borderRadius: RADIUS.md,
    backgroundColor: '#16241a',
  },
  fullPhoto: {
    width: '100%',
    height: 320,
    borderRadius: RADIUS.md,
    backgroundColor: '#16241a',
  },
  discardBtn: {
    borderColor: COLORS.error,
  },
  discardBtnText: {
    color: COLORS.error,
  },
  bottomSpacer: {
    height: SPACING.md,
  },
});

export default CaptureResultScreen;
