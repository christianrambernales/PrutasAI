import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ModelRegistry } from '../../core/ml/registry';
import {
  AppText,
  BtnForestFull,
  BtnSubtle,
  Col,
  COLORS,
  FONTS,
  FrostedCard,
  GreenTopCell,
  Icon,
  Row,
  Screen,
  SPACING,
  StatusBadge,
  strings,
  useT,
  type Language,
} from '../../ui';
import type { ModelRow } from '../viewModels';

type Dictionary = ReturnType<typeof strings>;

export interface ModelStatusViewProps {
  headline?: string;
  models?: ModelRow[];
  fruits?: ModelRegistry['fruits'];
  manifestVersion?: number;
  t?: Dictionary;
  language?: Language;
  onBack?: () => void;
}

/**
 * Plain-language About PrutasAI screen: explains what the app does offline,
 * how the 4-stage fruit check works in everyday terms, and discloses when
 * automated models are not installed — with zero developer jargon.
 */
export function ModelStatusView({
  models = [],
  t: propT,
  language = 'EN',
  onBack,
}: ModelStatusViewProps) {
  const hookT = useT();
  const t = propT ?? (language ? strings(language) : hookT);
  const isFil = language === 'FIL';

  const stage1Ready = models.some(m => m.id === 'fruit_detector' && m.state === 'ready');
  const stage2Ready = models.some(
    m =>
      (m.id === 'crop_detector' || m.id.startsWith('crop_') || m.id.startsWith('variety_')) &&
      m.state === 'ready',
  );
  const stage3Ready = models.some(m => m.id === 'disease_detector' && m.state === 'ready');
  const anyReady = stage1Ready || stage2Ready || stage3Ready;

  const modelStages = [
    {
      key: 'stage-1',
      title: t.pipelineStage1Title,
      detail: t.pipelineStage1Sub,
      ready: stage1Ready,
    },
    {
      key: 'stage-2',
      title: t.pipelineStage2Title,
      detail: t.pipelineStage2Sub,
      ready: stage2Ready,
    },
    {
      key: 'stage-3',
      title: t.pipelineStage3Title,
      detail: t.pipelineStage3Sub,
      ready: stage3Ready,
    },
  ];

  const stage4Title = isFil
    ? 'Hakbang 4: Gabay sa Pangangalaga at Pagsubaybay'
    : 'Stage 4: Care Guidance & Monitoring';
  const stage4Detail = t.factsStayDetail;
  const stage4BadgeLabel = isFil ? 'Lokal na gabay' : 'Local guide';

  return (
    <Screen testID="about-screen">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <GreenTopCell
          testID="about-top-cell"
          title={t.aboutTitle}
          subtitle={t.aboutBlurb}
          rightAction={
            onBack ? (
              <BtnSubtle
                onDark
                icon={<Icon name="chevronLeft" size={14} color="#ffffff" />}
                label={t.goBack}
                accessibilityLabel={t.goBack}
                onPress={onBack}
              />
            ) : undefined
          }
        />

        <FrostedCard style={styles.card}>
          <Row gap={SPACING.sm} align="center">
            <View style={styles.iconWrap}>
              <Icon name="leaf" size={22} color="#154d2e" />
            </View>
            <Text accessibilityRole="header" style={styles.brandHeader}>
              {t.brandName}
            </Text>
          </Row>
          <AppText variant="body" color={COLORS.text} style={styles.justified}>
            {t.aboutPlainSummary}
          </AppText>
        </FrostedCard>

        {!anyReady ? (
          <FrostedCard accentBorder="amber" style={styles.noticeCard}>
            <Row gap={SPACING.sm} align="flex-start">
              <Icon name="info" size={20} color="#b45309" />
              <AppText variant="secondary" color={COLORS.text} style={[styles.flexText, styles.justified]}>
                {t.aboutNoModelsReadyPlain}
              </AppText>
            </Row>
          </FrostedCard>
        ) : null}

        <FrostedCard style={styles.card}>
          <Text accessibilityRole="header" style={styles.sectionHeader}>
            {t.aboutHowItWorksTitle}
          </Text>

          <Col gap={SPACING.sm}>
            {modelStages.map(stage => (
              <Row
                key={stage.key}
                justify="space-between"
                align="center"
                gap={SPACING.sm}
                style={styles.stageRow}
              >
                <Col style={styles.flexText} gap={2}>
                  <Text style={styles.stageTitle}>{stage.title}</Text>
                  <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
                    {stage.detail}
                  </AppText>
                </Col>
                <StatusBadge
                  variant={stage.ready ? 'healthy' : 'offline'}
                  label={stage.ready ? t.modelWeightsReady : t.modelNoWeights}
                />
              </Row>
            ))}

            <Row
              key="stage-4"
              justify="space-between"
              align="center"
              gap={SPACING.sm}
              style={styles.stageRowLast}
            >
              <Col style={styles.flexText} gap={2}>
                <Text style={styles.stageTitle}>{stage4Title}</Text>
                <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
                  {stage4Detail}
                </AppText>
              </Col>
              <StatusBadge variant="info" label={stage4BadgeLabel} />
            </Row>
          </Col>
        </FrostedCard>

        {onBack ? (
          <BtnForestFull
            label={t.backToAccountSettings}
            icon={<Icon name="arrowLeft" size={18} color="#ffffff" />}
            onPress={onBack}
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
  container: {
    flexGrow: 1,
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: 12,
  },
  backBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    paddingHorizontal: 10,
    minHeight: 48,
    justifyContent: 'center',
  },
  card: {
    gap: 10,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#eaf4ed',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  brandHeader: {
    fontSize: 16,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#154d2e',
    flex: 1,
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#154d2e',
  },
  flexText: {
    flex: 1,
  },
  justified: {
    textAlign: 'justify',
  },
  noticeCard: {
    backgroundColor: COLORS.warningSurface,
  },
  stageRow: {
    paddingVertical: SPACING.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2ece6',
  },
  stageRowLast: {
    paddingVertical: SPACING.xs,
  },
  stageTitle: {
    fontSize: 13,
    fontWeight: '700',
    fontFamily: FONTS.bold,
    color: '#1e293b',
  },
});
