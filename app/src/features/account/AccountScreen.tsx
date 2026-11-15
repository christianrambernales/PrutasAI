import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText,
  Badge,
  Button,
  Card,
  Col,
  COLORS,
  Header,
  Icon,
  RADIUS,
  Row,
  Screen,
  SPACING,
  Toggle,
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
  const t = useT();
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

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
  const effectiveLanguage =
    props.currentLanguage ??
    props.language ??
    (t.logInTitle === 'Mag-log in' ? 'FIL' : 'EN');
  const isFil = effectiveLanguage === 'FIL';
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
      <Header title={t.accountAndSettings} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Col gap={SPACING.md}>
          {/* Profile Card */}
          <Card>
            <Col gap={SPACING.md}>
              <Row gap={SPACING.sm} align="center">
                <View style={styles.avatarBox}>
                  <Icon
                    name={isUserLoggedIn ? 'user' : 'shield'}
                    size={22}
                    color={COLORS.primary}
                  />
                </View>
                <Col style={styles.flexText} gap={2}>
                  <AppText variant="bodySemi" numberOfLines={1}>
                    {isUserLoggedIn
                      ? effectiveEmail
                      : isFil
                        ? 'Bisitang Magsasaka'
                        : 'Guest Farmer'}
                  </AppText>
                  <AppText variant="secondary" color={COLORS.textSecondary}>
                    {isUserLoggedIn
                      ? isFil
                        ? 'Naka-log in para sa opsyonal na sync'
                        : 'Signed in for optional sync'
                      : isFil
                        ? 'Gumagamit nang offline sa device na ito'
                        : 'Operating offline on this device'}
                  </AppText>
                </Col>
              </Row>

              {!isUserLoggedIn ? (
                <Row gap={SPACING.sm} wrap>
                  {handleLogin ? (
                    <Button
                      label={t.logInTitle}
                      accessibilityLabel="Sign in"
                      variant="secondary"
                      disabled={props.busy}
                      onPress={handleLogin}
                      style={styles.flexBtn}
                    />
                  ) : null}
                  {props.onCreateAccount ? (
                    <Button
                      label={t.signUp}
                      accessibilityLabel={t.createAccountPrompt}
                      variant="primary"
                      disabled={props.busy}
                      onPress={props.onCreateAccount}
                      style={styles.flexBtn}
                    />
                  ) : null}
                </Row>
              ) : (
                <Button
                  label={t.signOutPhotosStay}
                  accessibilityLabel={t.signOutPhotosStay}
                  variant="ghost"
                  disabled={props.busy}
                  onPress={props.onSignOut}
                  fullWidth
                />
              )}
            </Col>
          </Card>

          {/* Unowned Local Records Claim Prompt */}
          {props.unownedClaimPending &&
          (props.unownedClaimPending.scans > 0 ||
            props.unownedClaimPending.conversations > 0) ? (
            <Card>
              <Col gap={SPACING.sm}>
                <AppText variant="bodySemi">
                  {isFil
                    ? 'Mga tala na na-save bago mag-sign in'
                    : 'Local records saved before sign-in'}
                </AppText>
                <AppText variant="secondary" color={COLORS.textSecondary}>
                  {isFil
                    ? `May ${props.unownedClaimPending.scans} pagsusuri at ${props.unownedClaimPending.conversations} usapan sa device na ito.`
                    : `There are ${props.unownedClaimPending.scans} scans and ${props.unownedClaimPending.conversations} chats on this device.`}
                </AppText>
                <Row gap={SPACING.sm} wrap>
                  {props.onClaimUnowned ? (
                    <Button
                      label={isFil ? 'Iugnay sa Account' : 'Link to Account'}
                      variant="primary"
                      onPress={props.onClaimUnowned}
                      style={styles.flexBtn}
                    />
                  ) : null}
                  {props.onDeclineUnowned ? (
                    <Button
                      label={isFil ? 'Iwan sa Device' : 'Keep Local Only'}
                      variant="secondary"
                      onPress={props.onDeclineUnowned}
                      style={styles.flexBtn}
                    />
                  ) : null}
                </Row>
              </Col>
            </Card>
          ) : null}

          {/* Cloud Sync Preferences */}
          <Card>
            <Col gap={SPACING.sm}>
              <Row gap={SPACING.xs} align="center">
                <Icon name="cloud" size={20} color={COLORS.info} />
                <AppText variant="heading" accessibilityRole="header">
                  {isFil ? 'Opsyonal na Cloud Sync' : 'Cloud Synchronization (Optional)'}
                </AppText>
              </Row>

              <AppText variant="secondary" color={COLORS.textSecondary}>
                {t.privacyPhotosOnDeviceBody}
              </AppText>

              <Row gap={SPACING.sm} wrap>
                <Button
                  label={t.syncModeOffline}
                  accessibilityLabel={t.syncModeOffline}
                  variant={isOfflineMode ? 'primary' : 'secondary'}
                  disabled={props.modeChangeBusy}
                  onPress={() => void props.onSetSyncMode?.('offline')}
                  style={styles.flexBtn}
                />
                <Button
                  label={t.syncModeAccount}
                  accessibilityLabel={t.syncModeAccount}
                  variant={!isOfflineMode ? 'primary' : 'secondary'}
                  disabled={props.modeChangeBusy}
                  onPress={() => void props.onSetSyncMode?.('account')}
                  style={styles.flexBtn}
                />
              </Row>

              {props.modeChangeError ? (
                <View style={styles.warningBanner}>
                  <Icon name="warning" size={16} color={COLORS.warningText} />
                  <AppText variant="secondary" color={COLORS.warningText} style={styles.flexText}>
                    {t.localErrorGeneric}
                  </AppText>
                </View>
              ) : null}

              {isUserLoggedIn && !isOfflineMode && props.onSyncNow ? (
                <Col gap={SPACING.xs}>
                  {props.lastSuccessfulSyncAt ? (
                    <AppText variant="secondary" color={COLORS.textLight}>
                      {t.climateUpdatedAt(props.lastSuccessfulSyncAt)}
                    </AppText>
                  ) : null}
                  <Button
                    label={t.syncNow}
                    variant="secondary"
                    icon="refresh"
                    disabled={props.busy}
                    onPress={props.onSyncNow}
                  />
                </Col>
              ) : null}
            </Col>
          </Card>

          {/* Preferences & Disclosures */}
          <Card>
            <Col gap={SPACING.xs}>
              {/* Language Row */}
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
                  <Icon name="globe" size={20} color={COLORS.primary} />
                  <Col style={styles.flexText} gap={2}>
                    <AppText variant="bodySemi">{t.languageLabel}</AppText>
                    <AppText variant="secondary" color={COLORS.textSecondary}>
                      {effectiveLanguage === 'FIL'
                        ? t.filipinoLanguageName
                        : t.englishLanguageName}
                    </AppText>
                  </Col>
                </Row>
                <Badge variant="sample" label={effectiveLanguage} />
              </Pressable>

              {/* Crop Location Row */}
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
                    <Icon name="pin" size={20} color={COLORS.primary} />
                    <Col style={styles.flexText} gap={2}>
                      <AppText variant="bodySemi">{t.cropLocationLabel}</AppText>
                      <AppText variant="secondary" color={COLORS.textSecondary} numberOfLines={1}>
                        {effectiveLocation || t.noLocationSet}
                      </AppText>
                    </Col>
                  </Row>
                  <Icon name="chevronRight" size={18} color={COLORS.textSecondary} />
                </Pressable>
              ) : null}

              {/* PRESERVED: AI Assistant Toggle */}
              <View style={styles.prefRow}>
                <Row gap={SPACING.sm} align="center" style={styles.flexText}>
                  <Icon name="sparkle" size={20} color={COLORS.primary} />
                  <Col style={styles.flexText} gap={2}>
                    <AppText variant="bodySemi">{t.aiAssistant}</AppText>
                    <AppText variant="secondary" color={COLORS.textSecondary}>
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

              {/* Privacy & Data Row */}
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
                    <Icon name="shield" size={20} color={COLORS.primary} />
                    <Col style={styles.flexText} gap={2}>
                      <AppText variant="bodySemi">{t.privacyScreenTitle}</AppText>
                      <AppText variant="secondary" color={COLORS.textSecondary}>
                        {t.privacyPhotosOnDeviceTitle}
                      </AppText>
                    </Col>
                  </Row>
                  <Icon name="chevronRight" size={18} color={COLORS.textSecondary} />
                </Pressable>
              ) : null}

              {/* Plain-Language About Row */}
              {handleOpenAbout ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.aboutTitle}
                  onPress={handleOpenAbout}
                  onFocus={() => setFocusedKey('about')}
                  onBlur={() => setFocusedKey(cur => (cur === 'about' ? null : cur))}
                  style={({ pressed }) => [
                    styles.prefRow,
                    pressed && styles.pressed,
                    focusedKey === 'about' && styles.focused,
                  ]}
                >
                  <Row gap={SPACING.sm} align="center" style={styles.flexText}>
                    <Icon name="info" size={20} color={COLORS.primary} />
                    <Col style={styles.flexText} gap={2}>
                      <AppText variant="bodySemi">{t.aboutTitle}</AppText>
                      <AppText variant="secondary" color={COLORS.textSecondary}>
                        {t.aboutHowItWorksTitle}
                      </AppText>
                    </Col>
                  </Row>
                  <Icon name="chevronRight" size={18} color={COLORS.textSecondary} />
                </Pressable>
              ) : null}

              {/* Trash Row (Scans & Chats, 15-Day Retention) */}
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
                      <AppText variant="bodySemi" color={COLORS.error}>
                        {t.titleTrash}
                      </AppText>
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
            </Col>
          </Card>
        </Col>
      </ScrollView>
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
    paddingBottom: SPACING.xl,
  },
  avatarBox: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  flexText: {
    flex: 1,
  },
  flexBtn: {
    flexGrow: 1,
  },
  prefRow: {
    minHeight: 56,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.leafBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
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
