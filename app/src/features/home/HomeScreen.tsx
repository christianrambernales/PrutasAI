import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import {
  CROP_METADATA,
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
  Header,
  Icon,
  LoadingState,
  RADIUS,
  Row,
  Screen,
  SEVERITY_TOKENS,
  SPACING,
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
  climate: ClimateSnapshot | null;
  /** Place name if a location is saved even when weather data could not be fetched. */
  savedPlace?: string | null;
  climateLoading?: boolean;
  onSetLocation: () => void;
  recentScans: ScanSummary[];
  language: string;
  onToggleLanguage: () => void;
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

function asSupportedCrop(key: string | null | undefined): SupportedCrop | null {
  if (key === 'mango' || key === 'banana' || key === 'papaya') {
    return key;
  }
  return null;
}

function scanBadge(
  status: ScanSummary['status'],
  t: ReturnType<typeof useT>,
): { variant: BadgeVariant; icon: (typeof SEVERITY_TOKENS)['mild']['icon']; label: string } {
  const normalized = status === 'early' ? 'mild' : status;
  const token = SEVERITY_TOKENS[normalized] ?? SEVERITY_TOKENS.undetermined;
  switch (normalized) {
    case 'mild':
      return { variant: 'mild', icon: token.icon, label: t.severityMild };
    case 'moderate':
      return { variant: 'moderate', icon: token.icon, label: t.severityModerate };
    case 'severe':
      return { variant: 'severe', icon: token.icon, label: t.severitySevere };
    case 'healthy':
      return { variant: 'healthy', icon: token.icon, label: t.severityHealthy };
    default:
      return { variant: 'neutral', icon: token.icon, label: t.severityUndetermined };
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
  const isFil = props.language === 'FIL';
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  const recentScans = (props.recentScans ?? []).slice(0, 3);
  const climate = props.climate;
  const savedPlace = climate?.place ?? props.savedPlace ?? null;
  const isClimateUnavailable = climate?.freshness === 'unavailable' || (!climate && Boolean(props.savedPlace));
  const updatedTime = formatUpdatedLabel(climate?.fetchedAt);

  return (
    <Screen testID="home-screen" style={props.style}>
      <Header
        title="PrutasAI"
        right={
          <Row gap={SPACING.xs} align="center">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t.languageLabel}: ${props.language}`}
              onPress={props.onToggleLanguage}
              onFocus={() => setFocusedKey('lang')}
              onBlur={() => setFocusedKey(cur => (cur === 'lang' ? null : cur))}
              style={({ pressed }) => [
                styles.langChip,
                pressed && styles.pressed,
                focusedKey === 'lang' && styles.focused,
              ]}
            >
              <Icon name="globe" size={16} color={COLORS.primary} />
              <AppText variant="secondarySemi" color={COLORS.primary}>
                {props.language}
              </AppText>
            </Pressable>
          </Row>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Col gap={SPACING.md}>
          {/* 1. Primary Scan Action Card first */}
          <Card style={styles.scanCard}>
            <Col gap={SPACING.sm}>
              <Row gap={SPACING.sm} align="center">
                <View style={styles.scanIconBox}>
                  <Icon name="camera" size={24} color={COLORS.surface} />
                </View>
                <Col style={styles.flexText} gap={2}>
                  <AppText variant="heading" accessibilityRole="header">
                    {t.scanHeadline}
                  </AppText>
                  <AppText variant="secondary" color={COLORS.textSecondary}>
                    {t.scanBlurb}
                  </AppText>
                </Col>
              </Row>

              <Row gap={SPACING.sm} wrap>
                <Button
                  label={t.openCamera}
                  variant="primary"
                  icon="camera"
                  onPress={props.onScan}
                  style={styles.ctaButton}
                  testID="home-scan-button"
                />
                <Button
                  label={t.prototypeGalleryAction}
                  variant="secondary"
                  icon="image"
                  onPress={props.onPickFromGallery ?? props.onScan}
                  style={styles.ctaButton}
                />
              </Row>
            </Col>
          </Card>

          {/* 2. Recent Activity (real stored data only, zero fake placeholders) */}
          <Card>
            <Col gap={SPACING.sm}>
              <Row justify="space-between" align="center" gap={SPACING.xs}>
                <AppText variant="heading" accessibilityRole="header">
                  {t.recentScans}
                </AppText>
                <Button
                  label={t.viewAll}
                  variant="ghost"
                  onPress={props.onViewAllScans}
                />
              </Row>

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
                    styles.itemRow,
                    pressed && styles.pressed,
                    focusedKey === 'active-monitoring' && styles.focused,
                  ]}
                >
                  <View style={styles.avatarBox}>
                    <Icon name="monitoring" size={20} color={COLORS.primary} />
                  </View>
                  <Col style={styles.flexText} gap={2}>
                    <Row gap={SPACING.xs} align="center" wrap>
                      <AppText variant="bodySemi" numberOfLines={1} style={styles.flexText}>
                        {props.activeMonitoring.title}
                      </AppText>
                      {props.activeMonitoring.badgeLabel ? (
                        <Badge
                          variant="info"
                          icon="calendar"
                          label={props.activeMonitoring.badgeLabel}
                        />
                      ) : null}
                    </Row>
                    {props.activeMonitoring.subtitle ? (
                      <AppText variant="secondary" color={COLORS.textSecondary} numberOfLines={1}>
                        {props.activeMonitoring.subtitle}
                      </AppText>
                    ) : null}
                  </Col>
                  <Icon name="chevronRight" size={18} color={COLORS.textSecondary} />
                </Pressable>
              ) : null}

              {recentScans.length > 0 ? (
                <Col gap={SPACING.xs}>
                  {recentScans.map(scan => {
                    const crop = asSupportedCrop(scan.fruitKey);
                    const title = isFil
                      ? scan.fruitNameFil || scan.title
                      : scan.fruitNameEn || scan.title;
                    const detail =
                      !scan.detail ||
                      scan.detail === 'No disease model' ||
                      scan.detail.includes('no model installed')
                        ? t.scanNoDiseaseModel
                        : scan.detail;
                    const badge = scanBadge(scan.status, t);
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
                          styles.itemRow,
                          pressed && styles.pressed,
                          focusedKey === focusId && styles.focused,
                        ]}
                      >
                        <View style={styles.avatarBox}>
                          {crop ? (
                            <CropIllustration crop={crop} size={32} />
                          ) : (
                            <Icon name="camera" size={20} color={COLORS.primary} />
                          )}
                        </View>
                        <Col style={styles.flexText} gap={4}>
                          <Row gap={SPACING.xs} align="center" wrap>
                            <AppText variant="bodySemi" numberOfLines={1} style={styles.flexText}>
                              {title}
                            </AppText>
                            <Badge
                              variant={badge.variant}
                              icon={badge.icon}
                              label={badge.label}
                            />
                          </Row>
                          <AppText variant="secondary" color={COLORS.textSecondary} numberOfLines={1}>
                            {detail}
                          </AppText>
                          <AppText variant="secondary" color={COLORS.textLight}>
                            {scan.timeLabel}
                          </AppText>
                        </Col>
                        <Icon name="chevronRight" size={18} color={COLORS.textSecondary} />
                      </Pressable>
                    );
                  })}
                </Col>
              ) : (
                <EmptyState
                  icon="camera"
                  title={t.noScansYet}
                  description={t.noScansYetBlurb}
                />
              )}
            </Col>
          </Card>

          {/* 3. Climate & Suitability Quick Entry */}
          <Card>
            <Col gap={SPACING.sm}>
              <Row justify="space-between" align="center" gap={SPACING.xs}>
                <Row gap={SPACING.xs} align="center" style={styles.flexText}>
                  <Icon name="cloud" size={20} color={COLORS.info} />
                  <AppText variant="heading" accessibilityRole="header" style={styles.flexText}>
                    {t.climateAndSuitability}
                  </AppText>
                </Row>
                <Button
                  label={climate || savedPlace ? t.changeLocation : t.chooseLocation}
                  variant="ghost"
                  onPress={props.onSetLocation}
                />
              </Row>

              {props.climateLoading ? (
                <LoadingState label={t.fetchingWeather} />
              ) : isClimateUnavailable ? (
                <Col gap={SPACING.xs}>
                  <Row gap={SPACING.xs} align="center">
                    <Icon name="wifiOff" size={18} color={COLORS.warning} />
                    <AppText variant="bodySemi">{savedPlace ?? ''}</AppText>
                  </Row>
                  <AppText variant="secondary" color={COLORS.textSecondary}>
                    {t.climateUnreachable}
                  </AppText>
                  <Button
                    label={t.climateAndSuitability}
                    variant="secondary"
                    onPress={props.onOpenClimate}
                  />
                </Col>
              ) : !climate ? (
                <Col gap={SPACING.sm}>
                  <AppText variant="bodySemi">{t.setLocation}</AppText>
                  <AppText variant="secondary" color={COLORS.textSecondary}>
                    {t.setLocationBlurb}
                  </AppText>
                  <Button
                    label={t.chooseLocation}
                    variant="secondary"
                    icon="pin"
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
                  <Row justify="space-between" align="center" gap={SPACING.sm}>
                    <Col style={styles.flexText} gap={2}>
                      <AppText variant="bodySemi">{climate.place}</AppText>
                      <AppText variant="secondary" color={COLORS.textSecondary}>
                        {climate.temperatureC != null
                          ? `${climate.temperatureC}°C`
                          : t.climateUnavailable}
                      </AppText>
                      {updatedTime ? (
                        <AppText variant="secondary" color={COLORS.textLight}>
                          {t.climateUpdatedAt(updatedTime)}
                        </AppText>
                      ) : null}
                      <AppText variant="secondary" color={COLORS.textLight}>
                        {t.homeWeatherAttribution}
                      </AppText>
                    </Col>
                    <Icon name="chevronRight" size={18} color={COLORS.textSecondary} />
                  </Row>
                </Pressable>
              )}
            </Col>
          </Card>

          {/* 4. Crop Encyclopedia Quick Entry (General profiles only, zero variety names) */}
          <Card>
            <Col gap={SPACING.sm}>
              <Row justify="space-between" align="center" gap={SPACING.xs}>
                <AppText variant="heading" accessibilityRole="header">
                  {t.cropEncyclopediaTitle}
                </AppText>
                <Button
                  label={t.browseFruits}
                  variant="ghost"
                  onPress={() => props.onOpenFruit('mango')}
                />
              </Row>

              <Col gap={SPACING.xs}>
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
                        styles.itemRow,
                        pressed && styles.pressed,
                        focusedKey === focusId && styles.focused,
                      ]}
                    >
                      <CropIllustration crop={cropKey} size={40} />
                      <Col style={styles.flexText} gap={2}>
                        <AppText variant="bodySemi">{displayName}</AppText>
                        <AppText variant="secondary" color={COLORS.textSecondary}>
                          {meta.scientificName}
                        </AppText>
                      </Col>
                      <Icon name="chevronRight" size={18} color={COLORS.textSecondary} />
                    </Pressable>
                  );
                })}
              </Col>
            </Col>
          </Card>

          {props.onOpenChat ? (
            <Button
              label={t.homeActionChat}
              variant="secondary"
              icon="chat"
              onPress={props.onOpenChat}
              fullWidth
            />
          ) : null}
        </Col>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  container: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  langChip: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primarySurface,
    borderWidth: 1,
    borderColor: COLORS.leafBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  scanCard: {
    backgroundColor: COLORS.surface,
  },
  scanIconBox: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  ctaButton: {
    flexGrow: 1,
  },
  itemRow: {
    minHeight: 56,
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.fieldParchment,
    borderWidth: 1,
    borderColor: COLORS.leafBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  avatarBox: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  climateBox: {
    minHeight: 56,
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.fieldParchment,
    borderWidth: 1,
    borderColor: COLORS.leafBorder,
  },
  flexText: {
    flex: 1,
  },
  pressed: {
    opacity: 0.86,
  },
  focused: {
    borderColor: COLORS.focus,
    borderWidth: 2,
  },
});
