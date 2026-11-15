import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import {
  AppText,
  Badge,
  type BadgeVariant,
  Button,
  Card,
  COLORS,
  Col,
  Dialog,
  EmptyState,
  FormField,
  Header,
  Icon,
  type IconName,
  LoadingState,
  RADIUS,
  Row,
  Screen,
  ScreenBody,
  SPACING,
  useLanguage,
  useT,
} from '../../ui';
import type { MonitoringCheckpointView, MonitoringView } from '../viewModels';
import {
  computeCheckpointComparison,
  computeSessionProgress,
  type CheckpointComparisonTrend,
} from './monitoringViewModel';
import type { MonitoringController, Observation } from './useMonitoring';

export interface MonitoringScreenProps {
  controller?: MonitoringController;
  /** Kept for shared screen smoke tests and static previews. */
  session?: MonitoringView;
  expandedCheckpointDay?: number | null;
  onScanCheckpoint?: () => void;
  onOpenCheckpoint?: (day: number) => void;
  onCapturePhoto?: (day: 5 | 10) => void;
  baselineLesionPercent?: number | null;
  latestLesionPercent?: number | null;
  day10InfectionPersists?: boolean;
  onStartNewCycle?: () => void;
  onDeleteSession?: (sessionId: string) => void;
  checkpointTitle?: string;
  selectedObservation?: Observation | null;
  onSelectObservation?: (observation: Observation) => void;
  notes?: string;
  onChangeNotes?: (notes: string) => void;
  onSave?: () => void;
  onBack?: () => void;
  style?: StyleProp<ViewStyle>;
}

function formatDate(value: number, language: 'EN' | 'FIL'): string {
  return new Date(value).toLocaleDateString(language === 'FIL' ? 'fil-PH' : 'en-US');
}

function getTrendBadgeConfig(
  trend: CheckpointComparisonTrend,
  t: ReturnType<typeof useT>,
): { label: string; variant: BadgeVariant; icon: IconName } {
  switch (trend) {
    case 'improving':
      return { label: t.monitoringTrendImproving, variant: 'healthy', icon: 'check' };
    case 'worsening':
      return { label: t.monitoringTrendWorsening, variant: 'severe', icon: 'warning' };
    case 'stable':
      return { label: t.monitoringTrendStable, variant: 'moderate', icon: 'info' };
    case 'undetermined':
    default:
      return { label: t.monitoringTrendUndetermined, variant: 'neutral', icon: 'info' };
  }
}

function getCheckpointStatusConfig(
  cp: MonitoringCheckpointView | undefined,
  t: ReturnType<typeof useT>,
): { label: string; variant: BadgeVariant; icon: IconName } {
  if (!cp) {
    return { label: t.monitoringPendingSlot, variant: 'neutral', icon: 'calendar' };
  }
  switch (cp.status) {
    case 'completed':
      return { label: t.monitoringCompleted, variant: 'healthy', icon: 'check' };
    case 'completed_late':
      return { label: t.monitoringCompletedLate, variant: 'mild', icon: 'check' };
    case 'due':
      return { label: t.monitoringDue, variant: 'info', icon: 'calendar' };
    case 'incomplete':
    default:
      return { label: t.monitoringIncomplete, variant: 'warning', icon: 'calendar' };
  }
}

/**
 * Displays an isolated monitoring session: derived 3-checkpoint progress,
 * Day 1 / Day 5 / Day 10 timeline slots, baseline vs. latest re-scan comparison
 * with system-computed trend, optional field note/photo capture, Day 10 cycle
 * restart when infection persists, and accessible in-app confirmation dialogs.
 */
export function MonitoringScreen({
  controller,
  session: propSession,
  onScanCheckpoint,
  onCapturePhoto,
  baselineLesionPercent = null,
  latestLesionPercent = null,
  day10InfectionPersists = false,
  onStartNewCycle,
  onDeleteSession,
  checkpointTitle,
  selectedObservation,
  onSelectObservation,
  notes,
  onChangeNotes,
  onSave,
  onBack,
  style,
}: MonitoringScreenProps) {
  const t = useT();
  const language = useLanguage();

  const [internalObservation, setInternalObservation] = useState<Observation | null>(null);
  const [internalNotes, setInternalNotes] = useState('');
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);

  const draft = controller?.draft ?? null;
  const session = controller?.view ?? propSession ?? null;

  const uncompletedCp = session?.checkpoints.find(
    (c) => (c.dayNumber === 5 || c.dayNumber === 10) && c.completedDate === null,
  );
  const targetDay: 5 | 10 =
    draft?.dayNumber ?? (uncompletedCp?.dayNumber === 5 ? 5 : 10);

  useEffect(() => {
    if (controller && controller.view && controller.draft === null) {
      controller.beginCheckpoint(targetDay);
    }
  }, [controller, targetDay]);

  const handleBack = () => {
    if (controller) {
      void Promise.resolve(controller.requestBack()).then((ok) => {
        if (ok) onBack?.();
      });
      return;
    }
    onBack?.();
  };

  const activeObservation = controller
    ? draft?.observation ?? null
    : selectedObservation !== undefined
      ? selectedObservation
      : internalObservation;

  const activeNote = controller
    ? draft?.note ?? ''
    : notes !== undefined
      ? notes
      : internalNotes;

  const stagedPhotoUri = controller ? draft?.stagedPhotoUri ?? null : null;
  const saving = controller?.saving ?? false;

  const handleSelectObservation = (obs: Observation) => {
    if (controller) {
      controller.setObservation(obs);
    } else if (onSelectObservation) {
      onSelectObservation(obs);
    } else {
      setInternalObservation(obs);
    }
  };

  const handleChangeNotes = (value: string) => {
    if (controller) {
      controller.setNote(value);
    } else if (onChangeNotes) {
      onChangeNotes(value);
    } else {
      setInternalNotes(value);
    }
  };

  const handleSave = () => {
    if (controller) {
      void controller.save();
    } else {
      onSave?.();
    }
  };

  const handleCapture = () => {
    if (onCapturePhoto) {
      onCapturePhoto(targetDay);
    } else {
      onScanCheckpoint?.();
    }
  };

  if (controller?.loading && !session) {
    return (
      <Screen style={style}>
        <Header title={t.titleMonitoring} backLabel="Back" onBack={handleBack} />
        <ScreenBody>
          <LoadingState label={t.monitoringListLoading} />
        </ScreenBody>
      </Screen>
    );
  }

  if (!session) {
    return (
      <Screen style={style}>
        <Header title={t.titleMonitoring} backLabel="Back" onBack={handleBack} />
        <ScreenBody>
          {controller?.error ? (
            <Card style={styles.errorCard}>
              <Col gap={SPACING.sm}>
                <AppText variant="bodySemi" color={COLORS.error} accessibilityRole="alert">
                  {t.monitoringLoadError}
                </AppText>
                <Button
                  label={t.captureRetry}
                  variant="secondary"
                  icon="refresh"
                  onPress={() => void controller.reload()}
                />
              </Col>
            </Card>
          ) : (
            <EmptyState
              icon="leaf"
              title={t.monitoringListEmpty}
              description={t.monitoringListEmptyDetail}
            />
          )}
        </ScreenBody>
      </Screen>
    );
  }

  const day1 = session.checkpoints.find((c) => c.dayNumber === 1);
  const day5 = session.checkpoints.find((c) => c.dayNumber === 5);
  const day10 = session.checkpoints.find((c) => c.dayNumber === 10);

  const progress = computeSessionProgress({
    day1RecordedAt: day1?.completedDate ?? null,
    day5RecordedAt: day5?.completedDate ?? null,
    day10RecordedAt: day10?.completedDate ?? null,
  });

  const comparisonTrend = computeCheckpointComparison(
    baselineLesionPercent,
    latestLesionPercent,
  );
  const trendConfig = getTrendBadgeConfig(comparisonTrend, t);

  const baselinePhotoUri = day1?.photoUri ?? null;
  const latestPhotoUri =
    stagedPhotoUri ?? day10?.photoUri ?? day5?.photoUri ?? null;

  const canRestartCycle = Boolean(
    day10?.completedDate !== null &&
      day10?.completedDate !== undefined &&
      (day10InfectionPersists ||
        comparisonTrend === 'worsening' ||
        comparisonTrend === 'stable' ||
        (day10.observation !== 'better' && comparisonTrend !== 'improving')),
  );

  const hasDraftInput =
    Boolean(stagedPhotoUri) ||
    activeNote.trim().length > 0 ||
    activeObservation !== null;

  const canSave = !saving && (controller ? hasDraftInput : Boolean(onSave || hasDraftInput));

  const slots: Array<{ day: 1 | 5 | 10; label: string; cp: MonitoringCheckpointView | undefined }> = [
    { day: 1, label: `${t.monitoringDay1} (${t.monitoringBaseline})`, cp: day1 },
    { day: 5, label: t.monitoringDay5, cp: day5 },
    { day: 10, label: t.monitoringDay10, cp: day10 },
  ];

  const observationChoices: Array<{ key: Observation; label: string; icon: IconName }> = [
    { key: 'better', label: t.observationBetter, icon: 'check' },
    { key: 'same', label: t.observationAboutSame, icon: 'info' },
    { key: 'worse', label: t.observationWorse, icon: 'warning' },
    { key: 'unsure', label: t.observationUnsure, icon: 'monitoring' },
  ];

  return (
    <Screen style={style}>
      <Header
        title={t.titleMonitoring}
        subtitle={checkpointTitle ?? session.title}
        backLabel="Back"
        onBack={handleBack}
        action={onDeleteSession ? 'trash' : undefined}
        actionLabel={onDeleteSession ? t.monitoringDeleteSession : undefined}
        onAction={onDeleteSession ? () => setDeleteConfirmVisible(true) : undefined}
      />

      <ScreenBody>
        <Col gap={SPACING.md}>
          {controller?.error ? (
            <Card style={styles.errorCard}>
              <Col gap={SPACING.sm}>
                <AppText variant="bodySemi" color={COLORS.error} accessibilityRole="alert">
                  {t.localErrorGeneric}
                </AppText>
                <Button
                  label={t.captureRetry}
                  variant="secondary"
                  icon="refresh"
                  disabled={saving}
                  onPress={() => void controller.reload()}
                />
              </Col>
            </Card>
          ) : null}

          <Card>
            <Col gap={SPACING.sm}>
              <Row justify="space-between" align="center" gap={SPACING.sm} wrap>
                <AppText variant="heading" accessibilityRole="header">
                  {t.monitoringTimeline}
                </AppText>
                <AppText variant="secondarySemi" color={COLORS.primary}>
                  {t.monitoringProgressSummary(
                    progress.recordedCount,
                    progress.totalCount,
                    progress.percent,
                  )}
                </AppText>
              </Row>

              <View style={styles.progressTrack}>
                <View
                  style={[styles.progressFill, { width: `${progress.percent}%` }]}
                />
              </View>

              <Col gap={SPACING.sm}>
                {slots.map(({ day, label, cp }) => {
                  const statusConfig = getCheckpointStatusConfig(cp, t);
                  const dateLabel = cp?.completedDate
                    ? `${t.monitoringActualCompletion}${formatDate(cp.completedDate, language)}`
                    : cp?.scheduledDate
                      ? `${t.monitoringScheduled}: ${formatDate(cp.scheduledDate, language)}`
                      : t.monitoringPendingSlot;
                  return (
                    <View key={day} style={styles.slotRow}>
                      <Row justify="space-between" align="center" gap={SPACING.sm} wrap>
                        <Col gap={2} style={{ flex: 1 }}>
                          <AppText variant="bodySemi" color={COLORS.text}>
                            {label}
                          </AppText>
                          <AppText variant="secondary" color={COLORS.textSecondary}>
                            {dateLabel}
                          </AppText>
                        </Col>
                        <Badge
                          variant={statusConfig.variant}
                          icon={statusConfig.icon}
                          label={statusConfig.label}
                        />
                      </Row>
                    </View>
                  );
                })}
              </Col>
            </Col>
          </Card>

          <Card>
            <Col gap={SPACING.sm}>
              <Row justify="space-between" align="center" gap={SPACING.sm} wrap>
                <AppText variant="heading" accessibilityRole="header">
                  {t.monitoringLatestComparison}
                </AppText>
                <Badge
                  variant={trendConfig.variant}
                  icon={trendConfig.icon}
                  label={trendConfig.label}
                />
              </Row>

              <Row gap={SPACING.sm}>
                <Col gap={SPACING.xs} style={styles.photoColumn}>
                  <AppText variant="secondarySemi" color={COLORS.textSecondary}>
                    {t.monitoringBaselineLabel}
                  </AppText>
                  <View style={styles.photoFrame}>
                    {baselinePhotoUri ? (
                      <Image
                        source={{ uri: baselinePhotoUri }}
                        style={styles.photoImage}
                        accessibilityLabel={t.monitoringBaselineLabel}
                      />
                    ) : (
                      <Col gap={SPACING.xs} align="center" style={styles.photoEmpty}>
                        <Icon name="camera" size={24} color={COLORS.textSecondary} />
                        <AppText variant="secondary" color={COLORS.textSecondary} center>
                          {t.monitoringNoPhotoYet}
                        </AppText>
                      </Col>
                    )}
                  </View>
                </Col>

                <Col gap={SPACING.xs} style={styles.photoColumn}>
                  <AppText variant="secondarySemi" color={COLORS.textSecondary}>
                    {t.monitoringLatestPhotoLabel}
                  </AppText>
                  <View style={styles.photoFrame}>
                    {latestPhotoUri ? (
                      <Image
                        source={{ uri: latestPhotoUri }}
                        style={styles.photoImage}
                        accessibilityLabel={t.monitoringLatestPhotoLabel}
                      />
                    ) : (
                      <Col gap={SPACING.xs} align="center" style={styles.photoEmpty}>
                        <Icon name="camera" size={24} color={COLORS.textSecondary} />
                        <AppText variant="secondary" color={COLORS.textSecondary} center>
                          {t.monitoringNoPhotoYet}
                        </AppText>
                      </Col>
                    )}
                  </View>
                </Col>
              </Row>

              {comparisonTrend === 'undetermined' ? (
                <AppText variant="secondary" color={COLORS.textSecondary}>
                  {t.monitoringComparisonNoMeasure}
                </AppText>
              ) : null}
            </Col>
          </Card>

          {canRestartCycle && onStartNewCycle ? (
            <Card style={styles.restartCard}>
              <Col gap={SPACING.sm}>
                <Button
                  label={t.monitoringRestartCycle}
                  variant="primary"
                  icon="refresh"
                  onPress={onStartNewCycle}
                  fullWidth
                />
              </Col>
            </Card>
          ) : null}

          <Card>
            <Col gap={SPACING.md}>
              <AppText variant="heading" accessibilityRole="header">
                {`${day10 && targetDay === 10 ? t.monitoringDay10 : t.monitoringDay5} ${t.monitoringCheckpoints}`}
              </AppText>

              {(onCapturePhoto || onScanCheckpoint) ? (
                <Row gap={SPACING.sm} wrap>
                  <Button
                    label={stagedPhotoUri ? t.monitoringReplacePhoto : t.monitoringCaptureRescan}
                    variant="outline"
                    icon="camera"
                    onPress={handleCapture}
                    style={{ flex: 1 }}
                  />
                  {stagedPhotoUri && controller ? (
                    <Button
                      label={t.monitoringRemovePhoto}
                      variant="secondary"
                      icon="trash"
                      onPress={() => void controller.removeStagedPhoto()}
                    />
                  ) : null}
                </Row>
              ) : null}

              <FormField
                label={t.monitoringOptionalNote}
                value={activeNote}
                onChangeText={handleChangeNotes}
                placeholder={t.monitoringOptionalNotePlaceholder}
                multiline
                numberOfLines={3}
              />

              <Col gap={SPACING.xs}>
                <AppText variant="secondary" color={COLORS.textSecondary}>
                  {t.monitoringObservationNotDiagnosis}
                </AppText>
                <Row gap={SPACING.sm} wrap>
                  {observationChoices.map((choice) => {
                    const selected = activeObservation === choice.key;
                    return (
                      <Pressable
                        key={choice.key}
                        accessibilityRole="button"
                        accessibilityLabel={choice.label}
                        accessibilityState={{ selected }}
                        onPress={() => handleSelectObservation(choice.key)}
                        style={({ pressed }) => [
                          styles.choiceChip,
                          selected && styles.choiceChipSelected,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Icon
                          name={choice.icon}
                          size={18}
                          color={selected ? COLORS.primary : COLORS.textSecondary}
                        />
                        <AppText
                          variant="secondarySemi"
                          color={selected ? COLORS.primary : COLORS.text}
                        >
                          {choice.label}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </Row>
              </Col>

              <Button
                label={t.monitoringSaveObservation}
                variant="primary"
                icon="check"
                disabled={!canSave}
                onPress={handleSave}
                fullWidth
              />
            </Col>
          </Card>
        </Col>
      </ScreenBody>

      <Dialog
        visible={Boolean(controller?.discardConfirmationVisible)}
        destructive
        title={t.monitoringDiscardDraftTitle}
        body={t.monitoringDiscardDraftDetail}
        confirmLabel={t.monitoringDiscardDraft}
        cancelLabel={t.monitoringKeepEditing}
        onCancel={() => controller?.cancelDiscard()}
        onConfirm={() => {
          void Promise.resolve(controller?.discard()).then((ok) => {
            if (ok) onBack?.();
          });
        }}
      />

      <Dialog
        visible={deleteConfirmVisible}
        destructive
        title={t.monitoringDeleteDialogTitle}
        body={t.monitoringDeleteDialogBody}
        confirmLabel={t.monitoringDeleteSession}
        cancelLabel={t.cancel}
        onCancel={() => setDeleteConfirmVisible(false)}
        onConfirm={() => {
          setDeleteConfirmVisible(false);
          onDeleteSession?.(session.id);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  progressTrack: {
    height: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primarySurface,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
  },
  slotRow: {
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  photoColumn: {
    flex: 1,
  },
  photoFrame: {
    minHeight: 112,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoImage: {
    width: '100%',
    height: 112,
    resizeMode: 'cover',
  },
  photoEmpty: {
    padding: SPACING.sm,
  },
  choiceChip: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  choiceChipSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySurface,
  },
  errorCard: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.errorSurface,
  },
  restartCard: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySurface,
  },
  pressed: {
    opacity: 0.78,
  },
});
