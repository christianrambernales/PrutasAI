import React from 'react';
import { StyleSheet, View } from 'react-native';
import {
  AppText,
  BtnOutline,
  Chip,
  Col,
  COLORS,
  FONTS,
  FrostedCard,
  Icon,
  IconName,
  PressableRow,
  Row,
  Section,
  Segmented,
  SPACING,
  Toggle,
  useT,
} from '../../ui';

export interface SettingsScreenProps {
  language: 'EN' | 'FIL';
  useLocation: boolean;
  savedLocationLabel: string;
  climateProvider: string;
  normalsFetchedLabel: string;
  aiAssistant: boolean;
  aiAssistantDetail: string;
  contentVersion: string;
  modelsLabel: string;
  historyLabel: string;
  accountLabel: string;
  onChangeLanguage: (lang: string) => void;
  onToggleLocation: () => void;
  onChangeLocation: () => void;
  onForgetLocation: () => void;
  onRefreshNormals: () => void;
  onToggleAiAssistant: () => void;
  onOpenModels: () => void;
  onOpenHistory: () => void;
  onOpenAccount: () => void;
  onOpenTrash: () => void;
  syncMode?: 'offline' | 'account' | null;
  onSetSyncMode?: (mode: 'offline' | 'account') => void | Promise<void>;
  modeChangeBusy?: boolean;
  modeChangeError?: boolean;
}

function Group({ children }: { children: React.ReactNode }) {
  return <FrostedCard style={styles.group}>{children}</FrostedCard>;
}

function GroupRow({
  icon,
  iconColor,
  title,
  titleColor,
  detail,
  right,
  onPress,
  first,
}: {
  icon?: IconName;
  iconColor?: string;
  title: string;
  titleColor?: string;
  detail?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  first?: boolean;
}) {
  const body = (
    <Row gap={SPACING.md - 4} style={[styles.row, !first && styles.rowDivided]}>
      {icon ? <Icon name={icon} size={20} color={iconColor ?? '#154d2e'} /> : null}
      <Col gap={2} style={styles.flexCol}>
        <AppText variant="body" color={titleColor ?? '#1c2820'}>
          {title}
        </AppText>
        {detail ? (
          <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
            {detail}
          </AppText>
        ) : null}
      </Col>
      {right}
    </Row>
  );
  return onPress ? (
    <PressableRow
      accessibilityLabel={[title, detail].filter(Boolean).join(', ')}
      onPress={onPress}
    >
      {body}
    </PressableRow>
  ) : (
    body
  );
}

export function SettingsScreen(props: SettingsScreenProps) {
  const t = useT();
  return (
    <>
      <Section gap={SPACING.sm + 2}>
        <AppText variant="secondarySemi" color="#154d2e" style={styles.sectionLabel}>
          {t.sectionAccount}
        </AppText>
        <Group>
          <GroupRow
            first
            icon="shield"
            title={t.titleAccount}
            detail={props.accountLabel}
            right={<Icon name="chevronRight" size={18} color={COLORS.textLight} />}
            onPress={props.onOpenAccount}
          />
          <GroupRow
            icon="cloud"
            title={t.syncMode}
            detail={props.syncMode === 'offline' ? t.syncModeOfflineDetail : t.syncModeAccountDetail}
          />
          <View style={styles.syncModeControl}>
            <Segmented
              options={[
                { value: 'offline', label: t.syncModeOffline },
                { value: 'account', label: t.syncModeAccount },
              ]}
              value={props.syncMode === 'offline' ? 'offline' : 'account'}
              fullWidth
              onChange={mode => {
                if (!props.modeChangeBusy) {
                  void props.onSetSyncMode?.(mode === 'offline' ? 'offline' : 'account');
                }
              }}
            />
          </View>
        </Group>
        {props.modeChangeBusy ? (
          <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
            {t.syncModeSaving}
          </AppText>
        ) : null}
        {props.modeChangeError ? (
          <Col gap={SPACING.xs}>
            <AppText variant="secondary" color={COLORS.error} style={styles.justified}>
              {t.syncModeChangeFailed}
            </AppText>
            <BtnOutline
              label={t.retry}
              onPress={() =>
                void props.onSetSyncMode?.(props.syncMode === 'offline' ? 'account' : 'offline')
              }
            />
          </Col>
        ) : null}
      </Section>

      <Section gap={SPACING.sm + 2}>
        <AppText variant="secondarySemi" color="#154d2e" style={styles.sectionLabel}>
          {t.sectionLanguage}
        </AppText>
        <Group>
          <GroupRow
            first
            icon="globe"
            title={t.appLanguage}
            right={
              <Segmented
                options={[
                  { value: 'EN', label: t.languageEnglish },
                  { value: 'FIL', label: t.languageFilipino },
                ]}
                value={props.language}
                onChange={props.onChangeLanguage}
              />
            }
          />
        </Group>
      </Section>

      <Section gap={SPACING.sm + 2}>
        <AppText variant="secondarySemi" color="#154d2e" style={styles.sectionLabel}>
          {t.sectionLocation}
        </AppText>
        <Group>
          <GroupRow
            first
            icon="pin"
            title={t.useMyLocation}
            detail={t.useMyLocationDetail}
            right={
              <Toggle
                on={props.useLocation}
                onPress={props.onToggleLocation}
                accessibilityLabel={t.useMyLocation}
              />
            }
          />
          <GroupRow
            icon="shield"
            title={t.savedLocation}
            detail={props.savedLocationLabel}
            right={<Icon name="chevronRight" size={18} color={COLORS.textLight} />}
            onPress={props.onChangeLocation}
          />
          <GroupRow
            icon="trash"
            iconColor={COLORS.error}
            title={t.forgetLocation}
            titleColor={COLORS.error}
            detail={t.forgetLocationDetail}
            onPress={props.onForgetLocation}
          />
        </Group>
      </Section>

      <Section gap={SPACING.sm + 2}>
        <AppText variant="secondarySemi" color="#154d2e" style={styles.sectionLabel}>
          {t.sectionClimate}
        </AppText>
        <Group>
          <GroupRow first icon="cloud" title={t.provider} detail={props.climateProvider} />
          <GroupRow
            icon="refresh"
            title={t.refreshNormals}
            detail={props.normalsFetchedLabel}
            right={<Chip label={t.refresh} tone="outline" />}
            onPress={props.onRefreshNormals}
          />
        </Group>
      </Section>

      <Section gap={SPACING.sm + 2}>
        <AppText variant="secondarySemi" color="#154d2e" style={styles.sectionLabel}>
          {t.sectionAssistant}
        </AppText>
        <Group>
          <GroupRow
            first
            icon="sparkle"
            title={t.aiAssistant}
            detail={props.aiAssistantDetail}
            right={
              <Toggle
                on={props.aiAssistant}
                onPress={props.onToggleAiAssistant}
                accessibilityLabel={t.aiAssistant}
              />
            }
          />
          <GroupRow
            icon="info"
            title={t.factsStayOnDevice}
            detail={t.factsStayDetail}
          />
        </Group>
      </Section>

      <Section gap={SPACING.sm + 2}>
        <AppText variant="secondarySemi" color="#154d2e" style={styles.sectionLabel}>
          {t.sectionData}
        </AppText>
        <Group>
          <GroupRow
            first
            icon="send"
            title={t.dataDisclosure}
            detail={t.dataDisclosureDetail}
          />
          <GroupRow
            icon="file"
            title={t.knowledgeBase}
            detail={t.contentVersion(props.contentVersion)}
          />
          <GroupRow
            icon="package"
            title={t.detectionModels}
            detail={props.modelsLabel}
            right={<Icon name="chevronRight" size={18} color={COLORS.textLight} />}
            onPress={props.onOpenModels}
          />
          <GroupRow
            icon="history"
            title={t.scanHistory}
            detail={props.historyLabel}
            right={<Icon name="chevronRight" size={18} color={COLORS.textLight} />}
            onPress={props.onOpenHistory}
          />
          <GroupRow
            icon="trash"
            title={t.trashRow}
            right={<Icon name="chevronRight" size={18} color={COLORS.textLight} />}
            onPress={props.onOpenTrash}
          />
        </Group>
      </Section>

      <Section gap={SPACING.sm + 2}>
        <AppText variant="secondarySemi" color="#154d2e" style={styles.sectionLabel}>
          {t.sectionAbout}
        </AppText>
        <Group>
          <GroupRow
            first
            icon="leaf"
            title={t.brandName}
            detail={t.aboutBlurb}
          />
          <GroupRow title={t.aboutSources} />
        </Group>
      </Section>
    </>
  );
}

const styles = StyleSheet.create({
  group: {
    padding: 0,
    overflow: 'hidden',
  },
  sectionLabel: {
    fontFamily: FONTS.bold,
  },
  flexCol: {
    flex: 1,
  },
  justified: {
    textAlign: 'justify',
  },
  row: {
    paddingHorizontal: SPACING.md - 4,
    paddingVertical: SPACING.md - 4,
  },
  rowDivided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e2ece6',
  },
  syncModeControl: {
    paddingHorizontal: SPACING.md - 4,
    paddingBottom: SPACING.md - 4,
  },
});
