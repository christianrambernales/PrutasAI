import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { isSupportedCrop } from '../../core/config/cropMatrix';
import type { ConversationSummary } from '../../core/db/repositories/conversations';
import { RETENTION_DAYS } from '../../core/sync/purgeTrash';
import {
  AppText,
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
  Row,
  Screen,
  SPACING,
  StatusBadge,
  useLanguage,
  useT,
} from '../../ui';
import type { Language } from '../../ui/i18n/strings';
import type { ScanSummary } from '../viewModels';

export interface TrashItem {
  id: string;
  title: string;
  titleEn?: string;
  deletedDate?: string;
  deletedDateEn?: string;
  deletedDateFil?: string;
}

export interface TrashScreenProps {
  conversations?: ConversationSummary[];
  scans?: ScanSummary[];
  trashedItems?: TrashItem[];
  onRestore: (uuids: string[]) => Promise<void> | void;
  onDeleteForever?: (uuids: string[]) => Promise<void>;
  onRestoreScan?: (uuids: string[]) => Promise<void> | void;
  onDeleteScanForever?: (uuids: string[]) => Promise<void>;
  now?: () => Date;
  onBack?: () => void;
  language?: Language;
}

interface NormalizedTrashRow {
  kind: 'scan' | 'chat';
  id: string;
  title: string;
  retentionLabel: string;
  fruitKey?: string | null;
}

function daysLeft(deletedAt: string, now: Date): number {
  const elapsedMs = now.getTime() - new Date(deletedAt).getTime();
  const remaining = RETENTION_DAYS - Math.floor(elapsedMs / (24 * 60 * 60 * 1000));
  return Math.max(0, remaining);
}

function localizedScanTitle(scan: ScanSummary, isFil: boolean, fallback: string): string {
  if (isFil && scan.fruitNameFil) return scan.fruitNameFil;
  if (!isFil && scan.fruitNameEn) return scan.fruitNameEn;
  return scan.title || fallback;
}

export function TrashScreen({
  conversations = [],
  scans = [],
  trashedItems,
  onRestore,
  onDeleteForever,
  onRestoreScan,
  onDeleteScanForever,
  now = () => new Date(),
  onBack,
  language,
}: TrashScreenProps) {
  const t = useT();
  const contextLang = useLanguage();
  const currentLang = language ?? contextLang;
  const isFil = currentLang === 'FIL';

  const [busy, setBusy] = useState(false);
  const [failedId, setFailedId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<NormalizedTrashRow | null>(null);

  const scanRows = useMemo<NormalizedTrashRow[]>(
    () =>
      scans.map(scan => {
        const days = daysLeft(scan.deletedAt ?? scan.createdAtIso ?? now().toISOString(), now());
        return {
          kind: 'scan',
          id: scan.id,
          title: localizedScanTitle(scan, isFil, t.unknownFruit),
          retentionLabel: t.daysLeft(days),
          fruitKey: scan.fruitKey,
        };
      }),
    [scans, isFil, now, t],
  );

  const chatRows = useMemo<NormalizedTrashRow[]>(() => {
    if (trashedItems && trashedItems.length > 0 && conversations.length === 0) {
      return trashedItems.map(it => ({
        kind: 'chat',
        id: it.id,
        title: (isFil && it.title) || it.titleEn || it.title,
        retentionLabel:
          (isFil ? it.deletedDateFil : it.deletedDateEn) ||
          it.deletedDate ||
          t.daysLeft(RETENTION_DAYS),
      }));
    }
    return conversations.map(c => {
      const days = daysLeft(c.deletedAt ?? c.updatedAt, now());
      return {
        kind: 'chat',
        id: c.uuid,
        title: c.title,
        retentionLabel: t.daysLeft(days),
      };
    });
  }, [trashedItems, conversations, isFil, now, t]);

  const totalCount = scanRows.length + chatRows.length;

  const handleRestoreRow = async (row: NormalizedTrashRow) => {
    if (busy) return;
    setBusy(true);
    setFailedId(null);
    try {
      const action = row.kind === 'scan' ? onRestoreScan : onRestore;
      if (action) {
        const res = action([row.id]);
        if (res instanceof Promise) await res;
      }
    } catch {
      setFailedId(row.id);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete || busy) return;
    const target = pendingDelete;
    setBusy(true);
    setFailedId(null);
    try {
      const action = target.kind === 'scan' ? onDeleteScanForever : onDeleteForever;
      if (action) {
        await action([target.id]);
      }
      setPendingDelete(null);
    } catch {
      setPendingDelete(null);
      setFailedId(target.id);
    } finally {
      setBusy(false);
    }
  };

  const renderSection = (sectionTitle: string, rows: NormalizedTrashRow[]) => {
    if (rows.length === 0) return null;
    return (
      <Col gap={SPACING.sm}>
        <AppText variant="secondarySemi" color={COLORS.textSecondary} accessibilityRole="header">
          {sectionTitle}
        </AppText>
        <Col accessibilityRole="list" accessibilityLiveRegion="polite" gap={SPACING.sm}>
          {rows.map(row => {
            const hasFailed = failedId === row.id;
            const canDelete =
              row.kind === 'scan' ? Boolean(onDeleteScanForever) : Boolean(onDeleteForever);
            const crop =
              row.fruitKey && isSupportedCrop(row.fruitKey) ? row.fruitKey : 'unknown';

            return (
              <FrostedCard key={`${row.kind}-${row.id}`} style={styles.itemCard}>
                <Col gap={SPACING.sm}>
                  <Row gap={SPACING.sm} align="center">
                    {row.kind === 'scan' ? (
                      <CropCircleAvatar
                        crop={crop}
                        size={44}
                        backgroundColor="#eaf4ed"
                      />
                    ) : (
                      <View style={styles.chatThumb}>
                        <Icon name="chat" size={20} color="#154d2e" />
                      </View>
                    )}
                    <Col style={styles.rowInfo} gap={4}>
                      <Text style={styles.itemTitle} numberOfLines={2}>
                        {row.title}
                      </Text>
                      <StatusBadge variant="warning" label={row.retentionLabel} />
                    </Col>
                  </Row>

                  <Row gap={SPACING.sm} wrap align="center">
                    <BtnOutline
                      label={hasFailed ? t.retry : t.restore}
                      icon={<Icon name="refresh" size={18} color="#154d2e" />}
                      disabled={busy}
                      accessibilityLabel={hasFailed ? t.retry : `${t.restore} ${row.title}`}
                      onPress={() => void handleRestoreRow(row)}
                      style={styles.restoreBtn}
                    />
                    {canDelete ? (
                      <BtnSubtle
                        label={t.deleteForever}
                        textColor={COLORS.error}
                        disabled={busy}
                        accessibilityLabel={`${t.deleteForever} ${row.title}`}
                        onPress={() => setPendingDelete(row)}
                        style={styles.deleteBtn}
                      />
                    ) : null}
                  </Row>
                </Col>
              </FrostedCard>
            );
          })}
        </Col>
      </Col>
    );
  };

  return (
    <Screen testID="trash-screen">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <GreenTopCell
          title={t.titleTrash}
          subtitle={t.trashSubtitle}
          rightAction={
            onBack ? (
              <BtnSubtle
                label={t.goBack}
                textColor="#ffffff"
                onPress={onBack}
                accessibilityLabel={t.goBack}
                style={styles.backBtn}
              />
            ) : undefined
          }
        />

        <FrostedCard
          surfaceColor={COLORS.warningSurface}
          accentBorder="amber"
          style={styles.noticeCard}
        >
          <Row gap={SPACING.sm} align="center">
            <Icon name="calendar" size={20} color={COLORS.warning} />
            <AppText
              variant="secondary"
              color={COLORS.text}
              style={[styles.flexText, styles.justified]}
            >
              {t.trashRetentionNotice}
            </AppText>
          </Row>
        </FrostedCard>

        {failedId ? (
          <FrostedCard
            surfaceColor={COLORS.errorSurface}
            accentBorder="severe"
          >
            <View accessibilityRole="alert" accessibilityLiveRegion="assertive">
              <Row gap={SPACING.sm} align="center">
                <Icon name="warning" size={20} color={COLORS.error} />
                <AppText
                  variant="secondarySemi"
                  color={COLORS.error}
                  style={[styles.flexText, styles.justified]}
                >
                  {t.localErrorGeneric}
                </AppText>
              </Row>
            </View>
          </FrostedCard>
        ) : null}

        {totalCount === 0 ? (
          <FrostedCard testID="empty-state" style={styles.emptyCard}>
            <Col gap={SPACING.md} align="center">
              <View style={styles.emptyIconCircle}>
                <Icon name="trash" size={24} color="#154d2e" />
              </View>
              <Col gap={SPACING.xs} align="center" style={styles.emptyTextCol}>
                <AppText variant="heading" center accessibilityRole="header">
                  {t.trashEmpty}
                </AppText>
                <AppText
                  variant="body"
                  color={COLORS.textSecondary}
                  style={styles.justified}
                >
                  {t.trashRetentionNotice}
                </AppText>
              </Col>
            </Col>
          </FrostedCard>
        ) : (
          <Col gap={SPACING.lg}>
            {renderSection(t.trashScansSection, scanRows)}
            {renderSection(t.trashChatsSection, chatRows)}
          </Col>
        )}
      </ScrollView>

      <Dialog
        visible={pendingDelete !== null}
        title={t.deleteForever}
        body={
          pendingDelete
            ? `${pendingDelete.title}: ${t.trashDeleteConfirmBody}`
            : t.trashDeleteConfirmBody
        }
        confirmLabel={t.deleteForever}
        cancelLabel={t.cancel}
        destructive
        loading={busy}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setPendingDelete(null)}
        testID="trash-delete-dialog"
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
  backBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: 999,
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 12,
  },
  noticeCard: {
    borderColor: COLORS.warning,
    padding: 14,
  },
  emptyCard: {
    padding: SPACING.lg,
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
  itemCard: {
    padding: 14,
  },
  chatThumb: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#eaf4ed',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rowInfo: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#0f1d14',
  },
  restoreBtn: {
    flex: 1,
    flexBasis: 130,
    width: undefined,
    minHeight: 48,
  },
  deleteBtn: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 12,
  },
  flexText: {
    flex: 1,
  },
  justified: {
    textAlign: 'justify',
  },
});
