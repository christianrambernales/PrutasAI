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
import { LinearGradient } from 'expo-linear-gradient';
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
  Icon,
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

  const recentScans = (props.recentScans ?? []).slice(0, 3);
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
        {/* 1. Top Greeting Header */}
        <GreenTopCell
          testID="home-green-top-cell"
          badge={{
            label: t.prototypeLocalOffline,
            variant: 'offline',
          }}
          title={t.prototypeGreeting}
          subtitle={t.prototypeTagline}
          rightAction={
            props.onToggleLanguage ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t.languageLabel}: ${language}`}
                onPress={props.onToggleLanguage}
                onFocus={() => setFocusedKey('lang')}
                onBlur={() => setFocusedKey(cur => (cur === 'lang' ? null : cur))}
                style={({ pressed }) => [
                  styles.langChip,
                  pressed && styles.pressed,
                  focusedKey === 'lang' && styles.focused,
                ]}
              >
                <Icon name="globe" size={16} color="#ffffff" />
                <AppText variant="secondarySemi" color="#ffffff">
                  {language}
                </AppText>
              </Pressable>
            ) : undefined
          }
        />

        {/* 2. Primary Scan Action Card */}
        <FrostedCard style={styles.primaryActionCard}>
          <View style={styles.primaryCardHeader}>
            <LinearGradient
              colors={['#c2410c', '#ea580c']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.cameraIconCircle}
            >
              <Icon name="camera" size={24} color="#ffffff" />
            </LinearGradient>
            <View style={styles.primaryCardText}>
              <Text accessibilityRole="header" style={styles.primaryCardTitle}>
                {t.scanHeadline}
              </Text>
              <Text style={[styles.primaryCardSubtitle, styles.justified]}>
                {t.scanBlurb}
              </Text>
            </View>
          </View>
          <View style={styles.actionButtonGroup}>
            <BtnOrangeFull
              testID="home-scan-button"
              label={t.openCamera}
              icon={<Icon name="camera" size={18} color="#ffffff" />}
              onPress={props.onScan}
              style={styles.actionButton}
            />
            <BtnOutline
              label={t.prototypeGalleryAction}
              icon={<Icon name="image" size={18} color="#154d2e" />}
              onPress={props.onPickFromGallery ?? props.onScan}
              style={styles.actionButton}
            />
          </View>
        </FrostedCard>

        {/* 3. Recent Activity (real stored data only, zero fake placeholders) */}
        <FrostedCard>
          <View style={styles.cardHeaderRow}>
            <Text accessibilityRole="header" style={styles.cardSectionTitle}>
              {t.recentScans}
            </Text>
            <BtnSubtle
              label={t.viewAll}
              accessibilityLabel={t.viewAll}
              onPress={props.onViewAllScans}
              textColor="#154d2e"
              style={styles.cardSubtleAction}
            />
          </View>

          {props.activeMonitoring ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={props.activeMonitoring.title}
              onPress={props.onOpenMonitoring ?? props.onViewAllScans}
              onFocus={() => setFocusedKey('active-monitoring')}
              onBlur={() =>
                setFocusedKey(cur => (cur === 'active-monitoring' ? null : cur))
              }
              style={({ pressed }) => [
                styles.monitoringItem,
                pressed && styles.pressed,
                focusedKey === 'active-monitoring' && styles.focused,
              ]}
            >
              <View style={styles.monitoringAvatar}>
                <Icon name="monitoring" size={20} color="#154d2e" />
              </View>
              <View style={styles.itemContent}>
                <View style={styles.itemTitleRow}>
                  <Text style={styles.itemTitle} numberOfLines={1}>
                    {props.activeMonitoring.title}
                  </Text>
                  {props.activeMonitoring.badgeLabel ? (
                    <StatusBadge variant="info" label={props.activeMonitoring.badgeLabel} />
                  ) : null}
                </View>
                {props.activeMonitoring.subtitle ? (
                  <Text style={[styles.itemSubtitle, styles.justified]} numberOfLines={2}>
                    {props.activeMonitoring.subtitle}
                  </Text>
                ) : null}
              </View>
              <Icon name="chevronRight" size={18} color="#4f6356" />
            </Pressable>
          ) : null}

          {recentScans.length > 0 ? (
            <Col gap={SPACING.xs}>
              {recentScans.map(scan => {
                const crop =
                  scan.fruitKey && isSupportedCrop(scan.fruitKey) ? scan.fruitKey : 'unknown';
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
                const focusId = `scan-${scan.id}`;

                return (
                  <Pressable
                    key={scan.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${title}, ${detail}, ${scan.timeLabel}`}
                    onPress={() => props.onOpenScan(scan.id)}
                    onFocus={() => setFocusedKey(focusId)}
                    onBlur={() => setFocusedKey(cur => (cur === focusId ? null : cur))}
                    style={({ pressed }) => [
                      styles.scanItem,
                      pressed && styles.pressed,
                      focusedKey === focusId && styles.focused,
                    ]}
                  >
                    <CropCircleAvatar crop={crop} size={40} backgroundColor="#eaf4ed" />
                    <View style={styles.itemContent}>
                      <View style={styles.itemTitleRow}>
                        <Text style={styles.itemTitle} numberOfLines={1}>
                          {title}
                        </Text>
                        <StatusBadge variant={badge.variant} label={badge.label} />
                      </View>
                      <Text style={[styles.itemSubtitle, styles.justified]} numberOfLines={1}>
                        {detail}
                      </Text>
                      <Text style={styles.itemDate}>{scan.timeLabel}</Text>
                    </View>
                    <Icon name="chevronRight" size={18} color="#4f6356" />
                  </Pressable>
                );
              })}
            </Col>
          ) : (
            <View style={styles.emptyScansBox}>
              <View style={styles.emptyIconCircle}>
                <Icon name="camera" size={20} color="#154d2e" />
              </View>
              <AppText variant="bodySemi" color={COLORS.text}>
                {t.noScansYet}
              </AppText>
              <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
                {t.noScansYetBlurb}
              </AppText>
            </View>
          )}
        </FrostedCard>

        {/* 4. Explore Supported Crops (General profiles only, zero varieties, zero emojis) */}
        <View style={styles.cropsSection}>
          <View style={styles.cropsHeaderRow}>
            <Text accessibilityRole="header" style={styles.cardSectionTitle}>
              {t.cropEncyclopediaTitle}
            </Text>
            <BtnSubtle
              label={t.browseFruits}
              onPress={() => props.onOpenFruit('mango')}
              textColor="#154d2e"
              style={styles.cardSubtleAction}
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
                    size={44}
                    backgroundColor="#eaf4ed"
                  />
                  <Text style={styles.fruitTitle}>{displayName}</Text>
                  <Text style={styles.fruitSubtitle}>{meta.scientificName}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 5. Compact Climate & Suitability Snapshot */}
        <FrostedCard accentBorder="info">
          <View style={styles.climateHeaderRow}>
            <Row gap={SPACING.xs} align="center" style={styles.flexText}>
              <Icon name="cloud" size={18} color={COLORS.info} />
              <Text accessibilityRole="header" style={styles.cardSectionTitle}>
                {t.climateAndSuitability}
              </Text>
            </Row>
            <BtnSubtle
              label={climate || savedPlace ? t.changeLocation : t.chooseLocation}
              onPress={props.onSetLocation}
              textColor="#154d2e"
              style={styles.cardSubtleAction}
            />
          </View>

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
              <Row gap={SPACING.xs} align="center">
                <Icon name="wifiOff" size={18} color={COLORS.warning} />
                <AppText variant="bodySemi">{savedPlace ?? ''}</AppText>
              </Row>
              <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
                {t.climateUnreachable}
              </AppText>
              <BtnOutline
                label={t.climateAndSuitability}
                onPress={props.onOpenClimate}
              />
            </Col>
          ) : !climate ? (
            <Col gap={SPACING.sm}>
              <AppText variant="bodySemi">{t.setLocation}</AppText>
              <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
                {t.setLocationBlurb}
              </AppText>
              <BtnOutline
                label={t.chooseLocation}
                icon={<Icon name="pin" size={18} color="#154d2e" />}
                onPress={props.onSetLocation}
              />
            </Col>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${climate.place}, ${climate.temperatureC ?? ''}°C`}
              onPress={props.onOpenClimate}
              onFocus={() => setFocusedKey('climate')}
              onBlur={() => setFocusedKey(cur => (cur === 'climate' ? null : cur))}
              style={({ pressed }) => [
                styles.climateBox,
                pressed && styles.pressed,
                focusedKey === 'climate' && styles.focused,
              ]}
            >
              <View style={styles.climateBodyRow}>
                <View style={styles.flexText}>
                  <View style={styles.climateLocationRow}>
                    <Icon name="pin" size={14} color="#154d2e" />
                    <Text style={styles.climateLocationText}>{climate.place}</Text>
                  </View>
                  <Text style={styles.climateTempText}>
                    {climate.temperatureC != null
                      ? `${climate.temperatureC}°C`
                      : t.climateUnavailable}
                  </Text>
                  {updatedTime ? (
                    <Text style={styles.climateSubText}>
                      {t.climateUpdatedAt(updatedTime)}
                    </Text>
                  ) : null}
                  <Text style={[styles.climateSubText, styles.justified]}>
                    {t.homeWeatherAttribution}
                  </Text>
                </View>
                <Icon name="chevronRight" size={18} color="#4f6356" />
              </View>
            </Pressable>
          )}
        </FrostedCard>

        {/* 6. Assistant Quick Entry */}
        {props.onOpenChat ? (
          <BtnOutline
            label={t.homeActionChat}
            icon={<Icon name="chat" size={18} color="#154d2e" />}
            onPress={props.onOpenChat}
          />
        ) : null}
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
    gap: 14,
  },
  langChip: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryActionCard: {
    borderWidth: 1.5,
    borderColor: 'rgba(194, 65, 12, 0.25)',
  },
  primaryCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  cameraIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#c2410c',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 4,
    flexShrink: 0,
  },
  primaryCardText: {
    flex: 1,
  },
  primaryCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#0f1d14',
  },
  primaryCardSubtitle: {
    fontSize: 13,
    fontFamily: FONTS.regular,
    color: '#3f5246',
    lineHeight: 18,
    marginTop: 2,
  },
  actionButtonGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  actionButton: {
    flex: 1,
    flexBasis: 135,
    width: undefined,
    minHeight: 48,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  cardSectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#154d2e',
    flexShrink: 1,
  },
  cardSubtleAction: {
    minHeight: 48,
    paddingHorizontal: 8,
  },
  monitoringItem: {
    backgroundColor: '#f8faf9',
    borderWidth: 1,
    borderColor: 'rgba(21, 77, 46, 0.12)',
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  monitoringAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#eaf4ed',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  scanItem: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(21, 77, 46, 0.12)',
    borderRadius: 12,
    padding: 10,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  itemContent: {
    flex: 1,
    minWidth: 0,
  },
  itemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#0f1d14',
    flexShrink: 1,
  },
  itemSubtitle: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    color: '#3f5246',
    marginTop: 2,
  },
  itemDate: {
    fontSize: 11,
    color: '#4f6356',
    fontFamily: FONTS.medium,
    marginTop: 2,
  },
  emptyScansBox: {
    backgroundColor: '#f8faf9',
    borderWidth: 1,
    borderColor: 'rgba(21, 77, 46, 0.1)',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    gap: 6,
  },
  emptyIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#eaf4ed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cropsSection: {
    marginTop: 2,
  },
  cropsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  fruitGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  fruitCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(21, 77, 46, 0.14)',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    minHeight: 100,
    shadowColor: 'rgba(15, 35, 22, 0.04)',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 1,
  },
  fruitTitle: {
    fontSize: 14,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#154d2e',
    textAlign: 'center',
    marginTop: 6,
  },
  fruitSubtitle: {
    fontSize: 11,
    fontFamily: FONTS.regular,
    fontStyle: 'italic',
    color: '#4f6356',
    textAlign: 'center',
    marginTop: 2,
  },
  climateHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  climateLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  climateBox: {
    backgroundColor: '#f8faf9',
    borderWidth: 1,
    borderColor: 'rgba(21, 77, 46, 0.12)',
    borderRadius: 12,
    padding: 12,
    minHeight: 56,
  },
  climateLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  climateLocationText: {
    fontSize: 14,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#0f1d14',
    flexShrink: 1,
  },
  climateBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  climateTempText: {
    fontSize: 22,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#154d2e',
    marginTop: 2,
  },
  climateSubText: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    color: '#3f5246',
    marginTop: 2,
  },
  flexText: {
    flex: 1,
  },
  justified: {
    textAlign: 'justify',
  },
  pressed: {
    opacity: 0.86,
  },
  focused: {
    borderColor: COLORS.focus,
    borderWidth: 2,
  },
});
