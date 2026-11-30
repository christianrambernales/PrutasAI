import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import {
  CROP_METADATA,
  isSupportedCrop,
  SUPPORTED_CROPS,
  SupportedCrop,
} from '../../core/config/cropMatrix';
import { useLanguage, useT } from '../i18n/LanguageContext';
import {
  ContentSwapView,
  ExpandableSection,
  isMotionInstant,
  NATIVE_DRIVER,
  useReducedMotion,
} from '../motion';
import {
  COLORS,
  FONTS,
  RADIUS,
  SEVERITY_TOKENS,
  SeverityLevel,
  SPACING,
} from '../tokens';
import { Badge, BadgeVariant } from './controls';
import { CropIllustration } from './CropIllustration';
import { Icon } from './Icon';
import { AppText, Card, Col, Row } from './primitives';

export interface FruitChipProps {
  crop: SupportedCrop | string | null | undefined;
  confidencePct?: number | null;
  onChangeCrop?: (crop: SupportedCrop) => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Displays the detected crop (vector illustration + localized crop name),
 * omits confidence percentage whenever null/undefined, and offers a >=48dp
 * "Not right? Change" control opening an inline Banana/Mango/Papaya switcher.
 */
export function FruitChip({
  crop,
  confidencePct,
  onChangeCrop,
  style,
  testID,
}: FruitChipProps) {
  const t = useT();
  const language = useLanguage();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [changeFocused, setChangeFocused] = useState(false);
  const [focusedOption, setFocusedOption] = useState<SupportedCrop | null>(null);

  const normalized = typeof crop === 'string' ? crop.trim().toLowerCase() : '';
  const validCrop = isSupportedCrop(normalized) ? normalized : null;
  const cropName = validCrop
    ? language === 'FIL'
      ? CROP_METADATA[validCrop].nameFil
      : CROP_METADATA[validCrop].nameEn
    : t.unknownFruit;

  const hasConfidence =
    typeof confidencePct === 'number' && Number.isFinite(confidencePct);

  return (
    <Card testID={testID ?? 'fruit-chip'} style={[styles.widgetCard, style]}>
      <Col gap={SPACING.sm}>
        <Row justify="space-between" align="center" gap={SPACING.sm} wrap>
          <Row gap={SPACING.sm} style={{ flexShrink: 1 }}>
            <CropIllustration crop={validCrop ?? 'unknown'} size={40} />
            <Col gap={2} style={{ flexShrink: 1 }}>
              <AppText variant="bodySemi" color={COLORS.text}>
                {cropName}
              </AppText>
              {hasConfidence ? (
                <AppText variant="secondary" color={COLORS.textSecondary}>
                  {`${Math.round(confidencePct)}%`}
                </AppText>
              ) : null}
            </Col>
          </Row>
          {onChangeCrop ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.cropNotRightChange}
              accessibilityState={{ expanded: switcherOpen }}
              onPress={() => setSwitcherOpen(prev => !prev)}
              onFocus={() => setChangeFocused(true)}
              onBlur={() => setChangeFocused(false)}
              style={({ pressed }) => [
                styles.changeCropBtn,
                pressed && { backgroundColor: COLORS.primarySurface },
                changeFocused && styles.focusedControl,
              ]}
            >
              <AppText variant="secondarySemi" color={COLORS.primary}>
                {t.cropNotRightChange}
              </AppText>
              <Icon name="chevronDown" size={16} color={COLORS.primary} />
            </Pressable>
          ) : null}
        </Row>

        {onChangeCrop ? (
          <ExpandableSection expanded={switcherOpen}>
            <Col gap={SPACING.xs} style={styles.switcherBox}>
              <AppText variant="badge" color={COLORS.textSecondary}>
                {t.selectFruitLabel}
              </AppText>
              <Row gap={SPACING.sm} wrap>
                {SUPPORTED_CROPS.map(option => {
                  const optionLabel =
                    language === 'FIL'
                      ? CROP_METADATA[option].nameFil
                      : CROP_METADATA[option].nameEn;
                  const selected = option === validCrop;
                  return (
                    <Pressable
                      key={option}
                      accessibilityRole="button"
                      accessibilityLabel={optionLabel}
                      accessibilityState={{ selected }}
                      onPress={() => {
                        onChangeCrop(option);
                        setSwitcherOpen(false);
                      }}
                      onFocus={() => setFocusedOption(option)}
                      onBlur={() => setFocusedOption(cur => (cur === option ? null : cur))}
                      style={({ pressed }) => [
                        styles.cropOption,
                        selected && styles.cropOptionSelected,
                        pressed && !selected && { backgroundColor: COLORS.primarySurface },
                        focusedOption === option && styles.focusedControl,
                      ]}
                    >
                      <CropIllustration crop={option} size={28} />
                      <AppText
                        variant="secondarySemi"
                        color={selected ? COLORS.primary : COLORS.text}
                      >
                        {optionLabel}
                      </AppText>
                    </Pressable>
                  );
                })}
              </Row>
            </Col>
          </ExpandableSection>
        ) : null}
      </Col>
    </Card>
  );
}

export type SeverityBadgeLevel =
  | SeverityLevel
  | 'healthy'
  | 'awareness'
  | 'undetermined';

export interface SeverityBadgeProps {
  severity: SeverityBadgeLevel;
  percent?: number | null;
  showLegend?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Pairs WCAG-verified color, icon, and localized severity wording alongside a
 * single formatted lesion percentage and the 3-band lesion ratio legend.
 */
export function SeverityBadge({
  severity,
  percent,
  showLegend = true,
  style,
  testID,
}: SeverityBadgeProps) {
  const t = useT();
  const token = SEVERITY_TOKENS[severity];

  const labelByLevel: Record<SeverityBadgeLevel, string> = {
    mild: t.severityMild,
    moderate: t.severityModerate,
    severe: t.severitySevere,
    healthy: t.severityHealthy,
    awareness: t.severityAwareness,
    undetermined: t.severityUndetermined,
  };

  const badgeVariantByLevel: Record<SeverityBadgeLevel, BadgeVariant> = {
    mild: 'mild',
    moderate: 'moderate',
    severe: 'severe',
    healthy: 'healthy',
    awareness: 'awareness',
    undetermined: 'neutral',
  };

  const hasPercent = typeof percent === 'number' && Number.isFinite(percent);
  const clamped = hasPercent ? Math.max(0, Math.min(100, percent)) : null;

  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const markerAnim = useRef(new Animated.Value(clamped ?? 0)).current;
  const markerMountedRef = useRef(false);

  useEffect(() => {
    if (clamped === null) return;
    if (instant) {
      markerAnim.setValue(clamped);
      markerMountedRef.current = true;
      return;
    }
    if (!markerMountedRef.current) {
      markerMountedRef.current = true;
      markerAnim.setValue(0);
    }
    Animated.spring(markerAnim, {
      toValue: clamped,
      speed: 14,
      bounciness: 5,
      useNativeDriver: false,
    }).start();
  }, [clamped, instant, markerAnim]);

  const markerLeft = markerAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <Card testID={testID ?? 'severity-badge'} style={[styles.widgetCard, style]}>
      <Col gap={SPACING.sm}>
        <Row justify="space-between" align="center" gap={SPACING.sm} wrap>
          <Badge
            variant={badgeVariantByLevel[severity]}
            icon={token.icon}
            label={labelByLevel[severity]}
          />
          {clamped !== null ? (
            <AppText variant="bodySemi" color={token.fg}>
              {`${t.lesionAreaLabel}: ${clamped.toFixed(1)}%`}
            </AppText>
          ) : null}
        </Row>

        {clamped !== null ? (
          <View style={styles.severityTrack}>
            <View
              style={[
                styles.severityBand,
                { left: '0%', width: '15%', backgroundColor: SEVERITY_TOKENS.mild.fg },
              ]}
            />
            <View
              style={[
                styles.severityBand,
                { left: '15%', width: '25%', backgroundColor: SEVERITY_TOKENS.moderate.fg },
              ]}
            />
            <View
              style={[
                styles.severityBand,
                { left: '40%', width: '60%', backgroundColor: SEVERITY_TOKENS.severe.fg },
              ]}
            />
            <Animated.View
              style={[
                styles.severityMarker,
                { left: instant ? `${clamped}%` : markerLeft },
              ]}
            />
          </View>
        ) : null}

        {showLegend ? (
          <Row gap={SPACING.sm} wrap>
            <Row gap={SPACING.xs}>
              <View style={[styles.legendDot, { backgroundColor: SEVERITY_TOKENS.mild.fg }]} />
              <AppText variant="badge" color={COLORS.textSecondary}>
                {t.severityMildRange}
              </AppText>
            </Row>
            <Row gap={SPACING.xs}>
              <View style={[styles.legendDot, { backgroundColor: SEVERITY_TOKENS.moderate.fg }]} />
              <AppText variant="badge" color={COLORS.textSecondary}>
                {t.severityModerateRange}
              </AppText>
            </Row>
            <Row gap={SPACING.xs}>
              <View style={[styles.legendDot, { backgroundColor: SEVERITY_TOKENS.severe.fg }]} />
              <AppText variant="badge" color={COLORS.textSecondary}>
                {t.severitySevereRange}
              </AppText>
            </Row>
          </Row>
        ) : null}
      </Col>
    </Card>
  );
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface HeatmapOverlayProps {
  imageUri: string;
  gradCamUri?: string | null;
  bbox?: BoundingBox | null;
  boxes?: BoundingBox[] | null;
  showHeatmap?: boolean;
  onToggleHeatmap?: (next: boolean) => void;
  imageAccessibilityLabel?: string;
  aspectRatio?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Displays the captured fruit photo with an optional bounding box frame and a
 * >=48dp toggle switch for the Grad-CAM heatmap overlay.
 */
export function HeatmapOverlay({
  imageUri,
  gradCamUri,
  bbox,
  boxes,
  showHeatmap,
  onToggleHeatmap,
  imageAccessibilityLabel,
  aspectRatio = 4 / 3,
  style,
  testID,
}: HeatmapOverlayProps) {
  const t = useT();
  const [internalOpen, setInternalOpen] = useState(false);

  const isControlled = showHeatmap !== undefined;
  const heatmapVisible = isControlled ? showHeatmap : internalOpen;
  const canToggle = Boolean(gradCamUri);
  const shouldShowLayer = Boolean(canToggle && heatmapVisible && gradCamUri);

  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const [layerMounted, setLayerMounted] = useState(shouldShowLayer);
  const layerOpacity = useRef(new Animated.Value(shouldShowLayer ? 0.78 : 0)).current;
  const knobTranslate = useRef(new Animated.Value(heatmapVisible ? 16 : 0)).current;
  const prevShowRef = useRef(shouldShowLayer);

  useEffect(() => {
    if (instant) {
      layerOpacity.setValue(shouldShowLayer ? 0.78 : 0);
      setLayerMounted(shouldShowLayer);
      knobTranslate.setValue(heatmapVisible ? 16 : 0);
      prevShowRef.current = shouldShowLayer;
      return;
    }

    if (prevShowRef.current === shouldShowLayer) {
      return;
    }
    prevShowRef.current = shouldShowLayer;

    knobTranslate.stopAnimation();
    Animated.spring(knobTranslate, {
      toValue: heatmapVisible ? 16 : 0,
      speed: 22,
      bounciness: 4,
      useNativeDriver: NATIVE_DRIVER,
    }).start();

    layerOpacity.stopAnimation();
    if (shouldShowLayer) {
      setLayerMounted(true);
      Animated.timing(layerOpacity, {
        toValue: 0.78,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }).start();
    } else {
      Animated.timing(layerOpacity, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }).start(({ finished }) => {
        if (finished) setLayerMounted(false);
      });
    }
  }, [heatmapVisible, instant, knobTranslate, layerOpacity, shouldShowLayer]);

  const handleToggle = () => {
    if (!canToggle) return;
    const next = !heatmapVisible;
    if (!isControlled) setInternalOpen(next);
    onToggleHeatmap?.(next);
  };

  const displayBoxes = boxes && boxes.length > 0 ? boxes : bbox ? [bbox] : [];

  return (
    <Card testID={testID ?? 'heatmap-overlay'} style={[styles.widgetCard, style]}>
      <Col gap={SPACING.sm}>
        <View style={[styles.photoFrame, { aspectRatio }]}>
          <Image
            source={{ uri: imageUri }}
            accessibilityLabel={imageAccessibilityLabel ?? t.resultHeaderTitle}
            resizeMode="cover"
            style={StyleSheet.absoluteFillObject}
          />
          {layerMounted && gradCamUri ? (
            <Animated.Image
              testID="heatmap-layer"
              source={{ uri: gradCamUri }}
              resizeMode="cover"
              style={[StyleSheet.absoluteFillObject, { opacity: layerOpacity }]}
            />
          ) : null}
          {!shouldShowLayer
            ? displayBoxes.map((box, idx) => (
                <View
                  key={idx}
                  testID={idx === 0 ? 'heatmap-bbox' : `heatmap-bbox-${idx}`}
                  accessibilityLabel={t.resultBoundingBoxLabel}
                  style={[
                    styles.bboxFrame,
                    {
                      left: `${Math.max(0, Math.min(1, box.x)) * 100}%`,
                      top: `${Math.max(0, Math.min(1, box.y)) * 100}%`,
                      width: `${Math.max(0, Math.min(1, box.width)) * 100}%`,
                      height: `${Math.max(0, Math.min(1, box.height)) * 100}%`,
                    },
                  ]}
                />
              ))
            : null}
        </View>

        {canToggle || onToggleHeatmap ? (
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel={t.a11yToggleHeatmap}
            accessibilityState={{ checked: heatmapVisible, disabled: !canToggle }}
            disabled={!canToggle}
            onPress={handleToggle}
            style={({ pressed }) => [
              styles.heatmapToggleRow,
              pressed && canToggle && { backgroundColor: COLORS.primarySurface },
              !canToggle && { opacity: 0.5 },
            ]}
          >
            <Row gap={SPACING.sm}>
              <Icon name="layers" size={18} color={COLORS.primary} />
              <AppText variant="secondarySemi" color={COLORS.text}>
                {t.resultGradCamToggle}
              </AppText>
            </Row>
            <View
              style={[
                styles.switchTrack,
                { backgroundColor: heatmapVisible ? COLORS.primary : COLORS.borderStrong },
              ]}
            >
              <Animated.View
                style={[
                  styles.switchKnob,
                  {
                    left: 2,
                    transform: [{ translateX: instant ? (heatmapVisible ? 16 : 0) : knobTranslate }],
                  },
                ]}
              />
            </View>
          </Pressable>
        ) : null}
      </Col>
    </Card>
  );
}

export interface RainfallChartWithTableProps {
  values: number[];
  title?: string;
  isSample?: boolean;
  lowThresholdMm?: number;
  highThresholdMm?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * 12-month rainfall bar chart with y-axis in mm, 3-band legend, tap-to-read
 * bar callout, optional "Sample" badge, and >=48dp toggle to an accessible table.
 */
export function RainfallChartWithTable({
  values,
  title,
  isSample = false,
  lowThresholdMm = 100,
  highThresholdMm = 250,
  style,
  testID,
}: RainfallChartWithTableProps) {
  const t = useT();
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);

  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const barAnims = useRef(
    Array.from({ length: 12 }, () => new Animated.Value(instant ? 1 : 0)),
  ).current;
  const entranceRanRef = useRef(false);

  useEffect(() => {
    if (instant) {
      barAnims.forEach(anim => anim.setValue(1));
      entranceRanRef.current = true;
      return;
    }
    if (entranceRanRef.current) return;
    entranceRanRef.current = true;
    Animated.stagger(
      25,
      barAnims.map(anim =>
        Animated.timing(anim, {
          toValue: 1,
          duration: 340,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: NATIVE_DRIVER,
        }),
      ),
    ).start();
  }, [barAnims, instant]);

  const normalizedValues = Array.from({ length: 12 }, (_, i) => {
    const raw = values[i];
    return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? raw : 0;
  });
  const maxVal = Math.max(...normalizedValues, 1);

  const bandColor = (mm: number) => {
    if (mm > highThresholdMm) return COLORS.primary;
    if (mm >= lowThresholdMm) return COLORS.primaryLight;
    return COLORS.stable;
  };

  return (
    <Card testID={testID ?? 'rainfall-chart'} style={[styles.widgetCard, style]}>
      <Col gap={SPACING.md}>
        <Row justify="space-between" align="center" gap={SPACING.sm} wrap>
          <Row gap={SPACING.sm} style={{ flexShrink: 1 }} wrap>
            <AppText variant="bodySemi" color={COLORS.text}>
              {title ?? t.monthlyNormals}
            </AppText>
            {isSample ? <Badge variant="sample" label={t.sampleBadge} /> : null}
          </Row>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={viewMode === 'chart' ? t.viewAsTable : t.viewAsChart}
            onPress={() => setViewMode(prev => (prev === 'chart' ? 'table' : 'chart'))}
            style={({ pressed }) => [
              styles.viewToggleBtn,
              pressed && { backgroundColor: COLORS.primarySurface },
            ]}
          >
            <Icon
              name={viewMode === 'chart' ? 'table' : 'chart'}
              size={16}
              color={COLORS.primary}
            />
            <AppText variant="secondarySemi" color={COLORS.primary}>
              {viewMode === 'chart' ? t.viewAsTable : t.viewAsChart}
            </AppText>
          </Pressable>
        </Row>

        {viewMode === 'chart' ? (
          <Col gap={SPACING.sm}>
            {selectedMonth !== null ? (
              <Row
                testID="rainfall-callout"
                accessibilityLiveRegion="polite"
                gap={SPACING.xs}
                style={styles.calloutBanner}
              >
                <Icon name="droplet" size={14} color={COLORS.primary} />
                <AppText variant="secondarySemi" color={COLORS.primary}>
                  {`${t.monthNames[selectedMonth]}: ${Math.round(normalizedValues[selectedMonth])} ${t.rainfallUnitMm}`}
                </AppText>
              </Row>
            ) : null}

            <Row align="stretch" gap={SPACING.sm}>
              <Col justify="space-between" align="flex-end" style={styles.yAxis}>
                <AppText variant="badge" color={COLORS.textSecondary}>
                  {`${Math.round(maxVal)} ${t.rainfallUnitMm}`}
                </AppText>
                <AppText variant="badge" color={COLORS.textSecondary}>
                  {`${Math.round(maxVal / 2)} ${t.rainfallUnitMm}`}
                </AppText>
                <AppText variant="badge" color={COLORS.textSecondary}>
                  {`0 ${t.rainfallUnitMm}`}
                </AppText>
              </Col>

              <Col style={{ flex: 1 }} gap={SPACING.xs}>
                <Row align="flex-end" gap={4} style={styles.barsPlot}>
                  {normalizedValues.map((val, idx) => {
                    const selected = selectedMonth === idx;
                    const pctHeight = Math.max(6, Math.round((val / maxVal) * 100));
                    return (
                      <Pressable
                        key={idx}
                        accessibilityRole="button"
                        accessibilityLabel={`${t.monthNames[idx]}: ${Math.round(val)} ${t.rainfallUnitMm}`}
                        accessibilityState={{ selected }}
                        onPress={() =>
                          setSelectedMonth(prev => (prev === idx ? null : idx))
                        }
                        style={styles.barPressable}
                      >
                        <Animated.View
                          style={[
                            styles.barFill,
                            {
                              height: `${pctHeight}%`,
                              backgroundColor: bandColor(val),
                              borderColor: selected ? COLORS.focus : 'transparent',
                              borderWidth: selected ? 2 : 0,
                              transformOrigin: 'bottom',
                              transform: [{ scaleY: instant ? 1 : barAnims[idx] }],
                            },
                          ]}
                        />
                      </Pressable>
                    );
                  })}
                </Row>
                <Row gap={4}>
                  {t.months.map((shortLabel, idx) => (
                    <AppText
                      key={idx}
                      variant="badge"
                      color={selectedMonth === idx ? COLORS.primary : COLORS.textSecondary}
                      center
                      style={{ flex: 1, fontSize: FONTS.sizes.badge }}
                    >
                      {shortLabel}
                    </AppText>
                  ))}
                </Row>
              </Col>
            </Row>

            <Row gap={SPACING.sm} wrap>
              <Row gap={SPACING.xs}>
                <View style={[styles.legendDot, { backgroundColor: COLORS.stable }]} />
                <AppText variant="badge" color={COLORS.textSecondary}>
                  {`<${lowThresholdMm} ${t.rainfallUnitMm}`}
                </AppText>
              </Row>
              <Row gap={SPACING.xs}>
                <View style={[styles.legendDot, { backgroundColor: COLORS.primaryLight }]} />
                <AppText variant="badge" color={COLORS.textSecondary}>
                  {`${lowThresholdMm}–${highThresholdMm} ${t.rainfallUnitMm}`}
                </AppText>
              </Row>
              <Row gap={SPACING.xs}>
                <View style={[styles.legendDot, { backgroundColor: COLORS.primary }]} />
                <AppText variant="badge" color={COLORS.textSecondary}>
                  {`>${highThresholdMm} ${t.rainfallUnitMm}`}
                </AppText>
              </Row>
            </Row>
          </Col>
        ) : (
          <Col gap={SPACING.xs} testID="rainfall-table">
            <Row justify="space-between" style={styles.tableHeaderRow}>
              <AppText variant="secondarySemi" color={COLORS.text}>
                {t.tableHeaderMonth}
              </AppText>
              <AppText variant="secondarySemi" color={COLORS.text}>
                {t.tableHeaderRainfall}
              </AppText>
            </Row>
            {normalizedValues.map((val, idx) => (
              <Row
                key={idx}
                justify="space-between"
                style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}
              >
                <AppText variant="secondary" color={COLORS.text}>
                  {t.monthNames[idx]}
                </AppText>
                <AppText variant="secondarySemi" color={COLORS.text}>
                  {`${Math.round(val)} ${t.rainfallUnitMm}`}
                </AppText>
              </Row>
            ))}
          </Col>
        )}
      </Col>
    </Card>
  );
}

const styles = StyleSheet.create({
  widgetCard: {
    borderColor: COLORS.leafBorder,
    backgroundColor: COLORS.cardSurface,
  },
  changeCropBtn: {
    minWidth: 48,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.sm + 4,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  focusedControl: {
    borderColor: COLORS.focus,
    borderWidth: 2,
  },
  switcherBox: {
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.leafBorder,
  },
  cropOption: {
    minWidth: 48,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.sm + 4,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.leafBorder,
    backgroundColor: COLORS.surface,
  },
  cropOptionSelected: {
    borderColor: COLORS.primary,
    borderWidth: 2,
    backgroundColor: COLORS.primarySurface,
  },
  severityTrack: {
    height: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceAlt,
    overflow: 'visible',
  },
  severityBand: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    borderRadius: RADIUS.full,
  },
  severityMarker: {
    position: 'absolute',
    top: -3,
    width: 3,
    height: 14,
    borderRadius: 2,
    backgroundColor: COLORS.text,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  photoFrame: {
    width: '100%',
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    backgroundColor: COLORS.fieldParchment,
    borderWidth: 1,
    borderColor: COLORS.leafBorder,
  },
  bboxFrame: {
    position: 'absolute',
    borderWidth: 2.5,
    borderColor: '#FACC15',
    borderRadius: RADIUS.sm,
  },
  heatmapToggleRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.leafBorder,
  },
  switchTrack: {
    width: 38,
    height: 22,
    borderRadius: RADIUS.full,
    justifyContent: 'center',
  },
  switchKnob: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.surface,
  },
  viewToggleBtn: {
    minWidth: 48,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.sm + 4,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  calloutBanner: {
    backgroundColor: COLORS.primarySurface,
    paddingHorizontal: SPACING.sm + 4,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.sm,
  },
  yAxis: {
    height: 120,
    paddingRight: SPACING.xs,
  },
  barsPlot: {
    height: 120,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.leafBorder,
  },
  barPressable: {
    flex: 1,
    height: '100%',
    minHeight: 48,
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '100%',
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  tableHeaderRow: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.borderStrong,
  },
  tableRow: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.sm,
  },
  tableRowAlt: {
    backgroundColor: COLORS.fieldParchment,
  },
});
