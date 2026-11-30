import React, { useEffect, useState } from 'react';
import {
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
  DISEASE_METADATA,
  getSupportedClassesForCrop,
  isSupportedCrop,
  SUPPORTED_CROPS,
  type DiseaseClassKey,
  type SupportedCrop,
} from '../../core/config/cropMatrix';
import {
  AppText,
  BtnForestFull,
  BtnOrangeFull,
  BtnSubtle,
  Col,
  COLORS,
  ContentSwapView,
  CropCircleAvatar,
  FONTS,
  FrostedCard,
  GreenTopCell,
  Icon,
  Row,
  ScalePressable,
  Screen,
  SPACING,
  StatusBadge,
  useLanguage,
  useT,
} from '../../ui';
import type { DiseaseSummary, FruitSummary, Source, VarietySummary } from '../viewModels';

export interface CropRequirement {
  label: string;
  value: string;
  icon: 'thermometer' | 'cloudRain' | 'mountain';
}

export interface VarietyInfoScreenProps {
  fruit?: FruitSummary | null;
  modelVarieties?: VarietySummary[];
  informationOnly?: VarietySummary[];
  diseases?: DiseaseSummary[];
  requirements?: CropRequirement[];
  requirementsVerified?: boolean;
  sources?: Source[];
  expandedVarietyKey?: string | null;
  onOpenVariety?: (key: string) => void;
  onBack?: () => void;
  selectedCrop?: SupportedCrop | string;
  onSelectCrop?: (crop: SupportedCrop | string) => void;
  onScanCrop?: () => void;
  onBackHome?: () => void;
  style?: StyleProp<ViewStyle>;
}

interface CropGeneralProfile {
  key: SupportedCrop;
  scientificName: string;
  tempRange: string;
  rainfallRange: string;
  elevationRange: string;
  soilPhRange: string;
}

const GENERAL_CROP_PROFILES: Record<SupportedCrop, CropGeneralProfile> = {
  mango: {
    key: 'mango',
    scientificName: 'Mangifera indica',
    tempRange: '24–32 °C',
    rainfallRange: '1,000–2,000 mm',
    elevationRange: '0–600 m',
    soilPhRange: '5.5–7.5',
  },
  banana: {
    key: 'banana',
    scientificName: 'Musa acuminata / Musa balbisiana',
    tempRange: '26–30 °C',
    rainfallRange: '1,800–2,500 mm',
    elevationRange: '0–1,000 m',
    soilPhRange: '5.5–7.0',
  },
  papaya: {
    key: 'papaya',
    scientificName: 'Carica papaya',
    tempRange: '24–32 °C',
    rainfallRange: '1,200–1,800 mm',
    elevationRange: '0–500 m',
    soilPhRange: '6.0–6.8',
  },
};

function diseaseDescription(
  disease: DiseaseClassKey,
  t: ReturnType<typeof useT>,
): { name: string; cause: string; prevention: string } {
  switch (disease) {
    case 'anthracnose':
      return {
        name: t.diseaseAnthracnose,
        cause: t.diseaseAnthracnoseCause,
        prevention: t.diseaseAnthracnosePrevention,
      };
    case 'black_spot':
      return {
        name: t.diseaseBlackSpot,
        cause: t.diseaseBlackSpotCause,
        prevention: t.diseaseBlackSpotPrevention,
      };
    case 'ring_spot':
      return {
        name: t.diseaseRingSpot,
        cause: t.diseaseRingSpotCause,
        prevention: t.diseaseRingSpotPrevention,
      };
    case 'scab':
      return {
        name: t.diseaseScab,
        cause: t.diseaseScabCause,
        prevention: t.diseaseScabPrevention,
      };
    case 'fruit_rot':
      return {
        name: t.diseaseFruitRot,
        cause: t.diseaseFruitRotCause,
        prevention: t.diseaseFruitRotPrevention,
      };
    case 'stem_end_rot':
      return {
        name: t.diseaseStemEndRot,
        cause: t.diseaseStemEndRotCause,
        prevention: t.diseaseStemEndRotPrevention,
      };
    case 'healthy':
      return {
        name: t.diseaseHealthy,
        cause: t.resultHealthyBody,
        prevention: t.resultHealthyPreventiveCare,
      };
  }
}

export function VarietyInfoScreen(props: VarietyInfoScreenProps) {
  const t = useT();
  const language = useLanguage();
  const isFil = language === 'FIL';

  const {
    fruit,
    diseases = [],
    requirements,
    requirementsVerified = false,
    sources = [],
    onBack,
    selectedCrop,
    onSelectCrop,
    onScanCrop,
    onBackHome,
    style,
  } = props;

  const requestedKey = (selectedCrop ?? fruit?.key ?? '').toLowerCase();
  const hasMissingCrop = fruit === null && !isSupportedCrop(requestedKey);

  const [activeCrop, setActiveCrop] = useState<SupportedCrop>(
    isSupportedCrop(requestedKey) ? requestedKey : 'mango',
  );
  const [focusedTab, setFocusedTab] = useState<SupportedCrop | null>(null);

  useEffect(() => {
    const next = (selectedCrop ?? fruit?.key ?? '').toLowerCase();
    if (isSupportedCrop(next)) {
      setActiveCrop(next);
    }
  }, [selectedCrop, fruit?.key]);

  const handleBack = onBack ?? onBackHome;

  if (hasMissingCrop) {
    return (
      <Screen testID="crop-encyclopedia-screen" style={style}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <GreenTopCell
            testID="variety-info-top-cell"
            title={t.cropEncyclopediaTitle}
            rightAction={
              handleBack ? (
                <BtnSubtle
                  onDark
                  icon={<Icon name="chevronLeft" size={14} color="#ffffff" />}
                  label={t.goBack}
                  accessibilityLabel={t.goBack}
                  onPress={handleBack}
                />
              ) : undefined
            }
          />
          <FrostedCard style={styles.card}>
            <Text accessibilityRole="header" style={styles.sectionHeader}>
              {t.unknownFruit}
            </Text>
            <AppText variant="secondary" color={COLORS.textSecondary}>
              {t.cropEncyclopediaNoVarietiesNotice}
            </AppText>
            {handleBack ? (
              <BtnForestFull
                label={t.goBack}
                accessibilityLabel={t.goBack}
                onPress={handleBack}
              />
            ) : null}
          </FrostedCard>
        </ScrollView>
      </Screen>
    );
  }

  const meta = CROP_METADATA[activeCrop];
  const profile = GENERAL_CROP_PROFILES[activeCrop];
  const cropName = isFil ? meta.nameFil : meta.nameEn;

  const handleTabPress = (crop: SupportedCrop) => {
    setActiveCrop(crop);
    onSelectCrop?.(crop);
  };

  const inScopeDiseases = getSupportedClassesForCrop(activeCrop).filter(
    cls => cls !== 'healthy',
  );
  const matchingDbDiseases = !fruit || fruit.key.toLowerCase() === activeCrop ? diseases : [];

  const displayRequirements: Array<{
    label: string;
    value: string;
    icon: 'thermometer' | 'cloudRain' | 'mountain' | 'leaf';
  }> =
    requirements && requirements.length > 0
      ? requirements
      : [
          { label: t.meanAnnualTemperature, value: profile.tempRange, icon: 'thermometer' },
          { label: t.annualTotal, value: profile.rainfallRange, icon: 'cloudRain' },
          { label: t.elevation, value: profile.elevationRange, icon: 'mountain' },
          { label: 'pH', value: profile.soilPhRange, icon: 'leaf' },
        ];

  return (
    <Screen testID="crop-encyclopedia-screen" style={style}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <GreenTopCell
          testID="variety-info-top-cell"
          title={t.cropEncyclopediaTitle}
          subtitle={`${cropName} (${profile.scientificName})`}
          rightAction={
            handleBack ? (
              <BtnSubtle
                onDark
                icon={<Icon name="chevronLeft" size={14} color="#ffffff" />}
                label={t.goBack}
                accessibilityLabel={t.goBack}
                onPress={handleBack}
              />
            ) : undefined
          }
        />

        {/* General-crop only disclosure */}
        <FrostedCard accentBorder="info">
          <AppText variant="secondary" color="#0369a1" style={styles.justified}>
            {t.cropEncyclopediaNoVarietiesNotice}
          </AppText>
        </FrostedCard>

        {/* General crop selector tabs (Mango, Banana, Papaya only — no varieties) */}
        <View style={styles.tabsRow} accessibilityRole="tablist">
          {SUPPORTED_CROPS.map(crop => {
            const cropMeta = CROP_METADATA[crop];
            const label = isFil ? cropMeta.nameFil : cropMeta.nameEn;
            const selected = crop === activeCrop;
            const focused = focusedTab === crop;
            return (
              <ScalePressable
                key={crop}
                scaleTo={0.95}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected }}
                onPress={() => handleTabPress(crop)}
                onFocus={() => setFocusedTab(crop)}
                onBlur={() => setFocusedTab(cur => (cur === crop ? null : cur))}
                style={[
                  styles.tabBtn,
                  selected ? styles.tabBtnActive : styles.tabBtnInactive,
                  focused && styles.tabBtnFocused,
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    selected ? styles.tabTextActive : styles.tabTextInactive,
                  ]}
                >
                  {label}
                </Text>
              </ScalePressable>
            );
          })}
        </View>

        <ContentSwapView swapKey={activeCrop} style={{ gap: 12 }}>
        {/* Crop Summary & Growing Conditions (single card matching prototype) */}
        <FrostedCard accentBorder="forest" style={styles.card}>
          <Row align="center" gap={12}>
            <CropCircleAvatar crop={activeCrop} size={44} backgroundColor="#eaf4ed" />
            <Col style={styles.flexText} gap={2}>
              <AppText variant="heading" accessibilityRole="header" color="#154d2e">
                {cropName}
              </AppText>
              <AppText variant="secondary" color={COLORS.textSecondary} style={styles.italic}>
                {profile.scientificName}
              </AppText>
            </Col>
          </Row>

          <View style={styles.cardDivider} />

          <View style={styles.headerWithBadge}>
            <Text accessibilityRole="header" style={styles.sectionHeader}>
              {t.growingConditions}
            </Text>
            {!requirementsVerified ? (
              <StatusBadge variant="sample" label={t.sampleBadge} />
            ) : null}
          </View>

          <View style={styles.thresholdGrid}>
            {displayRequirements.map(req => (
              <View key={req.label} style={styles.thresholdTile}>
                <Text style={styles.thresholdLabel}>
                  {req.label}
                </Text>
                <Text style={styles.thresholdValue}>{req.value}</Text>
              </View>
            ))}
          </View>
        </FrostedCard>

        {/* In-scope diseases from cropMatrix.ts + local DB */}
        <Col gap={8} accessibilityRole="list">
          <Text accessibilityRole="header" style={styles.sectionCaps}>
            {t.diseases}
          </Text>
          {inScopeDiseases.map(cls => {
            const dbEntry = matchingDbDiseases.find(
              d =>
                d.key.toLowerCase() === cls ||
                d.nameEn.toLowerCase().includes(cls.replace('_', ' ')),
            );
            const copy = diseaseDescription(cls, t);
            const metaEntry = DISEASE_METADATA[cls];
            const title = dbEntry
              ? isFil
                ? dbEntry.nameFil
                : dbEntry.nameEn
              : copy.name;
            const desc = dbEntry
              ? (isFil ? dbEntry.descriptionFil : dbEntry.descriptionEn) ||
                dbEntry.descriptionEn ||
                copy.cause
              : copy.cause;
            const isAwareness = metaEntry.template === 'awareness';

            return (
              <FrostedCard
                key={cls}
                accentBorder={isAwareness ? 'info' : 'orange'}
                style={styles.diseaseCard}
              >
                <Row justify="space-between" align="center" wrap gap={SPACING.xs}>
                  <Text style={styles.diseaseTitle}>{title}</Text>
                  {isAwareness ? (
                    <StatusBadge variant="info" label={t.severityAwareness} />
                  ) : null}
                </Row>
                <AppText variant="secondary" color={COLORS.textSecondary}>
                  {desc}
                </AppText>
                <AppText variant="secondary" color={COLORS.text}>
                  {`${t.resultPreventionLabel}: ${copy.prevention}`}
                </AppText>
                {dbEntry?.source ? (
                  <AppText variant="secondary" color={COLORS.textLight}>
                    {`${t.chatSourceCitation}: ${[
                      dbEntry.source.citation,
                      dbEntry.source.detail,
                      dbEntry.source.retrievedLabel,
                    ]
                      .filter(Boolean)
                      .join(', ')}`}
                  </AppText>
                ) : null}
              </FrostedCard>
            );
          })}
        </Col>

        {/* Real local DB sources only — never fabricated */}
        {sources.length > 0 ? (
          <FrostedCard style={styles.card}>
            <Text accessibilityRole="header" style={styles.sectionHeader}>
              {t.sources}
            </Text>
            <Col gap={SPACING.sm}>
              {sources.map((src, index) => (
                <Col key={`${src.citation}-${index}`} gap={2} style={styles.sourceBox}>
                  <AppText variant="secondarySemi" color="#154d2e">
                    {src.citation}
                  </AppText>
                  {src.detail ? (
                    <AppText variant="secondary" color={COLORS.textSecondary}>
                      {src.detail}
                    </AppText>
                  ) : null}
                  {src.retrievedLabel ? (
                    <AppText variant="secondary" color={COLORS.textLight}>
                      {src.retrievedLabel}
                    </AppText>
                  ) : null}
                </Col>
              ))}
            </Col>
          </FrostedCard>
        ) : null}
        </ContentSwapView>

        {onScanCrop ? (
          <BtnOrangeFull
            label={t.scanHeadline}
            onPress={onScanCrop}
          />
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: '#f1f5f3',
  },
  content: {
    flexGrow: 1,
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: 12,
  },
  flexText: {
    flex: 1,
  },
  italic: {
    fontStyle: 'italic',
  },
  cardDivider: {
    height: 1,
    backgroundColor: 'rgba(21, 77, 46, 0.1)',
    marginVertical: 2,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
  },
  tabBtnActive: {
    backgroundColor: '#154d2e',
    borderColor: '#154d2e',
  },
  tabBtnInactive: {
    backgroundColor: '#ffffff',
    borderColor: 'rgba(21, 77, 46, 0.2)',
  },
  tabBtnPressed: {
    opacity: 0.85,
  },
  tabBtnFocused: {
    borderColor: COLORS.focus,
    borderWidth: 2,
  },
  tabText: {
    fontSize: 13,
    fontFamily: FONTS.semiBold,
  },
  tabTextActive: {
    color: '#ffffff',
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
  },
  tabTextInactive: {
    color: '#334155',
    fontWeight: '600',
  },
  card: {
    gap: 10,
  },
  headerWithBadge: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  sectionCaps: {
    fontSize: 12,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#3f5246',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    paddingHorizontal: 2,
    marginTop: 2,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#154d2e',
  },
  thresholdGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  thresholdTile: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: '#f8faf9',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#e2ece6',
    gap: 4,
  },
  thresholdLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    fontFamily: FONTS.bold,
    color: '#154d2e',
    lineHeight: 15,
  },
  thresholdValue: {
    fontSize: 13.5,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#0f1d14',
  },
  diseaseCard: {
    gap: 6,
  },
  diseaseTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#0f1d14',
    flex: 1,
  },
  sourceBox: {
    paddingTop: SPACING.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e2ece6',
  },
  justified: {
    textAlign: 'justify',
  },
});
