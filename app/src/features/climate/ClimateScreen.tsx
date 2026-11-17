import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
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
  BtnForestFull,
  BtnOutline,
  BtnSubtle,
  Col,
  COLORS,
  CropCircleAvatar,
  FONTS,
  FrostedCard,
  type FrostedCardAccent,
  GreenTopCell,
  Icon,
  RADIUS,
  RainfallChartWithTable,
  Row,
  Screen,
  SPACING,
  StatusBadge,
  type StatusBadgeVariant,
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
export type ClimateEndpointStatus =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'cached'
  | 'stale'
  | 'unavailable'
  | 'error';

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
): { variant: StatusBadgeVariant; accent: FrostedCardAccent; label: string } {
  switch (verdict) {
    case 'suitable':
      return { variant: 'healthy', accent: 'healthy', label: t.evidenceOptimal };
    case 'potentially_suitable':
      return { variant: 'warning', accent: 'amber', label: t.evidenceTolerated };
    case 'unsuitable':
      return { variant: 'severe', accent: 'severe', label: t.evidenceOutside };
    default:
      return { variant: 'offline', accent: 'forest', label: t.insufficientData };
  }
}

function freshnessBadgeProps(
  freshness: ClimateSnapshot['freshness'] | undefined,
  label: string | undefined,
  t: ReturnType<typeof useT>,
): { variant: StatusBadgeVariant; label: string } {
  switch (freshness) {
    case 'live':
      return { variant: 'healthy', label: label || t.freshnessFresh };
    case 'cached':
      return { variant: 'info', label: label || t.freshnessCached };
    case 'stale':
      return { variant: 'warning', label: label || t.freshnessStale };
    case 'unavailable':
      return { variant: 'warning', label: label || t.freshnessUnavailable };
    default:
      return { variant: 'offline', label: label || t.freshnessCached };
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

  const cropTabs =
    fruits && fruits.length > 0
      ? fruits.filter(f => isSupportedCrop(f.key.toLowerCase()))
      : SUPPORTED_CROPS.map(key => ({
          key,
          nameEn: CROP_METADATA[key].nameEn,
          nameFil: CROP_METADATA[key].nameFil,
        }));

  const freshness = freshnessBadgeProps(climate?.freshness, climate?.freshnessLabel, t);
  const verdictBadge = verdictBadgeProps(suitability?.verdict, t);
  const safeError = error
    ? error.replace(/https?:\/\/\S+/gi, '').replace(/\s+\bat\s*$/i, '').trim() ||
      t.climateUnreachable
    : null;
  const hasAnyMetrics =
    climate != null ||
    props.humidity != null ||
    props.rainfall != null ||
    props.elevation != null;

  return (
    <Screen testID="climate-screen">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <GreenTopCell
          testID="climate-top-cell"
          title={t.climateAndSuitability}
          subtitle={
            effectiveHasLocation
              ? locationDisplay ?? t.homeWeatherAttribution
              : t.homeWeatherAttribution
          }
          badge={
            effectiveHasLocation && climate
              ? { label: freshness.label, variant: freshness.variant }
              : undefined
          }
          rightAction={
            effectiveHasLocation && onChangeLocation ? (
              <BtnSubtle
                label={isFil ? 'Palitan' : 'Change'}
                accessibilityLabel={isFil ? 'Palitan ang lokasyon' : 'Edit location'}
                textColor="#ffffff"
                onPress={onChangeLocation}
                style={styles.topActionBtn}
              />
            ) : !effectiveHasLocation && onBackHome ? (
              <BtnSubtle
                label={t.goBack}
                accessibilityLabel={t.goBack}
                textColor="#ffffff"
                onPress={onBackHome}
                style={styles.topActionBtn}
              />
            ) : undefined
          }
        />

        {!effectiveHasLocation ? (
          <FrostedCard style={styles.card}>
            <Row gap={SPACING.sm} align="center">
              <Icon name="pin" size={20} color="#154d2e" />
              <Text accessibilityRole="header" style={styles.sectionHeader}>
                {t.noLocationSet}
              </Text>
            </Row>
            <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
              {t.noLocationBlurb}
            </AppText>
            {onChangeLocation ? (
              <BtnForestFull
                label={t.chooseLocation}
                icon={<Icon name="pin" size={18} color="#ffffff" />}
                onPress={onChangeLocation}
              />
            ) : null}
          </FrostedCard>
        ) : status === 'loading' && !climate && !suitability ? (
          <FrostedCard style={styles.card}>
            <Row
              gap={SPACING.sm}
              align="center"
              accessibilityRole="progressbar"
              accessibilityLabel={t.fetchingWeather}
              accessibilityState={{ busy: true }}
              accessibilityLiveRegion="polite"
            >
              <ActivityIndicator size="small" color="#154d2e" />
              <AppText variant="bodySemi" color="#154d2e">
                {t.fetchingWeather}
              </AppText>
            </Row>
            <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
              {t.fetchingConditions}
            </AppText>
          </FrostedCard>
        ) : status === 'error' && !climate && !suitability ? (
          <FrostedCard accentBorder="amber" style={styles.card}>
            <Row gap={SPACING.sm} align="center">
              <Icon name="wifiOff" size={20} color="#b45309" />
              <Text
                accessibilityRole="header"
                accessibilityLiveRegion="polite"
                style={styles.errorHeader}
              >
                {t.climateUnavailable}
              </Text>
            </Row>
            <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
              {safeError ?? t.climateUnreachable}
            </AppText>
            {onRetry ? (
              <BtnOutline
                label={t.retry}
                icon={<Icon name="refresh" size={16} color="#154d2e" />}
                onPress={onRetry}
              />
            ) : null}
          </FrostedCard>
        ) : (
          <Col gap={SPACING.md}>
            {safeError ? (
              <FrostedCard accentBorder="amber" style={styles.warningBanner}>
                <View accessibilityRole="alert" accessibilityLiveRegion="polite">
                  <Row gap={SPACING.xs} align="center">
                    <Icon name="warning" size={16} color={COLORS.warningText} />
                    <AppText
                      variant="secondary"
                      color={COLORS.warningText}
                      style={[styles.flexText, styles.justified]}
                    >
                      {safeError}
                    </AppText>
                  </Row>
                </View>
                {onRetry ? (
                  <BtnOutline
                    label={t.tryAgain}
                    icon={<Icon name="refresh" size={16} color="#154d2e" />}
                    onPress={onRetry}
                  />
                ) : null}
              </FrostedCard>
            ) : null}

            {/* 1. Selected Location & Timestamp & Attribution */}
            <FrostedCard style={styles.card}>
              <Row justify="space-between" align="center" wrap gap={SPACING.xs}>
                <Row gap={SPACING.xs} align="center" style={styles.flexText}>
                  <Icon name="pin" size={18} color="#154d2e" />
                  <AppText variant="bodySemi" color="#154d2e" style={styles.flexText}>
                    {locationDisplay ?? t.noLocationSet}
                  </AppText>
                </Row>
                {climate ? (
                  <StatusBadge variant={freshness.variant} label={freshness.label} />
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

              <AppText variant="secondary" color={COLORS.textLight} style={styles.justified}>
                {t.homeWeatherAttribution}
              </AppText>

              {onChangeLocation ? (
                <BtnOutline
                  label={t.changeLocation}
                  icon={<Icon name="pin" size={16} color="#154d2e" />}
                  onPress={onChangeLocation}
                />
              ) : null}
            </FrostedCard>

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
                      {isSupportedCrop(key) ? (
                        <CropCircleAvatar
                          crop={key}
                          size={22}
                          backgroundColor={selected ? '#ffffff' : '#eaf4ed'}
                        />
                      ) : null}
                      <AppText
                        variant="secondarySemi"
                        color={selected ? '#ffffff' : '#154d2e'}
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
              <FrostedCard accentBorder={verdictBadge.accent} style={styles.card}>
                <Row justify="space-between" align="center" wrap gap={SPACING.xs}>
                  <Row gap={SPACING.xs} align="center" style={styles.flexText}>
                    <CropCircleAvatar crop={activeCrop} size={34} />
                    <AppText variant="heading" color="#154d2e" style={styles.flexText}>
                      {suitability?.headline ?? props.suitabilityHeadline}
                    </AppText>
                  </Row>
                  <Row gap={SPACING.xs} wrap>
                    <StatusBadge
                      variant={verdictBadge.variant}
                      label={props.seasonLabel ?? verdictBadge.label}
                    />
                    {suitability?.provisional ? (
                      <StatusBadge variant="sample" label={t.sampleBadge} />
                    ) : null}
                  </Row>
                </Row>

                {suitability?.provisional ? (
                  <Row gap={SPACING.xs} align="center" style={styles.provisionalBanner}>
                    <Icon name="warning" size={16} color={COLORS.warningText} />
                    <AppText
                      variant="secondary"
                      color={COLORS.warningText}
                      style={[styles.flexText, styles.justified]}
                    >
                      {t.climateProvisionalWarning}
                    </AppText>
                  </Row>
                ) : null}

                <AppText variant="body" color={COLORS.textSecondary} style={styles.justified}>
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
                          <AppText variant="secondarySemi" color="#154d2e">
                            {item.label}
                          </AppText>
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
                  <AppText variant="secondary" color={COLORS.textLight} style={styles.justified}>
                    {suitability.sourceLabel}
                  </AppText>
                ) : null}
              </FrostedCard>
            ) : null}

            {/* 4. Current Conditions */}
            {hasAnyMetrics ? (
              <FrostedCard style={styles.card}>
                <Text accessibilityRole="header" style={styles.sectionHeader}>
                  {climate?.condition ?? t.climateAndSuitability}
                </Text>
                <View style={styles.metricsGrid}>
                  {climate ? (
                    <View style={styles.metricItem}>
                      <Icon name="thermometer" size={18} color={COLORS.accent} />
                      <Text style={styles.metricValue}>{`${climate.temperatureC}°C`}</Text>
                      <Text style={styles.metricLabel} numberOfLines={1}>
                        {climate.feelsLikeLabel}
                      </Text>
                    </View>
                  ) : null}
                  <View style={styles.metricItem}>
                    <Icon name="droplet" size={18} color={COLORS.info} />
                    <Text style={styles.metricValue}>
                      {props.humidity ??
                        (climate ? `${climate.humidityPct}%` : t.climateMissingElevation)}
                    </Text>
                    <Text style={styles.metricLabel} numberOfLines={1}>
                      {t.humidity}
                    </Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Icon name="cloudRain" size={18} color={COLORS.info} />
                    <Text style={styles.metricValue}>
                      {props.rainfall ??
                        (climate ? `${climate.rainTodayMm} mm` : t.climateMissingElevation)}
                    </Text>
                    <Text style={styles.metricLabel} numberOfLines={1}>
                      {t.climateRainfallLabel}
                    </Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Icon name="mountain" size={18} color="#154d2e" />
                    <Text style={styles.metricValue}>
                      {props.elevation ??
                        (climate?.elevationM != null
                          ? `${climate.elevationM} m`
                          : t.climateMissingElevation)}
                    </Text>
                    <Text style={styles.metricLabel} numberOfLines={1}>
                      {t.elevation}
                    </Text>
                  </View>
                </View>
              </FrostedCard>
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
                  <AppText variant="secondary" color={COLORS.textLight} style={styles.justified}>
                    {`${normals.fetchedLabel} · ${t.homeWeatherAttribution}`}
                  </AppText>
                ) : null}
              </Col>
            ) : (
              <FrostedCard style={styles.card}>
                <AppText variant="bodySemi" color="#154d2e">
                  {t.monthlyNormals}
                </AppText>
                <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
                  {t.climateUnavailable}
                </AppText>
              </FrostedCard>
            )}

            {onBackHome ? (
              <BtnForestFull
                label={t.goBack}
                icon={<Icon name="arrowLeft" size={18} color="#ffffff" />}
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
    backgroundColor: '#f1f5f3',
  },
  container: {
    flexGrow: 1,
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: 12,
  },
  topActionBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    paddingHorizontal: 10,
    minHeight: 48,
    justifyContent: 'center',
  },
  card: {
    gap: 10,
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#154d2e',
  },
  errorHeader: {
    fontSize: 15,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#b45309',
  },
  flexText: {
    flex: 1,
  },
  justified: {
    textAlign: 'justify',
  },
  cropChip: {
    minHeight: 48,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1fae5',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  cropChipSelected: {
    backgroundColor: '#154d2e',
    borderColor: '#154d2e',
  },
  evidenceRow: {
    paddingVertical: SPACING.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2ece6',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metricItem: {
    minWidth: 120,
    flex: 1,
    backgroundColor: '#f8faf9',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2ece6',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#154d2e',
  },
  metricLabel: {
    fontSize: 11,
    fontFamily: FONTS.regular,
    color: '#475569',
  },
  pressed: {
    opacity: 0.85,
  },
  warningBanner: {
    backgroundColor: COLORS.warningSurface,
    gap: 8,
  },
  provisionalBanner: {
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
