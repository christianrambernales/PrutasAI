import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AppText,
  BtnForestFull,
  BtnOutline,
  BtnSubtle,
  Col,
  COLORS,
  Dialog,
  FONTS,
  FrostedCard,
  GreenTopCell,
  Icon,
  IconButton,
  RADIUS,
  Row,
  Screen,
  SPACING,
  StatusBadge,
  strings,
  Toggle,
  useLanguage,
  useT,
} from '../../ui';
import { EmailConfirmationScreen } from './EmailConfirmationScreen';

export interface AccountScreenProps {
  // Authentication & Identity
  email?: string | null;
  userEmail?: string | null;
  userId?: string | null;
  isLoggedIn?: boolean;
  busy?: boolean;
  error?: string | null;
  resetMessage?: string | null;
  confirmationPendingEmail?: string | null;

  // Auth actions
  onSignIn?: (email: string, password: string) => void;
  onLogin?: () => void;
  onOpenLogin?: () => void;
  onCreateAccount?: () => void;
  onSignOut?: () => void;
  onForgotPassword?: (email: string) => void;
  onResendConfirmation?: (email?: string) => void;
  onContinueOffline?: () => void;

  // Sync Preferences
  syncMode?: 'offline' | 'account' | null;
  unownedClaimPending?: { scans: number; conversations: number } | null;
  onClaimUnowned?: () => void;
  onDeclineUnowned?: () => void;
  onSetSyncMode?: (mode: 'offline' | 'account') => void | Promise<void>;
  modeChangeBusy?: boolean;
  modeChangeError?: boolean;
  syncCounts?: { pending: number; needsAttention: number; conflicts: number };
  lastSuccessfulSyncAt?: string | null;
  onSyncNow?: () => void;
  onRemoveLocalDeviceCopy?: () => void;

  // Settings & App Preferences
  language?: 'EN' | 'FIL';
  currentLanguage?: 'EN' | 'FIL';
  onToggleLanguage?: () => void;
  onChangeLanguage?: (lang: string) => void;

  currentLocation?: string;
  savedLocationLabel?: string;
  useLocation?: boolean;
  onOpenLocation?: () => void;
  onChangeLocation?: () => void;
  onToggleLocation?: () => void;
  onForgetLocation?: () => void;

  onOpenModelStatus?: () => void;
  onOpenModels?: () => void;
  modelsLabel?: string;
  onOpenPrivacy?: () => void;

  trashedCount?: number;
  onOpenTrash?: () => void;

  onOpenHistory?: () => void;
  historyLabel?: string;
  onRefreshNormals?: () => void;
  normalsFetchedLabel?: string;
  climateProvider?: string;
  aiAssistant?: boolean;
  aiAssistantDetail?: string;
  contentVersion?: string;
  accountLabel?: string;
  onToggleAiAssistant?: () => void;
  onOpenAccount?: () => void;
}

export function AccountScreen(props: AccountScreenProps) {
  const hookT = useT();
  const hookLanguage = useLanguage();
  const [focusedKey, setFocusedKey] = useState<string | null>(null);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);

  if (props.confirmationPendingEmail) {
    return (
      <EmailConfirmationScreen
        email={props.confirmationPendingEmail}
        busy={Boolean(props.busy)}
        error={props.error ?? null}
        message={props.resetMessage ?? null}
        onResend={() => props.onResendConfirmation?.(props.confirmationPendingEmail!)}
        onContinueOffline={() => props.onContinueOffline?.()}
        onBackToSignIn={props.onLogin ?? props.onOpenLogin}
      />
    );
  }

  const effectiveEmail = props.userEmail !== undefined ? props.userEmail : props.email;
  const isUserLoggedIn =
    props.isLoggedIn !== undefined ? props.isLoggedIn : Boolean(effectiveEmail);
  const effectiveLanguage = props.currentLanguage ?? props.language ?? hookLanguage;
  const isFil = effectiveLanguage === 'FIL';
  const t = props.currentLanguage || props.language ? strings(effectiveLanguage) : hookT;
  const effectiveLocation = props.currentLocation ?? props.savedLocationLabel;

  const handleLogin =
    props.onLogin ??
    props.onOpenLogin ??
    (props.onSignIn ? () => props.onSignIn?.('', '') : undefined);
  const handleToggleLanguage =
    props.onToggleLanguage ??
    (() => props.onChangeLanguage?.(effectiveLanguage === 'FIL' ? 'EN' : 'FIL'));
  const handleOpenLocation = props.onOpenLocation ?? props.onChangeLocation;
  const handleOpenAbout = props.onOpenModelStatus ?? props.onOpenModels;

  const isOfflineMode =
    props.syncMode === 'offline' || props.syncMode === null || props.syncMode === undefined;

  return (
    <Screen testID="account-screen">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <GreenTopCell
          testID="account-top-cell"
          title={t.accountAndSettings}
          subtitle={
            isFil
              ? 'Lokal na imbakan, wika, at cloud sync'
              : 'Offline storage, language & optional sync'
          }
          rightAction={<Icon name="gear" size={22} color="#ffffff" />}
        />

        {/* Profile Card */}
        <FrostedCard style={styles.card}>
          <Row gap={SPACING.sm} align="center">
            <View style={styles.avatarCircle}>
              <Icon
                name={isUserLoggedIn ? 'user' : 'shield'}
                size={22}
                color="#ffffff"
              />
            </View>
            <Col style={styles.flexText} gap={2}>
              <Text style={styles.profileName} numberOfLines={1}>
                {isUserLoggedIn ? effectiveEmail : t.guestFarmer}
              </Text>
              <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
                {isUserLoggedIn ? t.signedInOptionalSync : t.operatingOfflineDetail}
              </AppText>
            </Col>
          </Row>

          {!isUserLoggedIn ? (
            <View style={styles.dualButtonsRow}>
              {handleLogin ? (
                <View style={styles.flexBtn}>
                  <BtnOutline
                    label={t.logInTitle}
                    accessibilityLabel="Sign in"
                    disabled={props.busy}
                    onPress={handleLogin}
                    style={styles.actionBtn}
                  />
                </View>
              ) : null}
              {props.onCreateAccount ? (
                <View style={styles.flexBtn}>
                  <BtnForestFull
                    label={t.signUp}
                    accessibilityLabel={t.createAccountPrompt}
                    disabled={props.busy}
                    onPress={props.onCreateAccount}
                    style={styles.actionBtn}
                  />
                </View>
              ) : null}
            </View>
          ) : (
            <BtnSubtle
              label={t.signOutPhotosStay}
              accessibilityLabel={t.signOutPhotosStay}
              textColor="#dc2626"
              disabled={props.busy}
              onPress={props.onSignOut}
              style={styles.signOutBtn}
            />
          )}
        </FrostedCard>

        {/* Unowned Local Records Claim Prompt */}
        {props.unownedClaimPending &&
        (props.unownedClaimPending.scans > 0 ||
          props.unownedClaimPending.conversations > 0) ? (
          <FrostedCard accentBorder="forest" style={styles.card}>
            <Text style={styles.cardTitle}>{t.localRecordsBeforeSignInTitle}</Text>
            <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
              {t.localRecordsBeforeSignInDetail(
                props.unownedClaimPending.scans,
                props.unownedClaimPending.conversations,
              )}
            </AppText>
            <View style={styles.dualButtonsRow}>
              {props.onClaimUnowned ? (
                <View style={styles.flexBtn}>
                  <BtnForestFull
                    label={t.linkToAccount}
                    onPress={props.onClaimUnowned}
                    style={styles.actionBtn}
                  />
                </View>
              ) : null}
              {props.onDeclineUnowned ? (
                <View style={styles.flexBtn}>
                  <BtnOutline
                    label={t.keepLocalOnlyButton}
                    onPress={props.onDeclineUnowned}
                    style={styles.actionBtn}
                  />
                </View>
              ) : null}
            </View>
          </FrostedCard>
        ) : null}

        {/* Cloud Sync Preferences */}
        <FrostedCard style={styles.card}>
          <Row gap={SPACING.xs} align="center">
            <Icon name="cloud" size={20} color="#0369a1" />
            <Text accessibilityRole="header" style={styles.cardTitle}>
              {t.cloudSyncOptionalTitle}
            </Text>
          </Row>

          <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
            {t.privacyPhotosOnDeviceBody}
          </AppText>

          <View style={styles.dualButtonsRow}>
            <View style={styles.flexBtn}>
              {isOfflineMode ? (
                <BtnForestFull
                  label={t.syncModeOffline}
                  accessibilityLabel={t.syncModeOffline}
                  disabled={props.modeChangeBusy}
                  onPress={() => void props.onSetSyncMode?.('offline')}
                  style={styles.actionBtn}
                />
              ) : (
                <BtnOutline
                  label={t.syncModeOffline}
                  accessibilityLabel={t.syncModeOffline}
                  disabled={props.modeChangeBusy}
                  onPress={() => void props.onSetSyncMode?.('offline')}
                  style={styles.actionBtn}
                />
              )}
            </View>
            <View style={styles.flexBtn}>
              {!isOfflineMode ? (
                <BtnForestFull
                  label={t.syncModeAccount}
                  accessibilityLabel={t.syncModeAccount}
                  disabled={props.modeChangeBusy}
                  onPress={() => void props.onSetSyncMode?.('account')}
                  style={styles.actionBtn}
                />
              ) : (
                <BtnOutline
                  label={t.syncModeAccount}
                  accessibilityLabel={t.syncModeAccount}
                  disabled={props.modeChangeBusy}
                  onPress={() => void props.onSetSyncMode?.('account')}
                  style={styles.actionBtn}
                />
              )}
            </View>
          </View>

          {props.modeChangeError ? (
            <View style={styles.warningBanner}>
              <Icon name="warning" size={16} color={COLORS.warningText} />
              <AppText
                variant="secondary"
                color={COLORS.warningText}
                style={[styles.flexText, styles.justified]}
              >
                {t.localErrorGeneric}
              </AppText>
            </View>
          ) : null}

          {isUserLoggedIn && !isOfflineMode && props.onSyncNow ? (
            <Col gap={SPACING.xs} style={styles.syncNowWrap}>
              {props.lastSuccessfulSyncAt ? (
                <AppText variant="secondary" color={COLORS.textLight}>
                  {t.climateUpdatedAt(props.lastSuccessfulSyncAt)}
                </AppText>
              ) : null}
              <BtnOutline
                label={t.syncNow}
                icon={<Icon name="refresh" size={16} color="#154d2e" />}
                disabled={props.busy}
                onPress={props.onSyncNow}
              />
            </Col>
          ) : null}
        </FrostedCard>

        {/* Preferences Order: Language -> Scan History -> Crop Location -> AI Assistant -> Trash -> Privacy and Data -> About PrutasAI */}
        <FrostedCard style={styles.prefsCard}>
          {/* 1. Language */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t.languageLabel}, ${effectiveLanguage === 'FIL' ? t.filipinoLanguageName : t.englishLanguageName}`}
            onPress={handleToggleLanguage}
            onFocus={() => setFocusedKey('lang')}
            onBlur={() => setFocusedKey(cur => (cur === 'lang' ? null : cur))}
            style={({ pressed }) => [
              styles.prefRow,
              pressed && styles.pressed,
              focusedKey === 'lang' && styles.focused,
            ]}
          >
            <Row gap={SPACING.sm} align="center" style={styles.flexText}>
              <Icon name="globe" size={20} color="#154d2e" />
              <Col style={styles.flexText} gap={2}>
                <Text style={styles.prefRowTitle}>{t.languageLabel}</Text>
                <AppText variant="secondary" color={COLORS.textSecondary}>
                  {effectiveLanguage === 'FIL'
                    ? t.filipinoLanguageName
                    : t.englishLanguageName}
                </AppText>
              </Col>
            </Row>
            <StatusBadge variant="sample" label={effectiveLanguage} />
          </Pressable>

          {/* 2. Scan History */}
          {props.onOpenHistory ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.scanHistory}
              onPress={props.onOpenHistory}
              onFocus={() => setFocusedKey('history')}
              onBlur={() => setFocusedKey(cur => (cur === 'history' ? null : cur))}
              style={({ pressed }) => [
                styles.prefRow,
                pressed && styles.pressed,
                focusedKey === 'history' && styles.focused,
              ]}
            >
              <Row gap={SPACING.sm} align="center" style={styles.flexText}>
                <Icon name="history" size={20} color="#154d2e" />
                <Col style={styles.flexText} gap={2}>
                  <Text style={styles.prefRowTitle}>{t.scanHistory}</Text>
                  {props.historyLabel ? (
                    <AppText variant="secondary" color={COLORS.textSecondary} numberOfLines={1}>
                      {props.historyLabel}
                    </AppText>
                  ) : null}
                </Col>
              </Row>
              <Icon name="chevronRight" size={18} color={COLORS.textSecondary} />
            </Pressable>
          ) : null}

          {/* 3. Crop Location */}
          {handleOpenLocation ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t.cropLocationLabel}, ${effectiveLocation || t.noLocationSet}`}
              onPress={handleOpenLocation}
              onFocus={() => setFocusedKey('location')}
              onBlur={() => setFocusedKey(cur => (cur === 'location' ? null : cur))}
              style={({ pressed }) => [
                styles.prefRow,
                pressed && styles.pressed,
                focusedKey === 'location' && styles.focused,
              ]}
            >
              <Row gap={SPACING.sm} align="center" style={styles.flexText}>
                <Icon name="pin" size={20} color="#154d2e" />
                <Col style={styles.flexText} gap={2}>
                  <Text style={styles.prefRowTitle}>{t.cropLocationLabel}</Text>
                  <AppText variant="secondary" color={COLORS.textSecondary} numberOfLines={1}>
                    {effectiveLocation || t.noLocationSet}
                  </AppText>
                </Col>
              </Row>
              <Icon name="chevronRight" size={18} color={COLORS.textSecondary} />
            </Pressable>
          ) : null}

          {/* 4. AI Assistant Toggle */}
          <View style={styles.prefRow}>
            <Row gap={SPACING.sm} align="center" style={styles.flexText}>
              <Icon name="sparkle" size={20} color="#154d2e" />
              <Col style={styles.flexText} gap={2}>
                <Text style={styles.prefRowTitle}>{t.aiAssistant}</Text>
                <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
                  {props.aiAssistantDetail ||
                    (props.aiAssistant ? t.aiAssistantOn : t.aiAssistantOff)}
                </AppText>
              </Col>
            </Row>
            <Toggle
              on={Boolean(props.aiAssistant)}
              onPress={props.onToggleAiAssistant}
              accessibilityLabel={t.aiAssistant}
            />
          </View>

          {/* 5. Trash */}
          {props.onOpenTrash ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.titleTrash}
              onPress={props.onOpenTrash}
              onFocus={() => setFocusedKey('trash')}
              onBlur={() => setFocusedKey(cur => (cur === 'trash' ? null : cur))}
              style={({ pressed }) => [
                styles.prefRow,
                pressed && styles.pressed,
                focusedKey === 'trash' && styles.focused,
              ]}
            >
              <Row gap={SPACING.sm} align="center" style={styles.flexText}>
                <Icon name="trash" size={20} color={COLORS.error} />
                <Col style={styles.flexText} gap={2}>
                  <Text style={[styles.prefRowTitle, { color: COLORS.error }]}>
                    {t.titleTrash}
                  </Text>
                  <AppText variant="secondary" color={COLORS.textSecondary}>
                    {props.trashedCount !== undefined
                      ? `${props.trashedCount} · ${t.trashRetention15Days}`
                      : t.trashRetention15Days}
                  </AppText>
                </Col>
              </Row>
              <Icon name="chevronRight" size={18} color={COLORS.error} />
            </Pressable>
          ) : null}

          {/* 6. Privacy and Data */}
          {props.onOpenPrivacy ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.privacyScreenTitle}
              onPress={props.onOpenPrivacy}
              onFocus={() => setFocusedKey('privacy')}
              onBlur={() => setFocusedKey(cur => (cur === 'privacy' ? null : cur))}
              style={({ pressed }) => [
                styles.prefRow,
                pressed && styles.pressed,
                focusedKey === 'privacy' && styles.focused,
              ]}
            >
              <Row gap={SPACING.sm} align="center" style={styles.flexText}>
                <Icon name="shield" size={20} color="#154d2e" />
                <Col style={styles.flexText} gap={2}>
                  <Text style={styles.prefRowTitle}>{t.privacyScreenTitle}</Text>
                  <AppText variant="secondary" color={COLORS.textSecondary}>
                    {t.privacyPhotosOnDeviceTitle}
                  </AppText>
                </Col>
              </Row>
              <Icon name="chevronRight" size={18} color={COLORS.textSecondary} />
            </Pressable>
          ) : null}

          {/* 7. About PrutasAI */}
          {handleOpenAbout ? (
            <View style={[styles.prefRow, styles.prefRowLast]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.aboutTitle}
                onPress={handleOpenAbout}
                onFocus={() => setFocusedKey('about')}
                onBlur={() => setFocusedKey(cur => (cur === 'about' ? null : cur))}
                style={({ pressed }) => [
                  styles.aboutMainPress,
                  pressed && styles.pressed,
                  focusedKey === 'about' && styles.focused,
                ]}
              >
                <Row gap={SPACING.sm} align="center" style={styles.flexText}>
                  <Icon name="info" size={20} color="#154d2e" />
                  <Col style={styles.flexText} gap={2}>
                    <Text style={styles.prefRowTitle}>{t.aboutTitle}</Text>
                    <AppText variant="secondary" color={COLORS.textSecondary}>
                      {t.aboutHowItWorksTitle}
                    </AppText>
                  </Col>
                </Row>
                <Icon name="chevronRight" size={18} color={COLORS.textSecondary} />
              </Pressable>
              <IconButton
                icon="info"
                size={18}
                color="#154d2e"
                accessibilityLabel={`${t.aboutTitle}: ${t.aboutBlurb}`}
                onPress={() => setAboutModalOpen(true)}
              />
            </View>
          ) : null}
        </FrostedCard>

        <Dialog
          visible={aboutModalOpen}
          title={t.aboutTitle}
          body={`${t.aboutPlainSummary}\n\n${t.aboutNoModelsReadyPlain}`}
          confirmLabel={t.dismiss}
          onConfirm={() => setAboutModalOpen(false)}
          onCancel={() => setAboutModalOpen(false)}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: '#f1f5f3',
  },
  container: {
    flexGrow: 1,
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: 12,
  },
  card: {
    gap: 10,
  },
  prefsCard: {
    padding: 6,
    gap: 2,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#154d2e',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  profileName: {
    fontSize: 15,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#154d2e',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#154d2e',
  },
  flexText: {
    flex: 1,
  },
  justified: {
    textAlign: 'justify',
  },
  dualButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  flexBtn: {
    flex: 1,
  },
  actionBtn: {
    minHeight: 48,
  },
  signOutBtn: {
    marginTop: 4,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  syncNowWrap: {
    marginTop: 4,
  },
  prefRow: {
    minHeight: 56,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2ece6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  prefRowLast: {
    borderBottomWidth: 0,
  },
  aboutMainPress: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    gap: SPACING.sm,
  },
  prefRowTitle: {
    fontSize: 14,
    fontWeight: '700',
    fontFamily: FONTS.bold,
    color: '#1c2820',
  },
  pressed: {
    opacity: 0.85,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: COLORS.warningSurface,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.warning,
  },
  focused: {
    borderColor: COLORS.focus,
    borderWidth: 2,
  },
});
