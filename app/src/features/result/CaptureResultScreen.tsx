import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { isSupportedCrop, SupportedCrop } from '../../core/config/cropMatrix';
import {
  AppText,
  Badge,
  Button,
  Card,
  COLORS,
  Col,
  FruitChip,
  Header,
  Icon,
  RADIUS,
  Row,
  Screen,
  ScreenBody,
  SPACING,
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
 * Honest no-model capture result screen (P0-1, P0-5, P0-6).
 * Reports clearly that no detection model is installed, avoids inventing any
 * classification, variety, or percentage, lets the grower pick a crop manually,
 * and exposes explicit save/discard/retake/browse/monitoring actions.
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
      <Screen testID="capture-result-photo-screen">
        <Header title={t.resultActionReviewPhoto} onBack={backAction} />
        <ScreenBody>
          <Col gap={SPACING.md}>
            {hasPhoto ? (
              <Card>
                <Col gap={SPACING.sm}>
                  <Image
                    source={{ uri: photoUri as string }}
                    accessible
                    accessibilityLabel={t.resultActionReviewPhoto}
                    resizeMode="cover"
                    style={styles.fullPhoto}
                  />
                  <AppText variant="secondary" color={COLORS.textSecondary}>
                    {t.photoStaysHere}
                  </AppText>
                </Col>
              </Card>
            ) : (
              <Card>
                <Row gap={SPACING.sm} align="center">
                  <Icon name="camera" size={22} color={COLORS.textSecondary} />
                  <AppText variant="body" color={COLORS.textSecondary} style={{ flex: 1 }}>
                    {t.photoNotOnThisDevice}
                  </AppText>
                </Row>
              </Card>
            )}
            {backAction ? (
              <Button
                label={t.resultBackToSummary}
                onPress={backAction}
                variant="primary"
                fullWidth
              />
            ) : null}
          </Col>
        </ScreenBody>
      </Screen>
    );
  }

  return (
    <Screen testID="capture-result-screen">
      <Header title={t.resultHeaderTitle} onBack={onBack ?? onBackToSummary} />
      <ScreenBody>
        <Col gap={SPACING.md}>
          {showSampleBadge ? (
            <Row gap={SPACING.sm}>
              <Badge label={t.sampleBadge} variant="sample" testID="sample-badge" />
            </Row>
          ) : null}

          <Card testID="no-model-card" style={styles.noticeCard}>
            <Col gap={SPACING.sm}>
              <Row justify="space-between" align="center" gap={SPACING.sm} wrap>
                <Badge label={t.resultNotAnalyzed} variant="info" icon="info" />
                {savedScanId || record ? (
                  <Badge label={t.offlineSavedLocally} variant="neutral" icon="check" />
                ) : null}
              </Row>
              <AppText variant="heading" accessibilityRole="header" color={COLORS.text}>
                {t.resultNoModelHeadline}
              </AppText>
              <AppText variant="body" color={COLORS.textSecondary}>
                {t.resultNoModelBody}
              </AppText>
            </Col>
          </Card>

          {record ? (
            <Card testID="saved-scan-record-card">
              <Col gap={SPACING.xs}>
                <AppText variant="bodySemi" color={COLORS.text}>
                  {record.title}
                </AppText>
                <AppText variant="secondary" color={COLORS.textSecondary}>
                  {record.detail}
                </AppText>
                <AppText variant="secondary" color={COLORS.textSecondary}>
                  {record.timeLabel}
                </AppText>
              </Col>
            </Card>
          ) : null}

          <Card testID="capture-photo-card">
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
                  <AppText variant="secondary" color={COLORS.textSecondary}>
                    {savedScanId || record ? t.offlineSavedLocally : t.photoStaysHere}
                  </AppText>
                  {onReviewPhoto ? (
                    <Button
                      label={t.resultActionReviewPhoto}
                      onPress={onReviewPhoto}
                      variant="outline"
                      icon="eye"
                      fullWidth
                    />
                  ) : null}
                </>
              ) : (
                <Row gap={SPACING.sm} align="center">
                  <Icon name="camera" size={20} color={COLORS.textSecondary} />
                  <AppText variant="secondary" color={COLORS.textSecondary} style={{ flex: 1 }}>
                    {record ? t.photoNotOnThisDevice : t.missingPhoto}
                  </AppText>
                </Row>
              )}
            </Col>
          </Card>

          <FruitChip crop={activeFruit} onChangeCrop={handleSelectFruit} />

          <Col gap={SPACING.sm}>
            {onSave ? (
              <Button
                label={t.saveScan}
                onPress={onSave}
                variant="primary"
                icon="check"
                fullWidth
              />
            ) : null}
            {onDiscard ? (
              <Button
                label={t.discardScan}
                onPress={onDiscard}
                variant="danger"
                icon="trash"
                fullWidth
              />
            ) : null}
            {onStartMonitoring ? (
              <Button
                label={t.resultActionStartMonitoring}
                onPress={onStartMonitoring}
                variant={onSave ? 'secondary' : 'primary'}
                icon="monitoring"
                fullWidth
              />
            ) : null}
            {browseHandler ? (
              <Button
                label={t.resultBrowseCropKnowledge}
                onPress={browseHandler}
                variant="outline"
                icon="records"
                fullWidth
              />
            ) : null}
            {onRetake ? (
              <Button
                label={t.retakePhoto}
                onPress={onRetake}
                variant="ghost"
                icon="camera"
                fullWidth
              />
            ) : null}
          </Col>

          <View style={styles.bottomSpacer} />
        </Col>
      </ScreenBody>
    </Screen>
  );
}

const styles = StyleSheet.create({
  noticeCard: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  photoPreview: {
    width: '100%',
    height: 196,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceAlt,
  },
  fullPhoto: {
    width: '100%',
    height: 320,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceAlt,
  },
  bottomSpacer: {
    height: SPACING.md,
  },
});

export default CaptureResultScreen;
