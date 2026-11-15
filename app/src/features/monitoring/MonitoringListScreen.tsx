import React, { useMemo, useState } from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import {
  CROP_METADATA,
  SUPPORTED_CROPS,
  type SupportedCrop,
} from '../../core/config/cropMatrix';
import {
  AppText,
  Badge,
  Button,
  Card,
  COLORS,
  Col,
  CropIllustration,
  Dialog,
  EmptyState,
  ErrorState,
  FormField,
  Header,
  Icon,
  LoadingState,
  RADIUS,
  Row,
  Screen,
  ScreenBody,
  SPACING,
  useLanguage,
  useT,
} from '../../ui';
import { computeSessionProgress } from './monitoringViewModel';
import type { MonitoringListRow } from './useMonitoringList';

export type MonitoringFilter = 'all' | 'active' | 'completed';

export interface CreateMonitoringSessionInput {
  crop: SupportedCrop;
  label: string;
}

export interface MonitoringListScreenProps {
  rows?: MonitoringListRow[];
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  onOpen?: (sourceScanId: string) => void;
  onScan?: () => void;
  onOpenHistory?: () => void;
  onCreateSession?: (input: CreateMonitoringSessionInput) => void;
  onDeleteSession?: (sessionId: string) => void;
  activeFilter?: MonitoringFilter;
  onSelectFilter?: (filter: MonitoringFilter) => void;
  style?: StyleProp<ViewStyle>;
}

function getRowProgress(row: MonitoringListRow) {
  const day1 = row.checkpoints.find((cp) => cp.dayNumber === 1);
  const day5 = row.checkpoints.find((cp) => cp.dayNumber === 5);
  const day10 = row.checkpoints.find((cp) => cp.dayNumber === 10);
  const day1RecordedAt =
    day1?.completedDate ??
    row.sourceCreatedAt ??
    row.source.createdAtIso ??
    row.source.id;
  return computeSessionProgress({
    day1RecordedAt,
    day5RecordedAt: day5?.completedDate ?? null,
    day10RecordedAt: day10?.completedDate ?? null,
  });
}

/**
 * Displays persisted crop monitoring sessions scoped to the active account,
 * derived 3-checkpoint progress, a 3-crop session creation form, and an
 * accessible in-app confirmation dialog before deleting a session.
 */
export function MonitoringListScreen({
  rows = [],
  loading = false,
  error = false,
  onRetry,
  onOpen,
  onScan,
  onCreateSession,
  onDeleteSession,
  activeFilter: controlledFilter,
  onSelectFilter,
  style,
}: MonitoringListScreenProps) {
  const t = useT();
  const language = useLanguage();
  const isFil = language === 'FIL';

  const [internalFilter, setInternalFilter] = useState<MonitoringFilter>('all');
  const activeFilter = controlledFilter ?? internalFilter;

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedCrop, setSelectedCrop] = useState<SupportedCrop>('mango');
  const [sessionLabel, setSessionLabel] = useState('');
  const [labelError, setLabelError] = useState<string | undefined>(undefined);
  const [pendingDeleteRow, setPendingDeleteRow] = useState<MonitoringListRow | null>(null);

  const handleSelectFilter = (filter: MonitoringFilter) => {
    setInternalFilter(filter);
    onSelectFilter?.(filter);
  };

  const filterOptions: Array<{ key: MonitoringFilter; label: string }> = [
    { key: 'all', label: t.monitoringFilterAll },
    { key: 'active', label: t.monitoringFilterActive },
    { key: 'completed', label: t.monitoringFilterCompleted },
  ];

  const enrichedRows = useMemo(
    () =>
      rows.map((row) => {
        const progress = getRowProgress(row);
        const completed = progress.recordedCount >= progress.totalCount;
        return { row, progress, completed };
      }),
    [rows],
  );

  const visibleRows = useMemo(() => {
    if (activeFilter === 'completed') {
      return enrichedRows.filter((item) => item.completed);
    }
    if (activeFilter === 'active') {
      return enrichedRows.filter((item) => !item.completed);
    }
    return enrichedRows;
  }, [activeFilter, enrichedRows]);

  const handleCreateSubmit = () => {
    const trimmed = sessionLabel.trim();
    if (!trimmed) {
      setLabelError(t.monitoringCreateSessionRequired);
      return;
    }
    setLabelError(undefined);
    if (onCreateSession) {
      onCreateSession({ crop: selectedCrop, label: trimmed });
    } else {
      onScan?.();
    }
    setSessionLabel('');
    setCreateOpen(false);
  };

  return (
    <Screen style={style}>
      <Header
        title={t.monitoringListTitle}
        subtitle={t.monitoringListSubtitle}
      />

      <ScreenBody>
        <Col gap={SPACING.md}>
          <Row gap={SPACING.sm} wrap>
            <Button
              label={t.monitoringNewSession}
              variant={createOpen ? 'secondary' : 'outline'}
              icon={createOpen ? 'close' : 'plus'}
              onPress={() => {
                setCreateOpen((prev) => !prev);
                setLabelError(undefined);
              }}
              style={{ flex: 1 }}
            />
            {onScan && rows.length > 0 ? (
              <Button
                label={t.monitoringListNewPhoto}
                variant="primary"
                icon="camera"
                onPress={onScan}
                style={{ flex: 1 }}
              />
            ) : null}
          </Row>

          {createOpen ? (
            <Card testID="monitoring-create-card">
              <Col gap={SPACING.md}>
                <AppText variant="heading" accessibilityRole="header">
                  {t.monitoringNewSession}
                </AppText>

                <Col gap={SPACING.xs}>
                  <AppText variant="secondarySemi" color={COLORS.textSecondary}>
                    {t.monitoringSessionCropLabel}
                  </AppText>
                  <Row gap={SPACING.sm} wrap>
                    {SUPPORTED_CROPS.map((crop) => {
                      const cropLabel = isFil
                        ? CROP_METADATA[crop].nameFil
                        : CROP_METADATA[crop].nameEn;
                      const selected = selectedCrop === crop;
                      return (
                        <Pressable
                          key={crop}
                          accessibilityRole="button"
                          accessibilityLabel={cropLabel}
                          accessibilityState={{ selected }}
                          onPress={() => setSelectedCrop(crop)}
                          style={({ pressed }) => [
                            styles.cropChip,
                            selected && styles.cropChipSelected,
                            pressed && styles.pressed,
                          ]}
                        >
                          <CropIllustration crop={crop} size={28} />
                          <AppText
                            variant="secondarySemi"
                            color={selected ? COLORS.primary : COLORS.text}
                          >
                            {cropLabel}
                          </AppText>
                        </Pressable>
                      );
                    })}
                  </Row>
                </Col>

                <FormField
                  label={t.monitoringSessionNameLabel}
                  value={sessionLabel}
                  onChangeText={(text) => {
                    setSessionLabel(text);
                    if (labelError && text.trim().length > 0) {
                      setLabelError(undefined);
                    }
                  }}
                  placeholder={t.monitoringSessionLabelPlaceholder}
                  error={labelError}
                  required
                />

                <Button
                  label={t.monitoringStartDay1Scan}
                  variant="primary"
                  icon="camera"
                  onPress={handleCreateSubmit}
                  fullWidth
                />
              </Col>
            </Card>
          ) : null}

          <Row gap={SPACING.sm} wrap>
            {filterOptions.map((option) => {
              const selected = activeFilter === option.key;
              return (
                <Pressable
                  key={option.key}
                  accessibilityRole="button"
                  accessibilityLabel={option.label}
                  accessibilityState={{ selected }}
                  onPress={() => handleSelectFilter(option.key)}
                  style={({ pressed }) => [
                    styles.filterPill,
                    selected && styles.filterPillSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <AppText
                    variant="secondarySemi"
                    color={selected ? COLORS.surface : COLORS.text}
                  >
                    {option.label}
                  </AppText>
                </Pressable>
              );
            })}
          </Row>

          {loading && rows.length > 0 ? (
            <LoadingState label={t.monitoringListLoading} />
          ) : null}

          {loading && rows.length === 0 ? (
            <LoadingState label={t.monitoringListLoading} />
          ) : error && rows.length === 0 ? (
            <ErrorState
              title={t.monitoringListError}
              retryLabel={t.retry}
              onRetry={onRetry}
            />
          ) : rows.length === 0 ? (
            <EmptyState
              icon="leaf"
              title={t.monitoringListEmpty}
              description={t.monitoringListEmptyDetail}
              actionLabel={onScan ? t.monitoringListNewPhoto : undefined}
              onAction={onScan}
            />
          ) : visibleRows.length === 0 ? (
            <EmptyState
              icon="search"
              title={t.monitoringListEmpty}
              description={t.monitoringListSubtitle}
            />
          ) : (
            <Col gap={SPACING.sm}>
              {visibleRows.map(({ row, progress, completed }) => {
                const startLabel = row.source.timeLabel || t.monitoringListDateUnavailable;
                return (
                  <Card key={row.id} style={styles.sessionCard}>
                    <Col gap={SPACING.sm}>
                      <Row gap={SPACING.sm} align="center" justify="space-between">
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={t.monitoringListOpen(row.source.title)}
                          onPress={() => onOpen?.(row.sourceScanId)}
                          style={({ pressed }) => [
                            styles.cardMainPress,
                            pressed && styles.pressed,
                          ]}
                        >
                          <Row gap={SPACING.sm} align="center" style={{ flex: 1 }}>
                            <CropIllustration
                              crop={row.source.fruitKey ?? 'unknown'}
                              size={44}
                            />
                            <Col gap={4} style={{ flex: 1 }}>
                              <AppText variant="bodySemi" color={COLORS.text}>
                                {row.source.title}
                              </AppText>
                              <AppText variant="secondary" color={COLORS.textSecondary}>
                                {t.monitoringListStarted(startLabel)}
                              </AppText>
                            </Col>
                          </Row>
                        </Pressable>

                        {onDeleteSession ? (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={t.monitoringDeleteSessionLabel(row.source.title)}
                            onPress={() => setPendingDeleteRow(row)}
                            style={({ pressed }) => [
                              styles.deleteBtn,
                              pressed && styles.pressed,
                            ]}
                          >
                            <Icon name="trash" size={20} color={COLORS.error} />
                          </Pressable>
                        ) : null}
                      </Row>

                      <Row justify="space-between" align="center" gap={SPACING.sm} wrap>
                        <Badge
                          variant={completed ? 'healthy' : 'info'}
                          icon={completed ? 'check' : 'calendar'}
                          label={completed ? t.monitoringListComplete : t.monitoringListPending}
                        />
                        <AppText variant="secondarySemi" color={COLORS.textSecondary}>
                          {t.monitoringProgressSummary(
                            progress.recordedCount,
                            progress.totalCount,
                            progress.percent,
                          )}
                        </AppText>
                      </Row>

                      <View style={styles.progressTrack}>
                        <View
                          style={[
                            styles.progressFill,
                            { width: `${progress.percent}%` },
                          ]}
                        />
                      </View>
                    </Col>
                  </Card>
                );
              })}
            </Col>
          )}
        </Col>
      </ScreenBody>

      <Dialog
        visible={pendingDeleteRow !== null}
        destructive
        title={t.monitoringDeleteDialogTitle}
        body={t.monitoringDeleteDialogBody}
        confirmLabel={t.monitoringDeleteSession}
        cancelLabel={t.cancel}
        onCancel={() => setPendingDeleteRow(null)}
        onConfirm={() => {
          if (pendingDeleteRow) {
            onDeleteSession?.(pendingDeleteRow.id);
          }
          setPendingDeleteRow(null);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  filterPill: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPillSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  cropChip: {
    minHeight: 48,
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
  cropChipSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySurface,
  },
  sessionCard: {
    padding: SPACING.md,
  },
  cardMainPress: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
  },
  deleteBtn: {
    minWidth: 48,
    minHeight: 48,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  pressed: {
    opacity: 0.78,
  },
});
