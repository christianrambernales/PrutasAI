import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {
  CROP_METADATA,
  isSupportedCrop,
  SUPPORTED_CROPS,
  type SupportedCrop,
} from '../../core/config/cropMatrix';
import {
  AppText,
  Badge,
  type BadgeVariant,
  Button,
  Card,
  Col,
  COLORS,
  CropIllustration,
  EmptyState,
  ErrorState,
  Header,
  Icon,
  type IconName,
  LoadingState,
  RADIUS,
  RainfallChartWithTable,
  Row,
  Screen,
  SPACING,
  useLanguage,
  useT,
} from '../../ui';
import type {
  ClimateNormals,
  ClimateSnapshot,
  FruitSummary,
  Suitability,
  Verdict,
} from '../viewModels';

export type ClimateStatus = 'idle' | 'loading' | 'ready' | 'error';
export type ClimateEndpointStatus = 'idle' | 'loading' | 'ready' | 'cached' | 'stale' | 'unavailable' | 'error';

export interface ClimateScreenProps {
  climate?: ClimateSnapshot | null;
  normals?: ClimateNormals | null;
  suitability?: Suitability | null;
  fruits?: FruitSummary[];
  selectedFruitKey?: string;
  status?: ClimateStatus;
  currentStatus?: ClimateEndpointStatus;
  error?: string | null;
  hasLocation?: boolean;
  onSelectFruit?: (key: string) => void;
  onChangeLocation?: () => void;
  onRetry?: () => void;
  onBackHome?: () => void;
  selectedLocation?: string;
  locationName?: string;
  suitabilityHeadline?: string;
  seasonLabel?: string;
  rationale?: string;
  humidity?: string;
  rainfall?: string;
  elevation?: string;
}

function formatUpdatedTimestamp(value: number | string | null | undefined): string | null {
  if (value === null || value === undefined || value === '') return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function verdictBadgeProps(
  verdict: Verdict | undefined,
  t: ReturnType<typeof useT>,
): { variant: BadgeVariant; icon: IconName; label: string } {
  switch (verdict) {
    case 'suitable':
      return { variant: 'healthy', icon: 'check', label: t.evidenceOptimal };
    case 'potentially_suitable':
      return { variant: 'mild', icon: 'info', label: t.evidenceTolerated };
    case 'unsuitable':
      return { variant: 'severe', icon: 'warning', label: t.evidenceOutside };
    default:
      return { variant: 'neutral', icon: 'info', label: t.insufficientData };
  }
}

function freshnessBadgeProps(
  freshness: ClimateSnapshot['freshness'] | undefined,
  label: string | undefined,
  t: ReturnType<typeof useT>,
): { variant: BadgeVariant; icon: IconName; label: string } {
  switch (freshness) {
    case 'live':
      return { variant: 'healthy', icon: 'wifi', label: label || t.freshnessFresh };
    case 'cached':
      return { variant: 'info', icon: 'cloud', label: label || t.freshnessCached };
    case 'stale':
      return { variant: 'warning', icon: 'warning', label: label || t.freshnessStale };
    case 'unavailable':
      return { variant: 'warning', icon: 'wifiOff', label: label || t.freshnessUnavailable };
    default:
      return { variant: 'neutral', icon: 'info', label: label || t.freshnessCached };
  }
}

export function ClimateScreen(props: ClimateScreenProps) {
  const t = useT();
  const language = useLanguage();
  const isFil = language === 'FIL';
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  const {
    climate,
    normals,
    suitability,
    fruits,
    selectedFruitKey = 'mango',
    status = 'idle',
    error,
    hasLocation,
    onSelectFruit,
    onChangeLocation,
    onRetry,
    onBackHome,
  } = props;

  const locationDisplay = climate?.place ?? props.locationName ?? props.selectedLocation ?? null;
  const effectiveHasLocation = hasLocation ?? Boolean(locationDisplay || climate);
  const updatedTime = formatUpdatedTimestamp(
    climate?.fetchedAt ?? suitability?.evidenceFetchedAt,
  );

  const activeCrop: SupportedCrop = isSupportedCrop(selectedFruitKey.toLowerCase())
    ? (selectedFruitKey.toLowerCase() as SupportedCrop)
    : 'mango';

  const cropTabs = (fruits && fruits.length > 0
    ? fruits.filter(f => isSupportedCrop(f.key.toLowerCase()))
    : SUPPORTED_CROPS.map(key => ({
        key,
        nameEn: CROP_METADATA[key].nameEn,
        nameFil: CROP_METADATA[key].nameFil,
      }))
  );

  const freshness = freshnessBadgeProps(climate?.freshness, climate?.freshnessLabel, t);
  const verdictBadge = verdictBadgeProps(suitability?.verdict, t);
  const safeError = error
    ? error.replace(/https?:\/\/\S+/gi, '').replace(/\s+\bat\s*$/i, '').trim() || t.climateUnreachable
    : null;
  const hasAnyMetrics =
    climate != null ||
    props.humidity != null ||
    props.rainfall != null ||
    props.elevation != null;

  return (
    <Screen testID="climate-screen">
      <Header
        title={t.climateAndSuitability}
        onBack={onBackHome}
        backLabel={t.goBack}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {!effectiveHasLocation ? (
          <EmptyState
            icon="pin"
            title={t.noLocationSet}
            description={t.noLocationBlurb}
            actionLabel={onChangeLocation ? t.chooseLocation : undefined}
            onAction={onChangeLocation}
          />
        ) : status === 'loading' && !climate && !suitability ? (
          <LoadingState label={t.fetchingWeather} />
        ) : status === 'error' && !climate && !suitability ? (
          <ErrorState
            title={t.climateUnavailable}
            description={safeError ?? t.climateUnreachable}
            retryLabel={onRetry ? t.retry : undefined}
            onRetry={onRetry}
          />
        ) : (
          <Col gap={SPACING.md}>
            {safeError ? (
              <Col
                gap={SPACING.xs}
                style={styles.warningBanner}
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
              >
                <Row gap={SPACING.xs} align="center">
                  <Icon name="warning" size={16} color={COLORS.warningText} />
                  <AppText variant="secondary" color={COLORS.warningText} style={styles.flexText}>
                    {safeError}
                  </AppText>
                </Row>
                {onRetry ? (
                  <Button
                    label={t.tryAgain}
                    variant="secondary"
                    icon="refresh"
                    onPress={onRetry}
                  />
                ) : null}
              </Col>
            ) : null}

            {/* 1. Selected Location & Timestamp & Attribution */}
            <Card>
              <Col gap={SPACING.sm}>
                <Row justify="space-between" align="center" wrap gap={SPACING.xs}>
                  <Row gap={SPACING.xs} align="center" style={styles.flexText}>
                    <Icon name="pin" size={18} color={COLORS.primary} />
                    <AppText variant="bodySemi" style={styles.flexText}>
                      {locationDisplay ?? t.noLocationSet}
                    </AppText>
                  </Row>
                  {climate ? (
                    <Badge
                      variant={freshness.variant}
                      icon={freshness.icon}
                      label={freshness.label}
                    />
                  ) : null}
                </Row>

                {climate?.coordsLabel ? (
                  <AppText variant="secondary" color={COLORS.textSecondary}>
                    {climate.coordsLabel}
                  </AppText>
                ) : null}

                {updatedTime ? (
                  <AppText variant="secondary" color={COLORS.textSecondary}>
                    {t.climateUpdatedAt(updatedTime)}
                  </AppText>
                ) : null}

                <AppText variant="secondary" color={COLORS.textLight}>
                  {t.homeWeatherAttribution}
                </AppText>

                {onChangeLocation ? (
                  <Button
                    label={t.changeLocation}
                    variant="secondary"
                    icon="pin"
                    onPress={onChangeLocation}
                  />
                ) : null}
              </Col>
            </Card>

            {/* 2. Crop Selector */}
            {onSelectFruit && cropTabs.length > 0 ? (
              <Row gap={SPACING.xs} wrap accessibilityRole="tablist">
                {cropTabs.map(crop => {
                  const key = crop.key.toLowerCase();
                  const selected = key === activeCrop;
                  const label = isFil ? crop.nameFil : crop.nameEn;
                  const focusId = `crop-${key}`;
                  return (
                    <Pressable
                      key={key}
                      accessibilityRole="tab"
                      accessibilityLabel={label}
                      accessibilityState={{ selected }}
                      onPress={() => onSelectFruit(crop.key)}
                      onFocus={() => setFocusedKey(focusId)}
                      onBlur={() => setFocusedKey(cur => (cur === focusId ? null : cur))}
                      style={({ pressed }) => [
                        styles.cropChip,
                        selected && styles.cropChipSelected,
                        pressed && !selected && styles.pressed,
                        focusedKey === focusId && styles.focused,
                      ]}
                    >
                      {isSupportedCrop(key) ? <CropIllustration crop={key} size={22} /> : null}
                      <AppText
                        variant="secondarySemi"
                        color={selected ? COLORS.cardSurface : COLORS.text}
                      >
                        {label}
                      </AppText>
                    </Pressable>
                  );
                })}
              </Row>
            ) : null}

            {/* 3. Suitability Assessment */}
            {suitability || props.suitabilityHeadline ? (
              <Card>
                <Col gap={SPACING.sm}>
                  <Row justify="space-between" align="center" wrap gap={SPACING.xs}>
                    <Row gap={SPACING.xs} align="center" style={styles.flexText}>
                      <CropIllustration crop={activeCrop} size={32} />
                      <AppText variant="heading" style={styles.flexText}>
                        {suitability?.headline ?? props.suitabilityHeadline}
                      </AppText>
                    </Row>
                    <Row gap={SPACING.xs} wrap>
                      <Badge
                        variant={verdictBadge.variant}
                        icon={verdictBadge.icon}
                        label={props.seasonLabel ?? verdictBadge.label}
                      />
                      {suitability?.provisional ? (
                        <Badge variant="sample" label={t.sampleBadge} />
                      ) : null}
                    </Row>
                  </Row>

                  {suitability?.provisional ? (
                    <Row gap={SPACING.xs} align="center" style={styles.warningBanner}>
                      <Icon name="warning" size={16} color={COLORS.warningText} />
                      <AppText variant="secondary" color={COLORS.warningText} style={styles.flexText}>
                        {t.climateProvisionalWarning}
                      </AppText>
                    </Row>
                  ) : null}

                  <AppText variant="body" color={COLORS.textSecondary}>
                    {suitability?.detail ?? props.rationale ?? t.insufficientDataNotice}
                  </AppText>

                  {suitability?.evidence && suitability.evidence.length > 0 ? (
                    <Col gap={SPACING.xs}>
                      {suitability.evidence.map(item => (
                        <Row
                          key={item.label}
                          justify="space-between"
                          align="center"
                          gap={SPACING.xs}
                          style={styles.evidenceRow}
                        >
                          <Col style={styles.flexText} gap={2}>
                            <AppText variant="secondarySemi">{item.label}</AppText>
                            <AppText variant="secondary" color={COLORS.textLight}>
                              {item.rangeLabel}
                            </AppText>
                          </Col>
                          <AppText variant="bodySemi">{item.value}</AppText>
                        </Row>
                      ))}
                    </Col>
                  ) : null}

                  {suitability?.sourceLabel ? (
                    <AppText variant="secondary" color={COLORS.textLight}>
                      {suitability.sourceLabel}
                    </AppText>
                  ) : null}
                </Col>
              </Card>
            ) : null}

            {/* 4. Current Conditions */}
            {hasAnyMetrics ? (
              <Card>
                <Col gap={SPACING.sm}>
                  <AppText variant="heading" accessibilityRole="header">
                    {climate?.condition ?? t.climateAndSuitability}
                  </AppText>
                  <Row gap={SPACING.sm} wrap>
                    {climate ? (
                      <Col style={styles.metricBox} gap={2}>
                        <Icon name="thermometer" size={18} color={COLORS.accent} />
                        <AppText variant="bodySemi">{`${climate.temperatureC}°C`}</AppText>
                        <AppText variant="secondary" color={COLORS.textSecondary}>
                          {climate.feelsLikeLabel}
                        </AppText>
                      </Col>
                    ) : null}
                    <Col style={styles.metricBox} gap={2}>
                      <Icon name="droplet" size={18} color={COLORS.info} />
                      <AppText variant="bodySemi">
                        {props.humidity ??
                          (climate ? `${climate.humidityPct}%` : t.climateMissingElevation)}
                      </AppText>
                      <AppText variant="secondary" color={COLORS.textSecondary}>
                        {isFil ? 'Halumigmig' : 'Humidity'}
                      </AppText>
                    </Col>
                    <Col style={styles.metricBox} gap={2}>
                      <Icon name="cloudRain" size={18} color={COLORS.info} />
                      <AppText variant="bodySemi">
                        {props.rainfall ??
                          (climate ? `${climate.rainTodayMm} mm` : t.climateMissingElevation)}
                      </AppText>
                      <AppText variant="secondary" color={COLORS.textSecondary}>
                        {isFil ? 'Ulan' : 'Rainfall'}
                      </AppText>
                    </Col>
                    <Col style={styles.metricBox} gap={2}>
                      <Icon name="mountain" size={18} color={COLORS.primary} />
                      <AppText variant="bodySemi">
                        {props.elevation ??
                          (climate?.elevationM != null
                            ? `${climate.elevationM} m`
                            : t.climateMissingElevation)}
                      </AppText>
                      <AppText variant="secondary" color={COLORS.textSecondary}>
                        {isFil ? 'Taas' : 'Elevation'}
                      </AppText>
                    </Col>
                  </Row>
                </Col>
              </Card>
            ) : null}

            {/* 5. 12-Month Rainfall Normals (with View as table toggle) */}
            {normals && normals.monthlyRainMm.length === 12 ? (
              <Col gap={SPACING.xs}>
                <RainfallChartWithTable
                  values={normals.monthlyRainMm}
                  title={t.monthlyNormals}
                  isSample={Boolean(suitability?.provisional)}
                  testID="climate-rainfall-chart"
                />
                {normals.fetchedLabel ? (
                  <AppText variant="secondary" color={COLORS.textLight}>
                    {`${normals.fetchedLabel} · ${t.homeWeatherAttribution}`}
                  </AppText>
                ) : null}
              </Col>
            ) : (
              <Card>
                <Col gap={SPACING.xs}>
                  <AppText variant="bodySemi">{t.monthlyNormals}</AppText>
                  <AppText variant="secondary" color={COLORS.textSecondary}>
                    {t.climateUnavailable}
                  </AppText>
                </Col>
              </Card>
            )}

            {onBackHome ? (
              <Button
                label={t.goBack}
                variant="secondary"
                icon="arrowLeft"
                onPress={onBackHome}
                testID="back-to-home-btn"
              />
            ) : null}
          </Col>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  flexText: {
    flex: 1,
  },
  cropChip: {
    minHeight: 48,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.fieldParchment,
    borderWidth: 1,
    borderColor: COLORS.leafBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  cropChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  evidenceRow: {
    paddingVertical: SPACING.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.leafBorder,
  },
  metricBox: {
    minWidth: 130,
    flexGrow: 1,
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.fieldParchment,
    borderWidth: 1,
    borderColor: COLORS.leafBorder,
  },
  pressed: {
    opacity: 0.85,
  },
  warningBanner: {
    backgroundColor: COLORS.warningSurface,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.warning,
  },
  focused: {
    borderColor: COLORS.focus,
    borderWidth: 2,
  },
});
