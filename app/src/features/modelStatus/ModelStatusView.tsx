import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { ModelRegistry } from '../../core/ml/registry';
import {
  AppText,
  Badge,
  Button,
  Card,
  Col,
  COLORS,
  Header,
  Icon,
  Row,
  Screen,
  SPACING,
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
 * how fruit checks work in everyday terms, and discloses when automated models
 * are not installed — with zero developer jargon.
 */
export function ModelStatusView({
  models = [],
  t: propT,
  language = 'EN',
  onBack,
}: ModelStatusViewProps) {
  const hookT = useT();
  const t = propT ?? (language ? strings(language) : hookT);

  const stage1Ready = models.some(m => m.id === 'fruit_detector' && m.state === 'ready');
  const stage2Ready = models.some(
    m =>
      (m.id === 'crop_detector' || m.id.startsWith('crop_') || m.id.startsWith('variety_')) &&
      m.state === 'ready',
  );
  const stage3Ready = models.some(m => m.id === 'disease_detector' && m.state === 'ready');
  const anyReady = stage1Ready || stage2Ready || stage3Ready;

  const stages = [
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

  return (
    <Screen testID="about-screen">
      <Header
        title={t.aboutTitle}
        subtitle={t.aboutBlurb}
        onBack={onBack}
        backLabel={t.goBack}
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
        <Card>
          <Col gap={SPACING.sm}>
            <Row gap={SPACING.sm} align="center">
              <View style={styles.iconWrap}>
                <Icon name="leaf" size={22} color={COLORS.primary} />
              </View>
              <AppText variant="heading" accessibilityRole="header" style={styles.flexText}>
                {t.brandName}
              </AppText>
            </Row>
            <AppText variant="body" color={COLORS.text}>
              {t.aboutPlainSummary}
            </AppText>
          </Col>
        </Card>

        {!anyReady ? (
          <Card style={styles.noticeCard}>
            <Row gap={SPACING.sm} align="flex-start">
              <Icon name="info" size={20} color={COLORS.warning} />
              <AppText variant="secondary" color={COLORS.text} style={styles.flexText}>
                {t.aboutNoModelsReadyPlain}
              </AppText>
            </Row>
          </Card>
        ) : null}

        <Card>
          <Col gap={SPACING.md}>
            <AppText variant="heading" accessibilityRole="header">
              {t.aboutHowItWorksTitle}
            </AppText>
            <Col gap={SPACING.sm}>
              {stages.map(stage => (
                <Row
                  key={stage.key}
                  justify="space-between"
                  align="center"
                  gap={SPACING.sm}
                  style={styles.stageRow}
                >
                  <Col style={styles.flexText} gap={2}>
                    <AppText variant="bodySemi">{stage.title}</AppText>
                    <AppText variant="secondary" color={COLORS.textSecondary}>
                      {stage.detail}
                    </AppText>
                  </Col>
                  <Badge
                    variant={stage.ready ? 'healthy' : 'neutral'}
                    icon={stage.ready ? 'check' : 'info'}
                    label={stage.ready ? t.modelWeightsReady : t.modelNoWeights}
                  />
                </Row>
              ))}
            </Col>
          </Col>
        </Card>

        {onBack ? (
          <Button
            label={t.backToAccountSettings}
            variant="secondary"
            icon="arrowLeft"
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
  },
  container: {
    flexGrow: 1,
    padding: SPACING.md,
    gap: SPACING.md,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flexText: {
    flex: 1,
  },
  noticeCard: {
    backgroundColor: COLORS.warningSurface,
    borderColor: COLORS.warning,
  },
  stageRow: {
    paddingVertical: SPACING.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
});
