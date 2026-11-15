import React, { useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import type { SupportedCrop } from '../../core/config/cropMatrix';
import {
  AppText,
  Badge,
  type BadgeVariant,
  Card,
  Col,
  COLORS,
  CropIllustration,
  Dialog,
  EmptyState,
  ErrorState,
  FONTS,
  Header,
  Icon,
  IconButton,
  LoadingState,
  RADIUS,
  Row,
  Screen,
  SEVERITY_TOKENS,
  Snackbar,
  SPACING,
  useLanguage,
  useT,
} from '../../ui';
import type { ScanGroup, ScanSummary } from '../viewModels';

export interface HistoryFilter {
  /** Stable across languages; the label is what changes. */
  key: string;
  label: string;
}

export interface HistoryScreenProps {
  groups: ScanGroup[];
  /** Total number of stored local scans before filtering. */
  allCount?: number;
  filters: HistoryFilter[];
  activeFilterKey: string;
  totalLabel: string;
  /** null when the search field is closed. */
  query: string | null;
  onChangeQuery: (query: string) => void;
  onFilter: (key: string) => void;
  onOpenScan: (id: string) => void;
  /** Soft-deletes a scan into 15-day Trash. */
  onDeleteScan?: (id: string) => void;
  /** Restores a scan after undo on the snackbar. */
  onUndoDeleteScan?: (id: string) => void;
  /** Triggered when empty state offers to scan. */
  onScan?: () => void;
  /** Top cell Home / Back action */
  onBack?: () => void;
  onHome?: () => void;
  onBackHome?: () => void;
  /** True when embedded inside RecordsScreen (suppresses duplicate Header). */
  embedded?: boolean;
  /** True if currently fetching or syncing. */
  loading?: boolean;
  /** True if device is explicitly offline. */
  offline?: boolean;
  /** A read/sync error message. */
  error?: string | null;
  /** Triggered when the user presses Retry on an error banner. */
  onRetry?: () => void;
}

function asSupportedCrop(fruitKey: string | null | undefined): SupportedCrop | null {
  if (fruitKey === 'mango' || fruitKey === 'banana' || fruitKey === 'papaya') {
    return fruitKey;
  }
  return null;
}

function localizedScanTitle(scan: ScanSummary, isFil: boolean, unknownFruit: string): string {
  if (isFil && scan.fruitNameFil) return scan.fruitNameFil;
  if (!isFil && scan.fruitNameEn) return scan.fruitNameEn;
  if (!scan.fruitKey && (scan.title === 'Unidentified' || !scan.title)) return unknownFruit;
  return scan.title;
}

function localizedScanDetail(scan: ScanSummary, noModelLabel: string): string {
  if (!scan.detail || scan.detail === 'No disease model' || scan.detail.includes('no model installed')) {
    return noModelLabel;
  }
  return scan.detail;
}

function filterCrop(key: string): SupportedCrop | undefined {
  const lower = key.toLowerCase();
  if (lower === 'mango' || lower === 'banana' || lower === 'papaya') return lower;
  return undefined;
}

function statusBadgeProps(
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

export function HistoryScreen(props: HistoryScreenProps) {
  const {
    groups,
    filters,
    activeFilterKey,
    query,
    embedded = false,
    onDeleteScan,
    onUndoDeleteScan,
  } = props;
  const language = useLanguage();
  const isFil = language === 'FIL';
  const t = useT();

  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [searchFocused, setSearchFocused] = useState(false);
  const [focusedRowId, setFocusedRowId] = useState<string | null>(null);
  const [focusedFilterKey, setFocusedFilterKey] = useState<string | null>(null);
  const [pendingDeleteScan, setPendingDeleteScan] = useState<ScanSummary | null>(null);
  const [lastDeletedScan, setLastDeletedScan] = useState<ScanSummary | null>(null);

  const effectiveFilters = useMemo<HistoryFilter[]>(() => {
    if (filters.length > 0) return filters;
    return [
      { key: 'All', label: t.filterAll },
      { key: 'Mango', label: t.filterMango },
      { key: 'Banana', label: t.filterBanana },
      { key: 'Papaya', label: t.filterPapaya },
    ];
  }, [filters, t]);

  const firstKey = effectiveFilters[0]?.key ?? 'All';
  const empty = groups.every(g => g.scans.length === 0);
  const filtered =
    (query !== null && query.trim() !== '') ||
    activeFilterKey.toLowerCase() !== firstKey.toLowerCase();

  const handleConfirmSoftDelete = () => {
    if (!pendingDeleteScan || !onDeleteScan) {
      setPendingDeleteScan(null);
      return;
    }
    const target = pendingDeleteScan;
    setPendingDeleteScan(null);
    onDeleteScan(target.id);
    setLastDeletedScan(target);
  };

  const handleUndoSoftDelete = () => {
    if (!lastDeletedScan) return;
    const id = lastDeletedScan.id;
    setLastDeletedScan(null);
    onUndoDeleteScan?.(id);
  };

  const body = (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      {props.offline ? (
        <Card style={styles.offlineBanner} testID="history-offline-banner">
          <Row gap={SPACING.sm} align="center">
            <Icon name="wifiOff" size={18} color={COLORS.primary} />
            <AppText variant="secondary" color={COLORS.text} style={styles.flexText}>
              {t.offlineBanner}
            </AppText>
          </Row>
        </Card>
      ) : null}

      {/* Search bar */}
      <View
        style={[
          styles.searchContainer,
          searchFocused && styles.searchContainerFocused,
        ]}
      >
        <Icon name="search" size={18} color={COLORS.textSecondary} />
        <TextInput
          value={query ?? ''}
          onChangeText={props.onChangeQuery}
          placeholder={t.searchScans}
          placeholderTextColor={COLORS.textLight}
          accessibilityLabel={t.searchScans}
          accessibilityRole="search"
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
          style={styles.searchInput}
          returnKeyType="search"
        />
        {query && query.length > 0 ? (
          <IconButton
            icon="close"
            accessibilityLabel={t.a11yClose}
            onPress={() => props.onChangeQuery('')}
            size={48}
            color={COLORS.textSecondary}
          />
        ) : null}
      </View>

      {/* Filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
        accessibilityRole="tablist"
      >
        {effectiveFilters.map(f => {
          const isSelected = activeFilterKey.toLowerCase() === f.key.toLowerCase();
          const isFocused = focusedFilterKey === f.key;
          const crop = filterCrop(f.key);
          return (
            <Pressable
              key={f.key}
              accessibilityRole="tab"
              accessibilityLabel={f.label}
              accessibilityState={{ selected: isSelected }}
              onPress={() => props.onFilter(f.key)}
              onFocus={() => setFocusedFilterKey(f.key)}
              onBlur={() => setFocusedFilterKey(cur => (cur === f.key ? null : cur))}
              style={({ pressed }) => [
                styles.filterChip,
                isSelected && styles.filterChipSelected,
                pressed && !isSelected && styles.filterChipPressed,
                isFocused && styles.filterChipFocused,
              ]}
            >
              {crop ? <CropIllustration crop={crop} size={22} /> : null}
              <AppText
                variant="secondarySemi"
                color={isSelected ? COLORS.cardSurface : COLORS.text}
              >
                {f.label}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      {props.totalLabel ? (
        <AppText variant="secondary" color={COLORS.textSecondary}>
          {props.totalLabel}
        </AppText>
      ) : null}

      {props.loading ? <LoadingState label={t.historyLoading} /> : null}

      {props.error ? (
        <ErrorState
          title={t.historyReadError}
          retryLabel={props.onRetry ? t.retry : undefined}
          onRetry={props.onRetry}
        />
      ) : null}

      {!props.loading && !props.error && empty ? (
        <EmptyState
          icon={filtered ? 'search' : 'camera'}
          title={filtered ? t.noScansMatch : t.noScansYet}
          description={filtered ? t.noScansMatchBlurb : t.noScansYetBlurb}
          actionLabel={filtered ? t.filterAll : props.onScan ? t.openCamera : undefined}
          onAction={
            filtered
              ? () => {
                  props.onFilter(firstKey);
                  props.onChangeQuery('');
                }
              : props.onScan
          }
        />
      ) : null}

      {!props.loading && !empty ? (
        <Col gap={SPACING.md} accessibilityRole="list">
          {groups.map(group => {
            if (group.scans.length === 0) return null;
            return (
              <Col key={group.label} gap={SPACING.sm}>
                <AppText variant="secondarySemi" color={COLORS.textSecondary} accessibilityRole="header">
                  {group.label}
                </AppText>
                {group.scans.map(scan => {
                  const title = localizedScanTitle(scan, isFil, t.unknownFruit);
                  const detail = localizedScanDetail(scan, t.scanNoDiseaseModel);
                  const crop = asSupportedCrop(scan.fruitKey);
                  const hasPhoto = Boolean(scan.imageUri) && !imageErrors[scan.id];
                  const isFocused = focusedRowId === scan.id;
                  const badge = statusBadgeProps(scan.status, t);

                  return (
                    <Card key={scan.id} style={styles.rowCard}>
                      <Row gap={SPACING.sm} align="center">
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`${title}, ${detail}, ${scan.timeLabel}`}
                          onPress={() => props.onOpenScan(scan.id)}
                          onFocus={() => setFocusedRowId(scan.id)}
                          onBlur={() => setFocusedRowId(cur => (cur === scan.id ? null : cur))}
                          style={({ pressed }) => [
                            styles.rowPressable,
                            pressed && styles.rowPressed,
                            isFocused && styles.rowFocused,
                          ]}
                        >
                          <View style={styles.thumbBox}>
                            {hasPhoto ? (
                              <Image
                                source={{ uri: scan.imageUri }}
                                style={styles.thumbImage}
                                onError={() => setImageErrors(prev => ({ ...prev, [scan.id]: true }))}
                                accessibilityIgnoresInvertColors
                              />
                            ) : crop ? (
                              <CropIllustration crop={crop} size={36} />
                            ) : (
                              <Icon name="camera" size={22} color={COLORS.primary} />
                            )}
                          </View>

                          <Col style={styles.rowBody} gap={4}>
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
                            <AppText variant="secondary" color={COLORS.textSecondary} numberOfLines={2}>
                              {detail}
                            </AppText>
                            <AppText variant="secondary" color={COLORS.textLight}>
                              {scan.timeLabel}
                            </AppText>
                          </Col>
                        </Pressable>

                        {onDeleteScan ? (
                          <IconButton
                            icon="trash"
                            accessibilityLabel={`${t.delete} ${title}`}
                            onPress={() => setPendingDeleteScan(scan)}
                            size={48}
                            color={COLORS.error}
                          />
                        ) : null}
                      </Row>
                    </Card>
                  );
                })}
              </Col>
            );
          })}
        </Col>
      ) : null}
    </ScrollView>
  );

  const overlays = (
    <>
      <Dialog
        visible={pendingDeleteScan !== null}
        title={t.softDeleteConfirmTitle}
        body={t.softDeleteConfirmBody}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        destructive
        onConfirm={handleConfirmSoftDelete}
        onCancel={() => setPendingDeleteScan(null)}
        testID="history-delete-dialog"
      />
      <Snackbar
        visible={lastDeletedScan !== null}
        message={t.movedToTrashNotice}
        actionLabel={onUndoDeleteScan ? t.undoAction : undefined}
        onAction={onUndoDeleteScan ? handleUndoSoftDelete : undefined}
        onDismiss={() => setLastDeletedScan(null)}
        testID="history-undo-snackbar"
      />
    </>
  );

  if (embedded) {
    return (
      <View style={styles.embeddedRoot} testID="history-screen">
        {body}
        {overlays}
      </View>
    );
  }

  return (
    <Screen testID="history-screen">
      <Header
        title={t.tabHistory}
        onBack={props.onBack ?? props.onBackHome ?? props.onHome}
        backLabel={t.goBack}
      />
      {body}
      {overlays}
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
    padding: SPACING.md,
    gap: SPACING.md,
  },
  offlineBanner: {
    backgroundColor: COLORS.primarySurface,
    borderColor: COLORS.primary,
  },
  flexText: {
    flex: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingLeft: SPACING.md,
    paddingRight: SPACING.xs,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.cardSurface,
    gap: SPACING.sm,
  },
  searchContainerFocused: {
    borderColor: COLORS.focus,
    borderWidth: 2,
  },
  searchInput: {
    flex: 1,
    minHeight: 48,
    fontSize: 16,
    fontFamily: FONTS.regular,
    color: COLORS.text,
  },
  filterRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    paddingVertical: 2,
  },
  filterChip: {
    minHeight: 48,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.cardSurface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  filterChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipPressed: {
    backgroundColor: COLORS.primarySurface,
  },
  filterChipFocused: {
    borderColor: COLORS.focus,
    borderWidth: 2,
  },
  rowCard: {
    padding: SPACING.sm,
  },
  rowPressable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    minHeight: 56,
    padding: SPACING.xs,
    borderRadius: RADIUS.md,
  },
  rowPressed: {
    backgroundColor: COLORS.primarySurface,
  },
  rowFocused: {
    borderWidth: 2,
    borderColor: COLORS.focus,
  },
  thumbBox: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImage: {
    width: 52,
    height: 52,
  },
  rowBody: {
    flex: 1,
  },
});
