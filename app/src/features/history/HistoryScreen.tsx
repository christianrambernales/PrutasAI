import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { isSupportedCrop, type SupportedCrop } from '../../core/config/cropMatrix';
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
  FrostedCard,
  GreenTopCell,
  Icon,
  IconButton,
  RADIUS,
  Row,
  Screen,
  Snackbar,
  SPACING,
  StatusBadge,
  type StatusBadgeVariant,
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
  return isSupportedCrop(lower) ? lower : undefined;
}

function scanStatusBadge(
  status: ScanSummary['status'],
  t: ReturnType<typeof useT>,
): { variant: StatusBadgeVariant; label: string } {
  const normalized = status === 'early' ? 'mild' : status;
  switch (normalized) {
    case 'mild':
      return { variant: 'warning', label: t.severityMild };
    case 'moderate':
      return { variant: 'warning', label: t.severityModerate };
    case 'severe':
      return { variant: 'severe', label: t.severitySevere };
    case 'healthy':
      return { variant: 'healthy', label: t.severityHealthy };
    default:
      return { variant: 'offline', label: t.severityUndetermined };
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

  const backTarget = props.onBack ?? props.onBackHome ?? props.onHome;

  const body = (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {!embedded ? (
        <GreenTopCell
          title={t.tabHistory}
          subtitle={
            isFil
              ? 'Nakaimbak nang lokal sa device na ito'
              : 'Stored locally on this device'
          }
          rightAction={
            backTarget ? (
              <BtnSubtle
                label={t.goBack}
                accessibilityLabel={t.goBack}
                textColor="#ffffff"
                onPress={backTarget}
                style={styles.topBackBtn}
              />
            ) : undefined
          }
        />
      ) : null}

      {props.offline ? (
        <FrostedCard accentBorder="forest" style={styles.offlineBanner} testID="history-offline-banner">
          <Row gap={SPACING.sm} align="center">
            <Icon name="wifiOff" size={18} color="#154d2e" />
            <AppText variant="secondary" color={COLORS.text} style={[styles.flexText, styles.justified]}>
              {t.offlineBanner}
            </AppText>
          </Row>
        </FrostedCard>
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
            color={COLORS.textSecondary}
          />
        ) : null}
      </View>

      {/* Filter chips (zero emojis) */}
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
                isSelected ? styles.filterChipSelected : styles.filterChipDefault,
                pressed && !isSelected && styles.filterChipPressed,
                isFocused && styles.filterChipFocused,
              ]}
            >
              {crop ? (
                <CropCircleAvatar
                  crop={crop}
                  size={22}
                  backgroundColor={isSelected ? '#ffffff' : '#eaf4ed'}
                />
              ) : null}
              <Text
                style={[
                  styles.filterChipText,
                  isSelected ? styles.filterChipTextSelected : styles.filterChipTextDefault,
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {props.totalLabel ? (
        <AppText variant="secondary" color={COLORS.textSecondary}>
          {props.totalLabel}
        </AppText>
      ) : null}

      {props.loading ? (
        <FrostedCard testID="loading-state">
          <View
            accessibilityRole="progressbar"
            accessibilityLabel={t.historyLoading}
            accessibilityState={{ busy: true }}
            accessibilityLiveRegion="polite"
          >
            <Row gap={SPACING.md} align="center">
              <ActivityIndicator size="small" color={COLORS.primary} />
              <AppText variant="bodySemi">{t.historyLoading}</AppText>
            </Row>
          </View>
        </FrostedCard>
      ) : null}

      {props.error ? (
        <FrostedCard testID="error-state" accentBorder="severe">
          <View accessibilityRole="alert" accessibilityLiveRegion="polite">
            <Col gap={SPACING.sm}>
              <Row gap={SPACING.sm} align="flex-start">
                <Icon name="warning" size={20} color={COLORS.error} />
                <AppText variant="secondarySemi" color={COLORS.error} style={[styles.flexText, styles.justified]}>
                  {t.historyReadError}
                </AppText>
              </Row>
              {props.onRetry ? (
                <BtnOutline label={t.retry} onPress={props.onRetry} />
              ) : null}
            </Col>
          </View>
        </FrostedCard>
      ) : null}

      {!props.loading && !props.error && empty ? (
        <FrostedCard testID="empty-state">
          <Col gap={SPACING.md} align="center">
            <View style={styles.emptyIconCircle}>
              <Icon name={filtered ? 'search' : 'camera'} size={24} color="#154d2e" />
            </View>
            <Col gap={SPACING.xs} align="center" style={styles.emptyTextCol}>
              <AppText variant="heading" center accessibilityRole="header">
                {filtered ? t.noScansMatch : t.noScansYet}
              </AppText>
              <AppText variant="body" color={COLORS.textSecondary} style={styles.justified}>
                {filtered ? t.noScansMatchBlurb : t.noScansYetBlurb}
              </AppText>
            </Col>
            {filtered ? (
              <BtnForestFull
                label={t.filterAll}
                onPress={() => {
                  props.onFilter(firstKey);
                  props.onChangeQuery('');
                }}
              />
            ) : props.onScan ? (
              <BtnForestFull
                label={t.openCamera}
                icon={<Icon name="camera" size={18} color="#ffffff" />}
                onPress={props.onScan}
              />
            ) : null}
          </Col>
        </FrostedCard>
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
                  const crop =
                    scan.fruitKey && isSupportedCrop(scan.fruitKey) ? scan.fruitKey : 'unknown';
                  const hasPhoto = Boolean(scan.imageUri) && !imageErrors[scan.id];
                  const isFocused = focusedRowId === scan.id;
                  const badge = scanStatusBadge(scan.status, t);

                  return (
                    <FrostedCard key={scan.id} style={styles.rowCard}>
                      <Row gap={SPACING.xs} align="center">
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
                          {hasPhoto ? (
                            <Image
                              source={{ uri: scan.imageUri }}
                              style={styles.thumbImage}
                              onError={() => setImageErrors(prev => ({ ...prev, [scan.id]: true }))}
                              accessibilityIgnoresInvertColors
                            />
                          ) : imageErrors[scan.id] ? (
                            <View style={styles.errorThumbBox}>
                              <AppText variant="xs" color={COLORS.textSecondary} center numberOfLines={2}>
                                {t.localPhotoUnavailable}
                              </AppText>
                            </View>
                          ) : (
                            <CropCircleAvatar
                              crop={crop}
                              size={44}
                              backgroundColor="#eaf4ed"
                            />
                          )}

                          <Col style={styles.rowBody} gap={4}>
                            <Row gap={SPACING.xs} align="center" wrap>
                              <Text style={styles.cropTitle} numberOfLines={1}>
                                {title}
                              </Text>
                              <StatusBadge variant={badge.variant} label={badge.label} />
                            </Row>
                            <Text style={[styles.findingText, styles.justified]} numberOfLines={2}>
                              {detail}
                            </Text>
                            <Text style={styles.recordMeta}>{scan.timeLabel}</Text>
                          </Col>
                        </Pressable>

                        {onDeleteScan ? (
                          <BtnSubtle
                            label={t.delete}
                            accessibilityLabel={`${t.delete} ${title}`}
                            textColor={COLORS.error}
                            onPress={() => setPendingDeleteScan(scan)}
                            style={styles.deleteBtn}
                          />
                        ) : null}
                      </Row>
                    </FrostedCard>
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
    padding: 14,
    gap: 12,
    paddingBottom: SPACING.xl,
  },
  topBackBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: 999,
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 12,
  },
  offlineBanner: {
    backgroundColor: COLORS.primarySurface,
  },
  flexText: {
    flex: 1,
  },
  justified: {
    textAlign: 'justify',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingLeft: SPACING.md,
    paddingRight: SPACING.xs,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(21, 77, 46, 0.2)',
    backgroundColor: '#ffffff',
    gap: SPACING.sm,
  },
  searchContainerFocused: {
    borderColor: COLORS.focus,
    borderWidth: 2,
  },
  searchInput: {
    flex: 1,
    minHeight: 48,
    fontSize: 15,
    fontFamily: FONTS.regular,
    color: COLORS.text,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
    alignItems: 'center',
  },
  filterChip: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  filterChipDefault: {
    backgroundColor: '#e2e8f0',
  },
  filterChipSelected: {
    backgroundColor: '#154d2e',
  },
  filterChipPressed: {
    backgroundColor: COLORS.primarySurface,
  },
  filterChipFocused: {
    borderColor: COLORS.focus,
    borderWidth: 2,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '700',
    fontFamily: FONTS.bold,
  },
  filterChipTextDefault: {
    color: '#334155',
  },
  filterChipTextSelected: {
    color: '#ffffff',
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
  rowCard: {
    padding: 12,
  },
  rowPressable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 56,
    padding: 4,
    borderRadius: RADIUS.md,
  },
  rowPressed: {
    backgroundColor: COLORS.primarySurface,
  },
  rowFocused: {
    borderWidth: 2,
    borderColor: COLORS.focus,
  },
  thumbImage: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#eaf4ed',
    flexShrink: 0,
  },
  errorThumbBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
    flexShrink: 0,
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
  },
  cropTitle: {
    fontSize: 14,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#154d2e',
    flexShrink: 1,
  },
  findingText: {
    fontSize: 13,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  recordMeta: {
    fontSize: 11,
    fontFamily: FONTS.regular,
    color: COLORS.textLight,
  },
  deleteBtn: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 10,
  },
});
