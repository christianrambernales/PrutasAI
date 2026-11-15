import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { ConversationSummary } from '../../core/db/repositories/conversations';
import { RETENTION_DAYS } from '../../core/sync/purgeTrash';
import {
  AppText,
  Badge,
  Button,
  Card,
  Col,
  COLORS,
  CropIllustration,
  Dialog,
  EmptyState,
  Header,
  Icon,
  Row,
  Screen,
  SPACING,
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
              row.fruitKey === 'mango' || row.fruitKey === 'banana' || row.fruitKey === 'papaya'
                ? row.fruitKey
                : null;
            return (
              <Card key={`${row.kind}-${row.id}`}>
                <Col gap={SPACING.sm}>
                  <Row gap={SPACING.sm} align="center">
                    <View style={styles.thumb}>
                      {row.kind === 'scan' && crop ? (
                        <CropIllustration crop={crop} size={36} />
                      ) : (
                        <Icon
                          name={row.kind === 'scan' ? 'camera' : 'chat'}
                          size={22}
                          color={COLORS.primary}
                        />
                      )}
                    </View>
                    <Col style={styles.rowInfo} gap={4}>
                      <AppText variant="bodySemi" numberOfLines={2}>
                        {row.title}
                      </AppText>
                      <Row gap={SPACING.xs} align="center" wrap>
                        <Badge
                          label={row.retentionLabel}
                          variant="warning"
                          icon="calendar"
                        />
                      </Row>
                    </Col>
                  </Row>

                  <Row gap={SPACING.sm} wrap>
                    <Button
                      label={hasFailed ? t.retry : t.restore}
                      variant="secondary"
                      icon="refresh"
                      disabled={busy}
                      accessibilityLabel={hasFailed ? t.retry : `${t.restore} ${row.title}`}
                      onPress={() => void handleRestoreRow(row)}
                      style={styles.actionBtn}
                    />
                    {canDelete ? (
                      <Button
                        label={t.deleteForever}
                        variant="outline"
                        icon="trash"
                        disabled={busy}
                        accessibilityLabel={`${t.deleteForever} ${row.title}`}
                        onPress={() => setPendingDelete(row)}
                        style={styles.actionBtn}
                      />
                    ) : null}
                  </Row>
                </Col>
              </Card>
            );
          })}
        </Col>
      </Col>
    );
  };

  return (
    <Screen testID="trash-screen">
      <Header
        title={t.titleTrash}
        onBack={onBack}
        backLabel={t.goBack}
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
        <Card style={styles.noticeCard}>
          <Row gap={SPACING.sm} align="center">
            <Icon name="calendar" size={20} color={COLORS.warning} />
            <AppText variant="secondary" color={COLORS.text} style={styles.flexText}>
              {t.trashRetentionNotice}
            </AppText>
          </Row>
        </Card>

        {failedId ? (
          <Card style={styles.errorCard} accessibilityRole="alert" accessibilityLiveRegion="assertive">
            <Row gap={SPACING.sm} align="center">
              <Icon name="warning" size={20} color={COLORS.error} />
              <AppText variant="secondarySemi" color={COLORS.error} style={styles.flexText}>
                {t.localErrorGeneric}
              </AppText>
            </Row>
          </Card>
        ) : null}

        {totalCount === 0 ? (
          <EmptyState
            icon="trash"
            title={t.trashEmpty}
            description={t.trashRetentionNotice}
          />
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
    padding: SPACING.md,
    gap: SPACING.md,
  },
  noticeCard: {
    backgroundColor: COLORS.warningSurface,
    borderColor: COLORS.warning,
  },
  errorCard: {
    backgroundColor: COLORS.errorSurface,
    borderColor: COLORS.error,
  },
  flexText: {
    flex: 1,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowInfo: {
    flex: 1,
  },
  actionBtn: {
    flex: 1,
    minHeight: 48,
  },
});
