import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import {
  CROP_METADATA,
  isSupportedCrop,
  SUPPORTED_CROPS,
} from '../../core/config/cropMatrix';
import {
  AppText,
  BtnOrangeFull,
  BtnOutline,
  BtnSubtle,
  Col,
  COLORS,
  CropCircleAvatar,
  FONTS,
  FrostedCard,
  GreenTopCell,
  RADIUS,
  Row,
  Screen,
  SPACING,
  StatusBadge,
  type StatusBadgeVariant,
  useLanguage,
  useT,
} from '../../ui';
import type { ClimateSnapshot, FruitSummary, ScanSummary } from '../viewModels';

export type HomeFruitItem =
  | FruitSummary
  | {
      key: string;
      name?: string;
      nameEn?: string;
      nameFil?: string;
      emoji: string;
      varietyCount?: number;
      diseaseCount?: number;
    };

export interface ActiveMonitoringSession {
  id?: string;
  crop?: string;
  title: string;
  badgeLabel?: string;
  subtitle?: string;
  emoji?: string;
}

export interface HomeScreenProps {
  capabilityHeadline?: string;
  capabilityDetail?: string;
  readyModelCount?: number;
  totalModelCount?: number;
  fruits: HomeFruitItem[];
  /** Null until a location is chosen — the app shows no weather it has not fetched. */
  climate?: ClimateSnapshot | null;
  /** Place name if a location is saved even when weather data could not be fetched. */
  savedPlace?: string | null;
  climateLoading?: boolean;
  onSetLocation?: () => void;
  recentScans: ScanSummary[];
  language?: string;
  onToggleLanguage?: () => void;
  onScan: () => void;
  onOpenFruit: (key: string) => void;
  onOpenScan: (id: string) => void;
  onOpenSettings: () => void;
  onOpenClimate: () => void;
  onViewAllScans: () => void;
  onOpenChat?: () => void;
  onOpenMonitoring?: () => void;
  onPickFromGallery?: () => void;
  activeMonitoring?: ActiveMonitoringSession | null;
  style?: StyleProp<ViewStyle>;
}

function scanStatusBadge(
  status: ScanSummary['status'],
  t: ReturnType<typeof useT>,
): { variant: StatusBadgeVariant; label: string } {
  const normalized = status === 'early' ? 'mild' : status;
  switch (normalized) {
    case 'mild':
      return { variant: 'warning', label: t.severityMild };
    case 'moderate':
      return { variant: 'warning', label: t.severityModerate };
    case 'severe':
      return { variant: 'severe', label: t.severitySevere };
    case 'healthy':
      return { variant: 'healthy', label: t.severityHealthy };
    default:
      return { variant: 'offline', label: t.severityUndetermined };
  }
}

function formatUpdatedLabel(value: number | string | null | undefined): string | null {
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

export function HomeScreen(props: HomeScreenProps) {
  const t = useT();
  const contextLanguage = useLanguage();
  const language = props.language ?? contextLanguage ?? 'EN';
  const isFil = language === 'FIL';
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  const recentScans = (props.recentScans ?? []).slice(0, 2);
  const climate = props.climate ?? null;
  const savedPlace = climate?.place ?? props.savedPlace ?? null;
  const isClimateUnavailable =
    climate?.freshness === 'unavailable' || (!climate && Boolean(props.savedPlace));
  const updatedTime = formatUpdatedLabel(climate?.fetchedAt);

  return (
    <Screen testID="home-screen" style={props.style}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Top Green Header Cell */}
        <GreenTopCell
          testID="home-green-top-cell"
          title={t.prototypeGreeting}
          subtitle={t.prototypeTagline}
        />

        {/* 2. Scan a Fruit Card (single full-width orange CTA, zero icons/emojis) */}
        <FrostedCard accentBorder="orange" style={styles.scanCard}>
          <View style={styles.scanTextBlock}>
            <Text accessibilityRole="header" style={styles.scanCardTitle}>
              {t.scanHeadline}
            </Text>
            <Text style={[styles.scanCardSubtitle, styles.justified]}>
              {t.scanBlurb}
            </Text>
          </View>
          <BtnOrangeFull
            testID="home-scan-button"
            label={t.openCamera}
            onPress={props.onScan}
          />
        </FrostedCard>

        {/* 3. Explore Supported Crops (3-column grid with line-art CropCircleAvatars) */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text accessibilityRole="header" style={styles.sectionLabel}>
              {t.cropEncyclopediaTitle}
            </Text>
            <BtnSubtle
              label={t.browseFruits}
              onPress={() => props.onOpenFruit('mango')}
              textColor="#154d2e"
              style={styles.sectionLinkBtn}
              textStyle={styles.sectionLinkText}
            />
          </View>
          <View style={styles.fruitGrid}>
            {SUPPORTED_CROPS.map(cropKey => {
              const meta = CROP_METADATA[cropKey];
              const matched = props.fruits?.find(
                f => f.key.toLowerCase() === cropKey,
              );
              const displayName = isFil
                ? matched?.nameFil ?? meta.nameFil
                : matched?.nameEn ?? meta.nameEn;
              const focusId = `crop-${cropKey}`;

              return (
                <Pressable
                  key={cropKey}
                  accessibilityRole="button"
                  accessibilityLabel={`${displayName} (${meta.scientificName})`}
                  onPress={() => props.onOpenFruit(cropKey)}
                  onFocus={() => setFocusedKey(focusId)}
                  onBlur={() => setFocusedKey(cur => (cur === focusId ? null : cur))}
                  style={({ pressed }) => [
                    styles.fruitCard,
                    pressed && styles.pressed,
                    focusedKey === focusId && styles.focused,
                  ]}
                >
                  <CropCircleAvatar
                    crop={cropKey}
                    size={42}
                    backgroundColor="#eaf4ed"
                  />
                  <Text style={styles.fruitTitle}>{displayName}</Text>
                  <Text style={styles.fruitSubtitle} numberOfLines={1}>
                    {meta.scientificName}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 4. Active Monitoring (plain text card, zero emojis/icon boxes) */}
        {props.activeMonitoring ? (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Text accessibilityRole="header" style={styles.sectionLabel}>
                {isFil ? 'Kasalukuyang Pagsubaybay' : 'Active Monitoring'}
              </Text>
              <BtnSubtle
                label={isFil ? 'Lahat' : 'All sessions'}
                onPress={props.onOpenMonitoring ?? props.onViewAllScans}
                textColor="#154d2e"
                style={styles.sectionLinkBtn}
                textStyle={styles.sectionLinkText}
              />
            </View>
            <FrostedCard
              accentBorder="forest"
              onPress={props.onOpenMonitoring ?? props.onViewAllScans}
              accessibilityRole="button"
              accessibilityLabel={props.activeMonitoring.title}
              style={styles.compactCard}
            >
              <View style={styles.monitoringRow}>
                <View style={styles.flexText}>
                  <Text style={styles.rowTitle} numberOfLines={1}>
                    {props.activeMonitoring.title}
                  </Text>
                  {props.activeMonitoring.subtitle ? (
                    <Text style={styles.rowSubtitle} numberOfLines={2}>
                      {props.activeMonitoring.subtitle}
                    </Text>
                  ) : null}
                </View>
                {props.activeMonitoring.badgeLabel ? (
                  <StatusBadge variant="warning" label={props.activeMonitoring.badgeLabel} />
                ) : null}
              </View>
            </FrostedCard>
          </View>
        ) : null}

        {/* 5. Local Climate & Suitability */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text accessibilityRole="header" style={styles.sectionLabel}>
              {t.climateAndSuitability}
            </Text>
            <BtnSubtle
              label={climate || savedPlace ? (isFil ? 'Palitan' : 'Change') : t.chooseLocation}
              onPress={props.onSetLocation}
              textColor="#154d2e"
              style={styles.sectionLinkBtn}
              textStyle={styles.sectionLinkText}
            />
          </View>

          <FrostedCard
            accentBorder="info"
            surfaceColor="#f0f9ff"
            onPress={!props.climateLoading && climate ? props.onOpenClimate : undefined}
            accessibilityRole={!props.climateLoading && climate ? 'button' : undefined}
            accessibilityLabel={
              !props.climateLoading && climate
                ? `${climate.place}, ${climate.temperatureC ?? ''}°C`
                : undefined
            }
            style={styles.compactCard}
          >
            {props.climateLoading ? (
              <View
                accessibilityRole="progressbar"
                accessibilityLabel={t.fetchingWeather}
                accessibilityState={{ busy: true }}
                accessibilityLiveRegion="polite"
                style={styles.climateLoadingRow}
              >
                <ActivityIndicator size="small" color={COLORS.primary} />
                <AppText variant="secondarySemi" color={COLORS.textSecondary}>
                  {t.fetchingWeather}
                </AppText>
              </View>
            ) : isClimateUnavailable ? (
              <Col gap={SPACING.xs}>
                <Text style={styles.rowTitle}>{savedPlace ?? ''}</Text>
                <AppText variant="secondary" color={COLORS.textSecondary}>
                  {t.climateUnreachable}
                </AppText>
                <BtnOutline
                  label={t.climateAndSuitability}
                  onPress={props.onOpenClimate}
                />
              </Col>
            ) : !climate ? (
              <Col gap={SPACING.sm}>
                <Text style={styles.rowTitle}>{t.setLocation}</Text>
                <AppText variant="secondary" color={COLORS.textSecondary}>
                  {t.setLocationBlurb}
                </AppText>
                <BtnOutline
                  label={t.chooseLocation}
                  onPress={props.onSetLocation}
                />
              </Col>
            ) : (
              <View>
                <View style={styles.climateTopRow}>
                  <View style={styles.flexText}>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {climate.place}
                    </Text>
                    <Text style={styles.rowSubtitle}>
                      {[
                        climate.temperatureC != null ? `${climate.temperatureC}°C` : t.climateUnavailable,
                        climate.humidityPct != null ? `${t.humidity} ${climate.humidityPct}%` : null,
                        climate.rainTodayMm != null ? `${climate.rainTodayMm} mm` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  </View>
                  <StatusBadge
                    variant="healthy"
                    label={climate.freshnessLabel || t.freshnessFresh}
                  />
                </View>
                <View style={styles.climateFooterRow}>
                  <Text style={styles.climateFooterText}>
                    {updatedTime ? t.climateUpdatedAt(updatedTime) : t.freshnessCached}
                  </Text>
                  <Text style={styles.climateFooterText}>{t.homeWeatherAttribution}</Text>
                </View>
              </View>
            )}
          </FrostedCard>
        </View>

        {/* 6. Recent Scans (plain text rows, zero emojis/avatars) */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text accessibilityRole="header" style={styles.sectionLabel}>
              {t.recentScans}
            </Text>
            <BtnSubtle
              label={t.viewAll}
              accessibilityLabel={t.viewAll}
              onPress={props.onViewAllScans}
              textColor="#154d2e"
              style={styles.sectionLinkBtn}
              textStyle={styles.sectionLinkText}
            />
          </View>

          {recentScans.length === 0 ? (
            <FrostedCard style={styles.compactCard}>
              <Col gap={SPACING.xs}>
                <Text style={styles.rowTitle}>{t.noScansYet}</Text>
                <Text style={[styles.emptyCopy, styles.justified]}>{t.noScansYetBlurb}</Text>
              </Col>
            </FrostedCard>
          ) : (
            <Col gap={SPACING.sm}>
              {recentScans.map(scan => {
                const title = isFil
                  ? scan.fruitNameFil || scan.title
                  : scan.fruitNameEn || scan.title;
                const detail =
                  !scan.detail ||
                  scan.detail === 'No disease model' ||
                  scan.detail.includes('no model installed')
                    ? t.scanNoDiseaseModel
                    : scan.detail;
                const badge = scanStatusBadge(scan.status, t);

                return (
                  <FrostedCard
                    key={scan.id}
                    onPress={() => props.onOpenScan(scan.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`${title}, ${detail}, ${scan.timeLabel}`}
                    style={styles.compactCard}
                  >
                    <View style={styles.recentScanRow}>
                      <View style={styles.flexText}>
                        <Text style={styles.rowTitle} numberOfLines={1}>
                          {`${title} · ${detail}`}
                        </Text>
                        <Text style={styles.rowSubtitle}>{scan.timeLabel}</Text>
                      </View>
                      <StatusBadge variant={badge.variant} label={badge.label} />
                    </View>
                  </FrostedCard>
                );
              })}
            </Col>
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  container: {
    padding: 14,
    paddingBottom: SPACING.xl,
    gap: 12,
  },
  scanCard: {
    paddingVertical: 14,
    paddingHorizontal: 15,
  },
  scanTextBlock: {
    marginBottom: 10,
  },
  scanCardTitle: {
    fontSize: 15,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#0f1d14',
  },
  scanCardSubtitle: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    color: '#3f5246',
    lineHeight: 17,
    marginTop: 2,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
    paddingTop: 2,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#3f5246',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionLinkBtn: {
    paddingVertical: 2,
    paddingHorizontal: 6,
    minHeight: 48,
    justifyContent: 'center',
  },
  sectionLinkText: {
    fontSize: 12.5,
    fontWeight: '700',
    fontFamily: FONTS.bold,
  },
  fruitGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  fruitCard: {
    flex: 1,
    minHeight: 92,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(21, 77, 46, 0.14)',
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    shadowColor: '#0f2316',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  fruitTitle: {
    fontSize: 13,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#154d2e',
    textAlign: 'center',
    marginTop: 2,
  },
  fruitSubtitle: {
    fontSize: 10.5,
    fontStyle: 'italic',
    fontFamily: FONTS.regular,
    color: '#3f5246',
    textAlign: 'center',
  },
  compactCard: {
    paddingVertical: 13,
    paddingHorizontal: 15,
  },
  monitoringRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  recentScanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#0f1d14',
  },
  rowSubtitle: {
    fontSize: 11.5,
    fontFamily: FONTS.regular,
    color: '#3f5246',
    marginTop: 2,
    lineHeight: 16,
  },
  climateLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  climateTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  climateFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(3, 105, 161, 0.14)',
  },
  climateFooterText: {
    fontSize: 10.5,
    fontFamily: FONTS.regular,
    color: '#3f5246',
  },
  emptyCopy: {
    fontSize: 12.5,
    fontFamily: FONTS.regular,
    color: '#3f5246',
    lineHeight: 18,
  },
  flexText: {
    flex: 1,
    minWidth: 0,
  },
  justified: {
    textAlign: 'justify',
  },
  pressed: {
    opacity: 0.85,
  },
  focused: {
    borderColor: '#0284c7',
    borderWidth: 2,
  },
  langChip: {
    minHeight: 48,
  },
});
