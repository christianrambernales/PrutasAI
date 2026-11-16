import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import {
  AppText,
  BtnForestFull,
  BtnOutline,
  BtnSubtle,
  Col,
  COLORS,
  Dialog,
  FONTS,
  FormField,
  FrostedCard,
  GreenTopCell,
  Icon,
  type IconName,
  RADIUS,
  Row,
  Screen,
  SPACING,
  StatusBadge,
  type StatusBadgeVariant,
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

function getObservationLabel(
  obs: Observation | null,
  t: ReturnType<typeof useT>,
): string | null {
  switch (obs) {
    case 'better':
      return t.observationBetter;
    case 'same':
      return t.observationAboutSame;
    case 'worse':
      return t.observationWorse;
    case 'unsure':
      return t.observationUnsure;
    default:
      return null;
  }
}

function getTrendBadgeConfig(
  trend: CheckpointComparisonTrend,
  t: ReturnType<typeof useT>,
): { label: string; variant: StatusBadgeVariant } {
  switch (trend) {
    case 'improving':
      return { label: t.monitoringTrendImproving, variant: 'healthy' };
    case 'worsening':
      return { label: t.monitoringTrendWorsening, variant: 'severe' };
    case 'stable':
      return { label: t.monitoringTrendStable, variant: 'warning' };
    case 'undetermined':
    default:
      return { label: t.monitoringTrendUndetermined, variant: 'offline' };
  }
}

function getCheckpointStatusConfig(
  cp: MonitoringCheckpointView | undefined,
  t: ReturnType<typeof useT>,
): { label: string; variant: StatusBadgeVariant } {
  if (!cp) {
    return { label: t.monitoringPendingSlot, variant: 'offline' };
  }
  switch (cp.status) {
    case 'completed':
      return { label: t.monitoringCompleted, variant: 'healthy' };
    case 'completed_late':
      return { label: t.monitoringCompletedLate, variant: 'warning' };
    case 'due':
      return { label: t.monitoringDue, variant: 'info' };
    case 'incomplete':
    default:
      return { label: t.monitoringIncomplete, variant: 'warning' };
  }
}

/**
 * Displays an isolated monitoring session: derived 3-checkpoint progress,
 * Day 1 / Day 5 / Day 10 timeline slots with saved notes/observations,
 * baseline vs. latest re-scan comparison with system-computed trend,
 * optional field note/photo capture, Day 10 cycle restart when infection persists,
 * and accessible in-app confirmation dialogs.
 */
export function MonitoringScreen({
  controller,
  session: propSession,
  expandedCheckpointDay,
  onScanCheckpoint,
  onOpenCheckpoint,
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
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  const draft = controller?.draft ?? null;
  const session = controller?.view ?? propSession ?? null;

  const uncompletedCp = session?.checkpoints.find(
    (c) => (c.dayNumber === 5 || c.dayNumber === 10) && c.completedDate === null,
  );
  const nextPendingDay: 5 | 10 | null =
    uncompletedCp?.dayNumber === 5 ? 5 : uncompletedCp?.dayNumber === 10 ? 10 : null;
  const targetDay: 5 | 10 = draft?.dayNumber ?? nextPendingDay ?? 10;

  useEffect(() => {
    if (controller && controller.view && controller.draft === null && nextPendingDay !== null) {
      controller.beginCheckpoint(nextPendingDay);
    }
  }, [controller, nextPendingDay]);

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

  const topBackButton = (
    <BtnSubtle
      label={t.goBack}
      accessibilityLabel={t.goBack}
      textColor="#ffffff"
      onPress={handleBack}
      style={styles.topPillBtn}
    />
  );

  if (controller?.loading && !session) {
    return (
      <Screen style={style}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
          <GreenTopCell title={t.titleMonitoring} rightAction={topBackButton} />
          <FrostedCard testID="loading-state">
            <View
              accessibilityRole="progressbar"
              accessibilityLabel={t.monitoringListLoading}
              accessibilityState={{ busy: true }}
              accessibilityLiveRegion="polite"
            >
              <Row gap={SPACING.md} align="center">
                <ActivityIndicator size="small" color={COLORS.primary} />
                <AppText variant="bodySemi">{t.monitoringListLoading}</AppText>
              </Row>
            </View>
          </FrostedCard>
        </ScrollView>
      </Screen>
    );
  }

  if (!session) {
    return (
      <Screen style={style}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
          <GreenTopCell title={t.titleMonitoring} rightAction={topBackButton} />
          {controller?.error ? (
            <FrostedCard accentBorder="severe" surfaceColor={COLORS.errorSurface}>
              <Col gap={SPACING.sm}>
                <AppText
                  variant="bodySemi"
                  color={COLORS.error}
                  accessibilityRole="alert"
                  style={styles.justified}
                >
                  {t.monitoringLoadError}
                </AppText>
                <BtnOutline
                  label={t.captureRetry}
                  icon={<Icon name="refresh" size={18} color="#154d2e" />}
                  onPress={() => void controller.reload()}
                />
              </Col>
            </FrostedCard>
          ) : (
            <FrostedCard testID="empty-state">
              <Col gap={SPACING.md} align="center">
                <View style={styles.emptyIconCircle}>
                  <Icon name="leaf" size={24} color="#154d2e" />
                </View>
                <Col gap={SPACING.xs} align="center" style={styles.fullWidth}>
                  <AppText variant="heading" center accessibilityRole="header">
                    {t.monitoringListEmpty}
                  </AppText>
                  <AppText variant="body" color={COLORS.textSecondary} style={styles.justified}>
                    {t.monitoringListEmptyDetail}
                  </AppText>
                </Col>
              </Col>
            </FrostedCard>
          )}
        </ScrollView>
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
    day10?.completedDate != null &&
      (day10InfectionPersists ||
        comparisonTrend === 'worsening' ||
        comparisonTrend === 'stable' ||
        day10.observation === 'worse' ||
        day10.observation === 'same'),
  );

  const hasDraftInput =
    Boolean(stagedPhotoUri) ||
    activeNote.trim().length > 0 ||
    activeObservation !== null;

  const canSave = !saving && (controller ? hasDraftInput : Boolean(onSave || hasDraftInput));

  const showCheckpointForm =
    !controller || draft !== null || nextPendingDay !== null;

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
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <GreenTopCell
          title={t.titleMonitoring}
          subtitle={checkpointTitle ?? session.title}
          rightAction={
            <Row gap={SPACING.xs} align="center">
              {onDeleteSession ? (
                <BtnSubtle
                  label={t.delete}
                  accessibilityLabel={t.monitoringDeleteSession}
                  textColor="#fecaca"
                  onPress={() => setDeleteConfirmVisible(true)}
                  style={styles.topPillBtn}
                />
              ) : null}
              {topBackButton}
            </Row>
          }
        />

        {controller?.error ? (
          <FrostedCard accentBorder="severe" surfaceColor={COLORS.errorSurface}>
            <Col gap={SPACING.sm}>
              <AppText
                variant="bodySemi"
                color={COLORS.error}
                accessibilityRole="alert"
                style={styles.justified}
              >
                {t.localErrorGeneric}
              </AppText>
              <BtnOutline
                label={t.captureRetry}
                icon={<Icon name="refresh" size={18} color="#154d2e" />}
                disabled={saving}
                onPress={() => void controller.reload()}
              />
            </Col>
          </FrostedCard>
        ) : null}

        {/* 1. Derived Timeline Progress & Slots */}
        <FrostedCard>
          <Col gap={SPACING.sm}>
            <Row justify="space-between" align="center" gap={SPACING.sm} wrap>
              <Text accessibilityRole="header" style={styles.sectionTitle}>
                {t.monitoringTimeline}
              </Text>
              <AppText variant="secondarySemi" color="#154d2e">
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
                const savedObsLabel = cp ? getObservationLabel(cp.observation, t) : null;
                const savedNote = cp?.note?.trim() ? cp.note.trim() : null;
                const isExpanded = expandedCheckpointDay === day;
                const focusId = `slot-${day}`;

                const slotBody = (
                  <Col gap={SPACING.xs}>
                    <Row justify="space-between" align="center" gap={SPACING.sm} wrap>
                      <Col gap={2} style={styles.flexText}>
                        <AppText variant="bodySemi" color={COLORS.text}>
                          {label}
                        </AppText>
                        <AppText variant="secondary" color={COLORS.textSecondary}>
                          {dateLabel}
                        </AppText>
                      </Col>
                      <StatusBadge
                        variant={statusConfig.variant}
                        label={statusConfig.label}
                      />
                    </Row>

                    {savedObsLabel ? (
                      <AppText variant="secondarySemi" color="#154d2e">
                        {`${t.monitoringObservationLabel}: ${savedObsLabel}`}
                      </AppText>
                    ) : null}

                    {savedNote ? (
                      <AppText
                        variant="secondary"
                        color={COLORS.textSecondary}
                        style={styles.justified}
                      >
                        {savedNote}
                      </AppText>
                    ) : null}

                    {isExpanded && cp?.photoUri ? (
                      <Image
                        source={{ uri: cp.photoUri }}
                        style={styles.expandedPhoto}
                        accessibilityLabel={label}
                      />
                    ) : null}
                  </Col>
                );

                if (onOpenCheckpoint) {
                  return (
                    <Pressable
                      key={day}
                      accessibilityRole="button"
                      accessibilityLabel={label}
                      accessibilityState={{ expanded: isExpanded }}
                      onPress={() => onOpenCheckpoint(day)}
                      onFocus={() => setFocusedKey(focusId)}
                      onBlur={() => setFocusedKey((prev) => (prev === focusId ? null : prev))}
                      style={({ pressed }) => [
                        styles.slotRow,
                        focusedKey === focusId && styles.focused,
                        pressed && styles.pressed,
                      ]}
                    >
                      {slotBody}
                    </Pressable>
                  );
                }

                return (
                  <View key={day} style={styles.slotRow}>
                    {slotBody}
                  </View>
                );
              })}
            </Col>
          </Col>
        </FrostedCard>

        {/* 2. Baseline vs Latest Photo Comparison */}
        <FrostedCard>
          <Col gap={SPACING.sm}>
            <Row justify="space-between" align="center" gap={SPACING.sm} wrap>
              <Text accessibilityRole="header" style={styles.sectionTitle}>
                {t.monitoringLatestComparison}
              </Text>
              <StatusBadge
                variant={trendConfig.variant}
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
              <AppText
                variant="secondary"
                color={COLORS.textSecondary}
                style={styles.justified}
              >
                {t.monitoringComparisonNoMeasure}
              </AppText>
            ) : null}
          </Col>
        </FrostedCard>

        {/* 3. Day 10 Cycle Restart CTA */}
        {canRestartCycle && onStartNewCycle ? (
          <FrostedCard accentBorder="forest" surfaceColor="#eaf4ed">
            <BtnForestFull
              label={t.monitoringRestartCycle}
              icon={<Icon name="refresh" size={18} color="#ffffff" />}
              onPress={onStartNewCycle}
            />
          </FrostedCard>
        ) : null}

        {/* 4. Checkpoint Observation Form (2x2 Grid + Note + Save) */}
        {showCheckpointForm ? (
          <FrostedCard>
            <Col gap={SPACING.md}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>
                {`${targetDay === 10 ? t.monitoringDay10 : t.monitoringDay5} ${t.monitoringCheckpoints}`}
              </Text>

              {(onCapturePhoto || onScanCheckpoint) ? (
                <Row gap={SPACING.sm} wrap>
                  <BtnOutline
                    label={stagedPhotoUri ? t.monitoringReplacePhoto : t.monitoringCaptureRescan}
                    icon={<Icon name="camera" size={18} color="#154d2e" />}
                    onPress={handleCapture}
                    style={styles.captureBtn}
                  />
                  {stagedPhotoUri && controller ? (
                    <BtnSubtle
                      label={t.monitoringRemovePhoto}
                      textColor={COLORS.error}
                      onPress={() => void controller.removeStagedPhoto()}
                      style={styles.removePhotoBtn}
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
                inputStyle={styles.noteInput}
              />

              <Col gap={SPACING.xs}>
                <AppText
                  variant="secondary"
                  color={COLORS.textSecondary}
                  style={styles.justified}
                >
                  {t.monitoringObservationNotDiagnosis}
                </AppText>
                <View style={styles.observationGrid}>
                  {observationChoices.map((choice) => {
                    const selected = activeObservation === choice.key;
                    const focusId = `obs-${choice.key}`;
                    return (
                      <Pressable
                        key={choice.key}
                        accessibilityRole="button"
                        accessibilityLabel={choice.label}
                        accessibilityState={{ selected }}
                        onPress={() => handleSelectObservation(choice.key)}
                        onFocus={() => setFocusedKey(focusId)}
                        onBlur={() => setFocusedKey((prev) => (prev === focusId ? null : prev))}
                        style={({ pressed }) => [
                          styles.choiceChip,
                          selected ? styles.choiceChipSelected : styles.choiceChipUnselected,
                          focusedKey === focusId && styles.focused,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Icon
                          name={choice.icon}
                          size={18}
                          color={selected ? '#154d2e' : COLORS.textSecondary}
                        />
                        <Text
                          style={[
                            styles.choiceChipText,
                            selected ? styles.choiceChipTextSelected : styles.choiceChipTextUnselected,
                          ]}
                        >
                          {choice.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Col>

              <BtnForestFull
                label={t.monitoringSaveObservation}
                icon={<Icon name="check" size={18} color="#ffffff" />}
                disabled={!canSave}
                onPress={handleSave}
              />
            </Col>
          </FrostedCard>
        ) : null}
      </ScrollView>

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
  scroll: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    padding: 14,
    paddingBottom: SPACING.xl,
    gap: 12,
  },
  topPillBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: 999,
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 10,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#eaf4ed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  flexText: {
    flex: 1,
  },
  justified: {
    textAlign: 'justify',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#154d2e',
  },
  progressTrack: {
    height: 8,
    borderRadius: RADIUS.full,
    backgroundColor: '#e2e8f0',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.full,
    backgroundColor: '#154d2e',
  },
  slotRow: {
    minHeight: 48,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(21, 77, 46, 0.14)',
    backgroundColor: '#f8faf9',
    justifyContent: 'center',
  },
  expandedPhoto: {
    width: '100%',
    height: 140,
    borderRadius: RADIUS.sm,
    resizeMode: 'cover',
    marginTop: SPACING.xs,
  },
  photoColumn: {
    flex: 1,
  },
  photoFrame: {
    minHeight: 112,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(21, 77, 46, 0.16)',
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
  captureBtn: {
    flex: 1,
    width: undefined,
  },
  removePhotoBtn: {
    minHeight: 48,
    paddingHorizontal: 10,
  },
  noteInput: {
    textAlign: 'justify',
    textAlignVertical: 'top',
  },
  observationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  choiceChip: {
    flexBasis: '48%',
    flexGrow: 1,
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  choiceChipUnselected: {
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
  },
  choiceChipSelected: {
    borderWidth: 1.5,
    borderColor: '#154d2e',
    backgroundColor: '#eaf4ed',
  },
  choiceChipText: {
    fontSize: 13,
    fontWeight: '700',
    fontFamily: FONTS.bold,
  },
  choiceChipTextUnselected: {
    color: '#0f1d14',
  },
  choiceChipTextSelected: {
    color: '#154d2e',
  },
  focused: {
    borderWidth: 2,
    borderColor: COLORS.focus,
  },
  pressed: {
    opacity: 0.78,
  },
});
