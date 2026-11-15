import React, { useEffect, useState } from 'react';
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
  DISEASE_METADATA,
  getSupportedClassesForCrop,
  isSupportedCrop,
  SUPPORTED_CROPS,
  type DiseaseClassKey,
  type SupportedCrop,
} from '../../core/config/cropMatrix';
import {
  AppText,
  Badge,
  Button,
  Card,
  Col,
  COLORS,
  CropIllustration,
  EmptyState,
  Header,
  Icon,
  RADIUS,
  Row,
  Screen,
  SPACING,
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
        <Header
          title={t.cropEncyclopediaTitle}
          onBack={handleBack}
          backLabel={t.goBack}
        />
        <View style={styles.missingWrap}>
          <EmptyState
            icon="leaf"
            title={t.unknownFruit}
            description={t.cropEncyclopediaNoVarietiesNotice}
            actionLabel={handleBack ? t.goBack : undefined}
            onAction={handleBack}
          />
        </View>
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

  const displayRequirements: Array<{ label: string; value: string; icon: 'thermometer' | 'cloudRain' | 'mountain' | 'leaf' }> =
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
      <Header
        title={t.cropEncyclopediaTitle}
        subtitle={cropName}
        onBack={handleBack}
        backLabel={t.goBack}
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {/* General-crop only disclosure */}
        <Card style={styles.noticeCard}>
          <Row gap={SPACING.sm} align="center">
            <Icon name="info" size={20} color={COLORS.primary} />
            <AppText variant="secondary" color={COLORS.text} style={styles.flexText}>
              {t.cropEncyclopediaNoVarietiesNotice}
            </AppText>
          </Row>
        </Card>

        {/* General crop selector tabs (Mango, Banana, Papaya only — no varieties) */}
        <Row gap={SPACING.sm} accessibilityRole="tablist">
          {SUPPORTED_CROPS.map(crop => {
            const cropMeta = CROP_METADATA[crop];
            const label = isFil ? cropMeta.nameFil : cropMeta.nameEn;
            const selected = crop === activeCrop;
            const focused = focusedTab === crop;
            return (
              <Pressable
                key={crop}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected }}
                onPress={() => handleTabPress(crop)}
                onFocus={() => setFocusedTab(crop)}
                onBlur={() => setFocusedTab(cur => (cur === crop ? null : cur))}
                style={({ pressed }) => [
                  styles.cropTab,
                  selected && styles.cropTabSelected,
                  pressed && !selected && styles.cropTabPressed,
                  focused && styles.cropTabFocused,
                ]}
              >
                <CropIllustration crop={crop} size={28} />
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

        {/* Crop header card */}
        <Card>
          <Row gap={SPACING.md} align="center">
            <CropIllustration crop={activeCrop} size={52} />
            <Col style={styles.flexText} gap={2}>
              <AppText variant="heading" accessibilityRole="header">
                {cropName}
              </AppText>
              <AppText variant="secondary" color={COLORS.textSecondary}>
                {profile.scientificName}
              </AppText>
            </Col>
          </Row>
        </Card>

        {/* Growing conditions with explicit Sample badges when unverified */}
        <Card>
          <Col gap={SPACING.sm}>
            <Row justify="space-between" align="center" wrap gap={SPACING.xs}>
              <AppText variant="heading" accessibilityRole="header">
                {t.growingConditions}
              </AppText>
              {!requirementsVerified ? (
                <Badge variant="sample" icon="info" label={t.sampleBadge} />
              ) : null}
            </Row>

            <Col gap={SPACING.sm}>
              {displayRequirements.map(req => (
                <Row key={req.label} justify="space-between" align="center" style={styles.reqRow}>
                  <Row gap={SPACING.sm} align="center" style={styles.flexText}>
                    <Icon name={req.icon} size={18} color={COLORS.primary} />
                    <AppText variant="secondary" color={COLORS.textSecondary}>
                      {req.label}
                    </AppText>
                  </Row>
                  <Row gap={SPACING.xs} align="center">
                    <AppText variant="bodySemi">{req.value}</AppText>
                    {!requirementsVerified ? (
                      <Badge variant="sample" label={t.sampleBadge} />
                    ) : null}
                  </Row>
                </Row>
              ))}
            </Col>
          </Col>
        </Card>

        {/* In-scope diseases from cropMatrix.ts + local DB */}
        <Card>
          <Col gap={SPACING.md}>
            <AppText variant="heading" accessibilityRole="header">
              {t.diseases}
            </AppText>

            <Col gap={SPACING.sm} accessibilityRole="list">
              {inScopeDiseases.map(cls => {
                const dbEntry = matchingDbDiseases.find(
                  d => d.key.toLowerCase() === cls || d.nameEn.toLowerCase().includes(cls.replace('_', ' ')),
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
                  <View key={cls} style={styles.diseaseBox}>
                    <Row justify="space-between" align="center" wrap gap={SPACING.xs}>
                      <AppText variant="bodySemi" style={styles.flexText}>
                        {title}
                      </AppText>
                      {isAwareness ? (
                        <Badge variant="awareness" icon="info" label={t.severityAwareness} />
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
                  </View>
                );
              })}
            </Col>
          </Col>
        </Card>

        {/* Real local DB sources only — never fabricated */}
        {sources.length > 0 ? (
          <Card>
            <Col gap={SPACING.sm}>
              <AppText variant="heading" accessibilityRole="header">
                {t.sources}
              </AppText>
              {sources.map((src, index) => (
                <Col key={`${src.citation}-${index}`} gap={2} style={styles.sourceBox}>
                  <AppText variant="secondarySemi">{src.citation}</AppText>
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
          </Card>
        ) : null}

        {onScanCrop ? (
          <Button
            label={t.scanHeadline}
            variant="primary"
            icon="camera"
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
  },
  content: {
    flexGrow: 1,
    padding: SPACING.md,
    gap: SPACING.md,
  },
  missingWrap: {
    padding: SPACING.md,
  },
  noticeCard: {
    backgroundColor: COLORS.primarySurface,
    borderColor: COLORS.primary,
  },
  flexText: {
    flex: 1,
  },
  cropTab: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.cardSurface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
  },
  cropTabSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  cropTabPressed: {
    backgroundColor: COLORS.primarySurface,
  },
  cropTabFocused: {
    borderColor: COLORS.focus,
    borderWidth: 2,
  },
  reqRow: {
    paddingVertical: SPACING.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  diseaseBox: {
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.xs,
  },
  sourceBox: {
    paddingTop: SPACING.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
});
