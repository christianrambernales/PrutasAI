import React, { useMemo, useState } from 'react';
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
  type SupportedCrop,
} from '../../core/config/cropMatrix';
import {
  AppText,
  BtnForestFull,
  BtnOutline,
  BtnSubtle,
  Col,
  COLORS,
  CropCircleAvatar,
  Dialog,
  FONTS,
  FormField,
  FrostedCard,
  GreenTopCell,
  Icon,
  RADIUS,
  Row,
  Screen,
  SPACING,
  StatusBadge,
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
  onNewSession?: () => void;
  onCreateSession?: (input: CreateMonitoringSessionInput) => void;
  onDelete?: (sessionId: string) => void;
  onDeleteSession?: (sessionId: string) => void;
  onOpenHistory?: () => void;
  activeFilter?: MonitoringFilter;
  onSelectFilter?: (filter: MonitoringFilter) => void;
  embedded?: boolean;
  style?: StyleProp<ViewStyle>;
}

function getRowProgress(row: MonitoringListRow) {
  const day1 = row.checkpoints.find((cp) => cp.dayNumber === 1);
  const day5 = row.checkpoints.find((cp) => cp.dayNumber === 5);
  const day10 = row.checkpoints.find((cp) => cp.dayNumber === 10);
  const day1RecordedAt =
    day1?.completedDate ??
    row.sourceCreatedAt ??
    (row.source.createdAtIso ? row.source.createdAtIso : null);
  return computeSessionProgress({
    day1RecordedAt,
    day5RecordedAt: day5?.completedDate ?? null,
    day10RecordedAt: day10?.completedDate ?? null,
  });
}

function getLocalizedRowTitle(row: MonitoringListRow, isFil: boolean): string {
  if (!isFil) return row.source.title;
  if (row.source.fruitNameFil && row.source.title === row.source.fruitNameEn) {
    return row.source.fruitNameFil;
  }
  return row.source.title;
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
  onNewSession: _onNewSession,
  onCreateSession,
  onDelete,
  onDeleteSession,
  onOpenHistory,
  activeFilter: controlledFilter,
  onSelectFilter,
  embedded = false,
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
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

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

  const loadingCard = (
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
  );

  const content = (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {!embedded ? (
        <GreenTopCell
          title={t.monitoringListTitle}
          subtitle={t.monitoringListSubtitle}
          rightAction={
            onOpenHistory ? (
              <BtnSubtle
                label={t.tabHistory}
                textColor="#ffffff"
                onPress={onOpenHistory}
                accessibilityLabel={t.tabHistory}
                style={styles.topActionBtn}
              />
            ) : undefined
          }
        />
      ) : null}

      <Row gap={SPACING.sm} wrap>
        <BtnOutline
          label={t.monitoringNewSession}
          icon={<Icon name={createOpen ? 'close' : 'plus'} size={18} color="#154d2e" />}
          onPress={() => {
            setCreateOpen((prev) => !prev);
            setLabelError(undefined);
          }}
          style={[styles.actionBtn, createOpen && styles.actionBtnActive]}
        />
        {onScan && rows.length > 0 ? (
          <BtnForestFull
            label={t.monitoringListNewPhoto}
            icon={<Icon name="camera" size={18} color="#ffffff" />}
            onPress={onScan}
            style={styles.actionBtn}
          />
        ) : null}
      </Row>

      {createOpen ? (
        <FrostedCard testID="monitoring-create-card" accentBorder="forest">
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
                  const focusId = `crop-${crop}`;
                  return (
                    <Pressable
                      key={crop}
                      accessibilityRole="button"
                      accessibilityLabel={cropLabel}
                      accessibilityState={{ selected }}
                      onPress={() => setSelectedCrop(crop)}
                      onFocus={() => setFocusedKey(focusId)}
                      onBlur={() => setFocusedKey((prev) => (prev === focusId ? null : prev))}
                      style={({ pressed }) => [
                        styles.cropChip,
                        selected && styles.cropChipSelected,
                        focusedKey === focusId && styles.focused,
                        pressed && styles.pressed,
                      ]}
                    >
                      <CropCircleAvatar crop={crop} size={28} backgroundColor="#eaf4ed" />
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

            <BtnForestFull
              label={t.monitoringStartDay1Scan}
              icon={<Icon name="camera" size={18} color="#ffffff" />}
              onPress={handleCreateSubmit}
            />
          </Col>
        </FrostedCard>
      ) : null}

      <View style={styles.filterBar}>
        {filterOptions.map((option) => {
          const selected = activeFilter === option.key;
          const focusId = `filter-${option.key}`;
          return (
            <Pressable
              key={option.key}
              accessibilityRole="button"
              accessibilityLabel={option.label}
              accessibilityState={{ selected }}
              onPress={() => handleSelectFilter(option.key)}
              onFocus={() => setFocusedKey(focusId)}
              onBlur={() => setFocusedKey((prev) => (prev === focusId ? null : prev))}
              style={({ pressed }) => [
                styles.filterPill,
                selected ? styles.filterPillSelected : styles.filterPillUnselected,
                focusedKey === focusId && styles.focused,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.filterPillText,
                  selected ? styles.filterPillTextSelected : styles.filterPillTextUnselected,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? loadingCard : null}

      {!loading && error && rows.length === 0 ? (
        <FrostedCard testID="error-state" accentBorder="severe">
          <View accessibilityRole="alert" accessibilityLiveRegion="polite">
            <Col gap={SPACING.md}>
              <Row gap={SPACING.sm} align="flex-start">
                <Icon name="warning" size={20} color="#b91c1c" />
                <AppText variant="secondarySemi" color="#b91c1c" style={[styles.flexText, styles.justified]}>
                  {t.monitoringListError}
                </AppText>
              </Row>
              {onRetry ? <BtnOutline label={t.retry} onPress={onRetry} /> : null}
            </Col>
          </View>
        </FrostedCard>
      ) : !loading && rows.length === 0 ? (
        <FrostedCard testID="empty-state">
          <Col gap={SPACING.md} align="center">
            <View style={styles.emptyIconCircle}>
              <Icon name="leaf" size={24} color="#154d2e" />
            </View>
            <Col gap={SPACING.xs} align="center" style={styles.emptyTextCol}>
              <AppText variant="heading" center accessibilityRole="header">
                {t.monitoringListEmpty}
              </AppText>
              <AppText variant="body" color={COLORS.textSecondary} style={styles.justified}>
                {t.monitoringListEmptyDetail}
              </AppText>
            </Col>
            {onScan ? (
              <BtnForestFull
                label={t.monitoringListNewPhoto}
                icon={<Icon name="camera" size={18} color="#ffffff" />}
                onPress={onScan}
              />
            ) : null}
          </Col>
        </FrostedCard>
      ) : rows.length > 0 && visibleRows.length === 0 ? (
        <FrostedCard testID="empty-state">
          <Col gap={SPACING.sm} align="center" style={styles.emptyTextCol}>
            <View style={styles.emptyIconCircle}>
              <Icon name="search" size={24} color="#154d2e" />
            </View>
            <AppText variant="heading" center accessibilityRole="header">
              {t.monitoringListEmpty}
            </AppText>
            <AppText variant="body" color={COLORS.textSecondary} style={styles.justified}>
              {t.monitoringListSubtitle}
            </AppText>
          </Col>
        </FrostedCard>
      ) : visibleRows.length > 0 ? (
        <Col gap={SPACING.sm}>
          {visibleRows.map(({ row, progress, completed }) => {
            const displayTitle = getLocalizedRowTitle(row, isFil);
            const cropSubtitle = isFil ? row.source.fruitNameFil : row.source.fruitNameEn;
            const startLabel = row.source.timeLabel || t.monitoringListDateUnavailable;
            const openFocusId = `open-${row.id}`;
            const cropKey =
              row.source.fruitKey && isSupportedCrop(row.source.fruitKey)
                ? row.source.fruitKey
                : 'unknown';

            return (
              <FrostedCard key={row.id} style={styles.sessionCard}>
                <Col gap={SPACING.sm}>
                  <Row gap={SPACING.xs} align="center" justify="space-between">
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t.monitoringListOpen(displayTitle)}
                      onPress={() => onOpen?.(row.sourceScanId)}
                      onFocus={() => setFocusedKey(openFocusId)}
                      onBlur={() => setFocusedKey((prev) => (prev === openFocusId ? null : prev))}
                      style={({ pressed }) => [
                        styles.cardMainPress,
                        focusedKey === openFocusId && styles.focusedCardPress,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Row gap={SPACING.sm} align="center" style={styles.flexText}>
                        <CropCircleAvatar
                          crop={cropKey}
                          size={44}
                          backgroundColor="#eaf4ed"
                        />
                        <Col gap={3} style={styles.flexText}>
                          <Text style={styles.sessionTitle} numberOfLines={1}>
                            {displayTitle}
                          </Text>
                          <Text style={[styles.sessionSubtitle, styles.justified]} numberOfLines={2}>
                            {cropSubtitle && cropSubtitle !== displayTitle
                              ? `${cropSubtitle} · ${t.monitoringListStarted(startLabel)}`
                              : t.monitoringListStarted(startLabel)}
                          </Text>
                        </Col>
                      </Row>
                    </Pressable>

                    {onDeleteSession || onDelete ? (
                      <BtnSubtle
                        label={t.delete}
                        textColor={COLORS.error}
                        accessibilityLabel={t.monitoringDeleteSessionLabel(displayTitle)}
                        onPress={() => setPendingDeleteRow(row)}
                        style={styles.deleteBtn}
                      />
                    ) : null}
                  </Row>

                  <Row justify="space-between" align="center" gap={SPACING.sm} wrap>
                    <StatusBadge
                      variant={completed ? 'healthy' : 'warning'}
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
              </FrostedCard>
            );
          })}
        </Col>
      ) : null}
    </ScrollView>
  );

  const dialog = (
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
          if (onDelete && onDelete !== onDeleteSession) {
            onDelete(pendingDeleteRow.id);
          }
        }
        setPendingDeleteRow(null);
      }}
    />
  );

  if (embedded) {
    return (
      <View style={[styles.embeddedRoot, style]}>
        {content}
        {dialog}
      </View>
    );
  }

  return (
    <Screen style={style}>
      {content}
      {dialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  embeddedRoot: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    padding: 14,
    paddingBottom: SPACING.xl,
    gap: 12,
  },
  topActionBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: 999,
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 12,
  },
  actionBtn: {
    flex: 1,
    flexBasis: 150,
    width: undefined,
    minHeight: 48,
  },
  actionBtnActive: {
    backgroundColor: COLORS.primarySurface,
  },
  filterBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingVertical: 2,
    alignItems: 'center',
  },
  filterPill: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPillSelected: {
    backgroundColor: '#154d2e',
  },
  filterPillUnselected: {
    backgroundColor: '#e2e8f0',
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: '700',
    fontFamily: FONTS.bold,
  },
  filterPillTextSelected: {
    color: '#ffffff',
  },
  filterPillTextUnselected: {
    color: '#334155',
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
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#eaf4ed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTextCol: {
    alignSelf: 'stretch',
  },
  sessionCard: {
    padding: 14,
  },
  cardMainPress: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
  },
  focusedCardPress: {
    borderWidth: 2,
    borderColor: COLORS.focus,
    paddingHorizontal: SPACING.xs,
  },
  sessionTitle: {
    fontSize: 15,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#154d2e',
  },
  sessionSubtitle: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  deleteBtn: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 10,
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
    backgroundColor: '#154d2e',
  },
  flexText: {
    flex: 1,
  },
  justified: {
    textAlign: 'justify',
  },
  focused: {
    borderWidth: 2,
    borderColor: COLORS.focus,
  },
  pressed: {
    opacity: 0.78,
  },
});
