import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  DISEASE_METADATA,
  DiseaseClassKey,
  getDiseaseScientificName,
  getTemplateForClass,
  isSupportedCrop,
  SupportedCrop,
} from '../../core/config/cropMatrix';
import { assessSeverity, Severity } from '../../core/severity';
import {
  AppText,
  BoundingBox,
  BtnForestFull,
  BtnOrangeFull,
  BtnOutline,
  BtnSubtle,
  Col,
  COLORS,
  FONTS,
  FrostedCard,
  FruitChip,
  GreenTopCell,
  HeatmapOverlay,
  Icon,
  RADIUS,
  Row,
  SeverityBadge,
  SeverityBadgeLevel,
  SPACING,
  StatusBadge,
  useT,
} from '../../ui';
import type { Remedy, ScanResult } from '../viewModels';

export type ReviewStatus = 'pending' | 'reviewed';

export interface ResultScreenProps {
  cropKey?: SupportedCrop | string | null;
  diseaseKey?: DiseaseClassKey | string | null;
  severity?: SeverityBadgeLevel | Severity | 'early' | null;
  lesionPercent?: number | null;
  cropConfidencePct?: number | null;
  photoUri?: string | null;
  gradCamUri?: string | null;
  bbox?: BoundingBox | null;
  isOnline?: boolean;
  expertReviewStatus?: ReviewStatus | null;
  expert_review_status?: ReviewStatus | null;
  isSample?: boolean;
  cause?: string | null;
  prevention?: string | null;
  treatment?: string | null;
  timing?: string | null;
  remedy?: Partial<Remedy> | null;
  result?: ScanResult | null;
  onStartMonitoring?: () => void;
  onAskAssistant?: () => void;
  onBrowseKnowledge?: () => void;
  onSave?: () => void;
  onDiscard?: () => void;
  onRetake?: () => void;
  onBack?: () => void;
}

const VALID_DISEASE_KEYS = new Set<string>(Object.keys(DISEASE_METADATA));

function normalizeCrop(value: unknown): SupportedCrop | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().toLowerCase();
  return isSupportedCrop(trimmed) ? trimmed : null;
}

function normalizeDisease(value: unknown): DiseaseClassKey | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase().replace(/[\s-]+/g, '_');
  return VALID_DISEASE_KEYS.has(normalized) ? (normalized as DiseaseClassKey) : null;
}

function normalizeSeverity(
  value: ResultScreenProps['severity'],
  lesionPercent: number | null,
): SeverityBadgeLevel {
  if (value === 'early' || value === 'mild') return 'mild';
  if (value === 'moderate' || value === 'severe') return value;
  if (typeof lesionPercent === 'number' && Number.isFinite(lesionPercent)) {
    return assessSeverity({ width: lesionPercent, height: 1 }, { width: 100, height: 1 }).severity;
  }
  return 'undetermined';
}

function resolveScanInputs(props: ResultScreenProps): {
  cropKey: SupportedCrop | null;
  diseaseKey: DiseaseClassKey | null;
  lesionPercent: number | null;
  severity: SeverityBadgeLevel;
  remedy: Partial<Remedy> | null;
} {
  let cropKey = normalizeCrop(props.cropKey);
  let diseaseKey = normalizeDisease(props.diseaseKey);
  let lesionPercent =
    typeof props.lesionPercent === 'number' && Number.isFinite(props.lesionPercent)
      ? props.lesionPercent
      : null;
  let rawSeverity = props.severity ?? null;
  let remedy: Partial<Remedy> | null = props.remedy ?? null;

  if ((!cropKey || !diseaseKey) && props.result) {
    const stages = props.result.stages ?? [];
    if (!cropKey) {
      const stage1 = stages.find((s) => s.stage === 1) ?? stages[0];
      cropKey = normalizeCrop(stage1?.name);
    }
    if (!diseaseKey) {
      const stage3 = stages.find((s) => s.stage === 3) ?? stages[stages.length - 1];
      diseaseKey = normalizeDisease(stage3?.name);
    }
    if (lesionPercent === null && typeof props.result.severityPercent === 'number') {
      lesionPercent = props.result.severityPercent;
    }
    if (!rawSeverity && props.result.severityLabel) {
      rawSeverity = props.result.severityLabel;
    }
    if (!remedy && props.result.remedy) {
      remedy = props.result.remedy;
    }
  }

  return {
    cropKey,
    diseaseKey,
    lesionPercent,
    severity: normalizeSeverity(rawSeverity, lesionPercent),
    remedy,
  };
}

interface DiseaseLocalizedCopy {
  title: string;
  cause: string;
  prevention: string;
  treatment: string;
  timing: string;
}

function getDiseaseLocalizedCopy(
  diseaseKey: DiseaseClassKey,
  t: ReturnType<typeof useT>,
): DiseaseLocalizedCopy {
  switch (diseaseKey) {
    case 'anthracnose':
      return {
        title: t.diseaseAnthracnose,
        cause: t.diseaseAnthracnoseCause,
        prevention: t.diseaseAnthracnosePrevention,
        treatment: t.diseaseAnthracnoseTreatment,
        timing: t.diseaseAnthracnoseTiming,
      };
    case 'black_spot':
      return {
        title: t.diseaseBlackSpot,
        cause: t.diseaseBlackSpotCause,
        prevention: t.diseaseBlackSpotPrevention,
        treatment: t.diseaseBlackSpotTreatment,
        timing: t.diseaseBlackSpotTiming,
      };
    case 'ring_spot':
      return {
        title: t.diseaseRingSpot,
        cause: t.diseaseRingSpotCause,
        prevention: t.diseaseRingSpotPrevention,
        treatment: t.diseaseRingSpotTreatment,
        timing: t.diseaseRingSpotTiming,
      };
    case 'scab':
      return {
        title: t.diseaseScab,
        cause: t.diseaseScabCause,
        prevention: t.diseaseScabPrevention,
        treatment: t.diseaseScabTreatment,
        timing: t.diseaseScabTiming,
      };
    case 'fruit_rot':
      return {
        title: t.diseaseFruitRot,
        cause: t.diseaseFruitRotCause,
        prevention: t.diseaseFruitRotPrevention,
        treatment: t.resultAwarenessExtensionGuidance,
        timing: t.resultAwarenessNotice,
      };
    case 'stem_end_rot':
      return {
        title: t.diseaseStemEndRot,
        cause: t.diseaseStemEndRotCause,
        prevention: t.diseaseStemEndRotPrevention,
        treatment: t.resultAwarenessExtensionGuidance,
        timing: t.resultAwarenessNotice,
      };
    case 'healthy':
      return {
        title: t.diseaseHealthy,
        cause: t.resultHealthyBody,
        prevention: t.resultHealthyPreventiveCare,
        treatment: '',
        timing: '',
      };
  }
}

/**
 * Three-template agricultural scan result screen restored to `f29cb2a` visual chrome
 * (`GreenTopCell` hero, `FrostedCard`, `StatusBadge`, `BtnForestFull`/`BtnOrangeFull`/`BtnOutline`/`BtnSubtle`)
 * with zero emojis and justified explanatory paragraphs:
 * 1. `disease`: Grad-CAM toggle, severity badge + 3-band legend, cause/prevention/treatment,
 *    weather timing + offline notice, draft review badge, and chemical safety warning.
 * 2. `awareness`: awareness notice, cause, hygiene/prevention, extension-worker advice.
 *    Strictly suppresses severity %, Mild/Moderate/Severe, Grad-CAM, and chemical treatment.
 * 3. `healthy`: clear healthy status, preventive orchard care, and monitoring action.
 * Falls back honestly when no model output is available or when crop+disease violates Table 3.3.6.
 */
export function ResultScreen(props: ResultScreenProps) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [showHeatmap, setShowHeatmap] = useState(false);

  const {
    photoUri,
    gradCamUri,
    bbox,
    isOnline = false,
    isSample = false,
    cropConfidencePct = null,
    onStartMonitoring,
    onAskAssistant,
    onBrowseKnowledge,
    onSave,
    onDiscard,
    onRetake,
    onBack,
  } = props;

  const resolved = resolveScanInputs(props);
  const reviewStatus: ReviewStatus | null =
    props.expertReviewStatus ??
    props.expert_review_status ??
    (resolved.remedy?.verified === false ? 'pending' : null);
  const showSampleBadge = Boolean(isSample && typeof __DEV__ !== 'undefined' && __DEV__);

  const renderHero = (badge?: { label: string; variant: 'offline' | 'sample' | 'healthy' | 'warning' | 'info' | 'severe' }) => (
    <GreenTopCell
      testID="result-hero"
      title={t.resultHeaderTitle}
      subtitle={t.aboutPlainSummary}
      badge={badge}
      leftAction={
        onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.a11yBack}
            onPress={onBack}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={({ pressed }) => [styles.topCellBackBtn, pressed && { opacity: 0.75 }]}
          >
            <Text style={styles.topCellBackText}>{t.a11yBack}</Text>
          </Pressable>
        ) : undefined
      }
    />
  );

  const renderBadges = () => {
    if (!showSampleBadge && reviewStatus !== 'pending') return null;
    return (
      <Row gap={SPACING.sm} wrap>
        {showSampleBadge ? (
          <StatusBadge label={t.sampleBadge} variant="sample" testID="sample-badge" />
        ) : null}
        {reviewStatus === 'pending' ? (
          <StatusBadge label={t.draftReviewBadge} variant="warning" testID="draft-review-badge" />
        ) : null}
      </Row>
    );
  };

  const renderActionButtons = (useOrangePrimary = false) => (
    <Col gap={SPACING.sm}>
      {onStartMonitoring ? (
        useOrangePrimary ? (
          <BtnOrangeFull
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
      {onAskAssistant ? (
        onStartMonitoring ? (
          <BtnOutline
            label={t.resultAskAssistant}
            onPress={onAskAssistant}
          />
        ) : (
          <BtnForestFull
            label={t.resultAskAssistant}
            onPress={onAskAssistant}
          />
        )
      ) : null}
      {onBrowseKnowledge ? (
        <BtnOutline
          label={t.resultBrowseCropKnowledge}
          onPress={onBrowseKnowledge}
        />
      ) : null}
      {onSave ? (
        <BtnOutline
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
      {onRetake ? (
        <BtnSubtle
          label={t.retakePhoto}
          onPress={onRetake}
        />
      ) : null}
    </Col>
  );

  // Honest fallback when no valid scan classification was produced (e.g. demo-sample or unloaded model)
  if (!resolved.cropKey || !resolved.diseaseKey) {
    return (
      <ScrollView
        testID="result-no-model-screen"
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingBottom: insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {renderHero({ label: t.captureOnDeviceBadge, variant: 'offline' })}
        {renderBadges()}
        <FrostedCard testID="result-no-model-card" accentBorder="amber" surfaceColor="#fffbeb">
          <Col gap={SPACING.sm}>
            <StatusBadge label={t.resultNotAnalyzed} variant="info" />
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
        {renderActionButtons()}
        <View style={styles.bottomSpacer} />
      </ScrollView>
    );
  }

  const template = getTemplateForClass(resolved.cropKey, resolved.diseaseKey);

  // Thesis Table 3.3.6 applicability guard: reject crop+disease pairs not in CROP_DISEASE_MATRIX
  if (!template) {
    return (
      <ScrollView
        testID="result-unsupported-screen"
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingBottom: insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {renderHero({ label: t.captureOnDeviceBadge, variant: 'offline' })}
        {renderBadges()}
        <FruitChip crop={resolved.cropKey} confidencePct={cropConfidencePct} />
        <FrostedCard testID="result-unsupported-card" accentBorder="severe" surfaceColor="#fef2f2">
          <Col gap={SPACING.sm}>
            <StatusBadge label={t.resultAnalysisUnavailable} variant="warning" />
            <AppText variant="heading" accessibilityRole="header" color={COLORS.text}>
              {t.resultUnsupportedCombinationHeadline}
            </AppText>
            <AppText
              variant="body"
              color={COLORS.textSecondary}
              style={styles.justifiedText}
            >
              {t.resultUnsupportedCombinationBody}
            </AppText>
          </Col>
        </FrostedCard>
        {renderActionButtons()}
        <View style={styles.bottomSpacer} />
      </ScrollView>
    );
  }

  const copy = getDiseaseLocalizedCopy(resolved.diseaseKey, t);
  const scientificName = getDiseaseScientificName(resolved.diseaseKey);
  const hasPhoto = typeof photoUri === 'string' && photoUri.trim().length > 0;

  // Template 3: Healthy
  if (template === 'healthy') {
    return (
      <ScrollView
        testID="result-healthy-screen"
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingBottom: insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {renderHero({ label: t.captureOnDeviceBadge, variant: 'offline' })}
        {renderBadges()}
        <FruitChip crop={resolved.cropKey} confidencePct={cropConfidencePct} />
        {hasPhoto ? (
          <FrostedCard accentBorder="forest">
            <Image
              source={{ uri: photoUri as string }}
              accessibilityLabel={t.resultHeaderTitle}
              resizeMode="cover"
              style={styles.photoPreview}
            />
          </FrostedCard>
        ) : null}
        <FrostedCard testID="result-healthy-card" accentBorder="healthy" surfaceColor="#f0fdf4">
          <Col gap={SPACING.sm}>
            <StatusBadge label={t.severityHealthy} variant="healthy" />
            <AppText variant="heading" accessibilityRole="header" color={COLORS.text}>
              {t.resultHealthyHeadline}
            </AppText>
            <AppText
              variant="body"
              color={COLORS.textSecondary}
              style={styles.justifiedText}
            >
              {t.resultHealthyBody}
            </AppText>
          </Col>
        </FrostedCard>
        <FrostedCard testID="result-healthy-prevention-card" accentBorder="forest">
          <Col gap={SPACING.xs}>
            <AppText variant="bodySemi" color={COLORS.primary}>
              {t.resultPreventionLabel}
            </AppText>
            <AppText
              variant="secondary"
              color={COLORS.textSecondary}
              style={styles.justifiedText}
            >
              {props.prevention ?? resolved.remedy?.prevention ?? copy.prevention}
            </AppText>
          </Col>
        </FrostedCard>
        {renderActionButtons()}
        <View style={styles.bottomSpacer} />
      </ScrollView>
    );
  }

  // Template 2: Awareness (fruit_rot, stem_end_rot)
  // No severity %, no Mild/Moderate/Severe, no Grad-CAM, and no chemical treatment prescription.
  if (template === 'awareness') {
    const awarenessCause = props.cause ?? copy.cause;
    const awarenessPrevention = props.prevention ?? resolved.remedy?.prevention ?? copy.prevention;
    return (
      <ScrollView
        testID="result-awareness-screen"
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingBottom: insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {renderHero({ label: t.captureOnDeviceBadge, variant: 'offline' })}
        {renderBadges()}
        <FruitChip crop={resolved.cropKey} confidencePct={cropConfidencePct} />
        {hasPhoto ? (
          <FrostedCard accentBorder="forest">
            <Image
              source={{ uri: photoUri as string }}
              accessibilityLabel={copy.title}
              resizeMode="cover"
              style={styles.photoPreview}
            />
          </FrostedCard>
        ) : null}

        <FrostedCard testID="result-awareness-card" accentBorder="amber" surfaceColor="#fffbeb">
          <Col gap={SPACING.sm}>
            <StatusBadge label={t.severityAwareness} variant="warning" />
            <AppText variant="display" color={COLORS.text}>
              {copy.title}
            </AppText>
            {scientificName ? (
              <AppText variant="secondary" color={COLORS.textSecondary} style={styles.italic}>
                {scientificName}
              </AppText>
            ) : null}
            <AppText
              variant="body"
              color={COLORS.text}
              style={styles.justifiedText}
            >
              {t.resultAwarenessNotice}
            </AppText>
          </Col>
        </FrostedCard>

        <FrostedCard testID="result-awareness-cause-card" accentBorder="forest">
          <Col gap={SPACING.xs}>
            <AppText variant="bodySemi" color={COLORS.primary}>
              {t.resultCauseLabel}
            </AppText>
            <AppText
              variant="secondary"
              color={COLORS.textSecondary}
              style={styles.justifiedText}
            >
              {awarenessCause}
            </AppText>
          </Col>
        </FrostedCard>

        <FrostedCard testID="result-awareness-hygiene-card" accentBorder="forest">
          <Col gap={SPACING.sm}>
            <AppText variant="bodySemi" color={COLORS.primary}>
              {t.resultAwarenessHygieneLabel}
            </AppText>
            <AppText
              variant="secondary"
              color={COLORS.textSecondary}
              style={styles.justifiedText}
            >
              {awarenessPrevention}
            </AppText>
            <Row gap={SPACING.sm} align="flex-start">
              <Icon name="shield" size={18} color={COLORS.info} />
              <AppText
                variant="secondary"
                color={COLORS.text}
                style={[styles.flexText, styles.justifiedText]}
              >
                {t.resultAwarenessExtensionGuidance}
              </AppText>
            </Row>
          </Col>
        </FrostedCard>

        {renderActionButtons()}
        <View style={styles.bottomSpacer} />
      </ScrollView>
    );
  }

  // Template 1: Disease (anthracnose, black_spot, ring_spot, scab)
  const diseaseCause = props.cause ?? copy.cause;
  const diseasePrevention = props.prevention ?? resolved.remedy?.prevention ?? copy.prevention;
  const diseaseTreatment = props.treatment ?? resolved.remedy?.treatment ?? copy.treatment;
  const diseaseTiming = props.timing ?? resolved.remedy?.timing ?? copy.timing;

  return (
    <ScrollView
      testID="result-disease-screen"
      style={styles.scroll}
      contentContainerStyle={[
        styles.scrollContainer,
        { paddingBottom: insets.bottom + 24 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {renderHero({ label: t.captureOnDeviceBadge, variant: 'offline' })}
      {renderBadges()}
      <FruitChip crop={resolved.cropKey} confidencePct={cropConfidencePct} />

      <HeatmapOverlay
        imageUri={photoUri ?? ''}
        gradCamUri={gradCamUri ?? null}
        bbox={bbox ?? null}
        showHeatmap={showHeatmap}
        onToggleHeatmap={setShowHeatmap}
        imageAccessibilityLabel={copy.title}
      />

      <SeverityBadge
        severity={resolved.severity}
        percent={resolved.lesionPercent}
        showLegend
      />

      <FrostedCard
        testID="result-disease-overview-card"
        accentBorder={resolved.severity === 'severe' ? 'severe' : 'orange'}
      >
        <Col gap={SPACING.xs}>
          <AppText variant="display" color={COLORS.text}>
            {copy.title}
          </AppText>
          {scientificName ? (
            <AppText variant="secondary" color={COLORS.textSecondary} style={styles.italic}>
              {scientificName}
            </AppText>
          ) : null}
          <AppText variant="bodySemi" color={COLORS.primary} style={styles.sectionTop}>
            {t.resultCauseLabel}
          </AppText>
          <AppText
            variant="secondary"
            color={COLORS.textSecondary}
            style={styles.justifiedText}
          >
            {diseaseCause}
          </AppText>
        </Col>
      </FrostedCard>

      <FrostedCard testID="result-disease-guidance-card" accentBorder="forest">
        <Col gap={SPACING.md}>
          <Col gap={SPACING.xs}>
            <AppText variant="bodySemi" color={COLORS.primary}>
              {t.resultPreventionLabel}
            </AppText>
            <AppText
              variant="secondary"
              color={COLORS.textSecondary}
              style={styles.justifiedText}
            >
              {diseasePrevention}
            </AppText>
          </Col>

          <Col gap={SPACING.xs}>
            <AppText variant="bodySemi" color={COLORS.primary}>
              {t.resultTreatmentLabel}
            </AppText>
            <AppText
              variant="secondary"
              color={COLORS.textSecondary}
              style={styles.justifiedText}
            >
              {diseaseTreatment}
            </AppText>
          </Col>

          <Col gap={SPACING.xs}>
            <AppText variant="bodySemi" color={COLORS.primary}>
              {t.resultTimingLabel}
            </AppText>
            <AppText
              variant="secondary"
              color={COLORS.textSecondary}
              style={styles.justifiedText}
            >
              {diseaseTiming}
            </AppText>
            {!isOnline ? (
              <View testID="offline-timing-notice" style={styles.offlineNoticeBox}>
                <Row gap={SPACING.sm} align="flex-start">
                  <Icon name="wifiOff" size={18} color={COLORS.warning} />
                  <AppText
                    variant="secondary"
                    color={COLORS.warningText}
                    style={[styles.flexText, styles.justifiedText]}
                  >
                    {t.resultTimingNeedsInternet}
                  </AppText>
                </Row>
              </View>
            ) : null}
          </Col>
        </Col>
      </FrostedCard>

      <FrostedCard testID="chemical-safety-warning" accentBorder="amber" surfaceColor="#fffbeb">
        <Row gap={SPACING.sm} align="flex-start">
          <Icon name="warning" size={20} color={COLORS.warning} />
          <AppText
            variant="secondary"
            color={COLORS.warningText}
            style={[styles.flexText, styles.justifiedText]}
          >
            {t.resultChemicalSafetyWarning}
          </AppText>
        </Row>
      </FrostedCard>

      {renderActionButtons(true)}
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
  offlineNoticeBox: {
    marginTop: SPACING.xs,
    padding: SPACING.sm,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.warningSurface,
  },
  photoPreview: {
    width: '100%',
    height: 196,
    borderRadius: RADIUS.md,
    backgroundColor: '#16241a',
  },
  flexText: {
    flex: 1,
  },
  justifiedText: {
    textAlign: 'justify',
  },
  italic: {
    fontStyle: 'italic',
  },
  sectionTop: {
    marginTop: SPACING.xs,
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

export default ResultScreen;
