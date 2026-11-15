import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText,
  Button,
  Card,
  Col,
  COLORS,
  CropIllustration,
  Header,
  Icon,
  LoadingState,
  RADIUS,
  Row,
  Screen,
  SPACING,
  useLanguage,
  useT,
} from '../../ui';
import { strings, type Language } from '../../ui/i18n/strings';

export interface WelcomeScreenProps {
  currentLanguage?: Language;
  onChooseAccount?: () => void | Promise<void>;
  onChooseOffline?: () => void | Promise<void>;
  onChooseLocal?: () => void | Promise<void>;
  onCreateAccount?: () => void | Promise<void>;
  onContinueOffline?: () => void | Promise<void>;
  onSignIn?: () => void | Promise<void>;
  onLogin?: () => void | Promise<void>;
  onSelectLanguage?: (lang: Language) => void | Promise<void>;
}

export function WelcomeScreen(props: WelcomeScreenProps) {
  const {
    currentLanguage,
    onChooseAccount,
    onChooseOffline,
    onChooseLocal,
    onCreateAccount,
    onContinueOffline,
    onSignIn,
    onLogin,
    onSelectLanguage,
  } = props;

  const hookT = useT();
  const hookLang = useLanguage();
  const activeLang = currentLanguage ?? hookLang;
  const t = currentLanguage ? strings(currentLanguage) : hookT;
  const isFil = activeLang === 'FIL';

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [lastPath, setLastPath] = useState<'account' | 'offline' | null>(null);
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  const handleOffline = onContinueOffline ?? onChooseLocal ?? onChooseOffline;
  const handleAccount = onCreateAccount ?? onChooseAccount;

  const handlePathPress = async (path: 'account' | 'offline') => {
    if (busy) return;
    setLastPath(path);
    setBusy(true);
    setError(null);
    try {
      const fn = path === 'account' ? handleAccount : handleOffline;
      if (fn) await fn();
    } catch (e) {
      setError(e instanceof Error ? e : new Error('Unknown error'));
    } finally {
      setBusy(false);
    }
  };

  const handleSignIn = async () => {
    if (busy) return;
    if (onLogin) {
      await onLogin();
    } else if (onSignIn) {
      await onSignIn();
    } else if (handleAccount) {
      await handleAccount();
    }
  };

  const offlineLabel = isFil
    ? 'Magpatuloy nang Ganap na Offline (Rekomendado)'
    : 'Continue Fully Offline (Recommended)';
  const accountLabel = isFil
    ? 'Gumawa ng Account (Opsyonal na Cloud Sync)'
    : 'Create Account (Optional Sync)';

  return (
    <Screen testID="welcome-screen">
      <Header title={t.welcomeHeaderTitle} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Col gap={SPACING.md}>
          <Card>
            <Col gap={SPACING.sm} align="center">
              <Row gap={SPACING.sm} align="center" justify="center">
                <CropIllustration crop="mango" size={44} />
                <CropIllustration crop="banana" size={44} />
                <CropIllustration crop="papaya" size={44} />
              </Row>
              <AppText variant="body" color={COLORS.textSecondary} style={styles.centered}>
                {t.welcomeSubtitle}
              </AppText>
            </Col>
          </Card>

          <Card>
            <Row justify="space-between" align="center" gap={SPACING.sm} wrap>
              <Col style={styles.flexText} gap={2}>
                <AppText variant="bodySemi">{t.welcomeSelectLanguage}</AppText>
                <AppText variant="secondary" color={COLORS.textSecondary}>
                  {isFil ? 'Filipino' : 'English'}
                </AppText>
              </Col>

              <Row gap={SPACING.xs}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Filipino language"
                  accessibilityState={{ selected: isFil }}
                  onPress={() => void onSelectLanguage?.('FIL')}
                  onFocus={() => setFocusedKey('lang-fil')}
                  onBlur={() => setFocusedKey(cur => (cur === 'lang-fil' ? null : cur))}
                  style={({ pressed }) => [
                    styles.langButton,
                    isFil && styles.langButtonActive,
                    pressed && styles.pressed,
                    focusedKey === 'lang-fil' && styles.focused,
                  ]}
                >
                  <AppText
                    variant="secondarySemi"
                    color={isFil ? COLORS.surface : COLORS.text}
                  >
                    FIL
                  </AppText>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="English language"
                  accessibilityState={{ selected: !isFil }}
                  onPress={() => void onSelectLanguage?.('EN')}
                  onFocus={() => setFocusedKey('lang-en')}
                  onBlur={() => setFocusedKey(cur => (cur === 'lang-en' ? null : cur))}
                  style={({ pressed }) => [
                    styles.langButton,
                    !isFil && styles.langButtonActive,
                    pressed && styles.pressed,
                    focusedKey === 'lang-en' && styles.focused,
                  ]}
                >
                  <AppText
                    variant="secondarySemi"
                    color={!isFil ? COLORS.surface : COLORS.text}
                  >
                    EN
                  </AppText>
                </Pressable>
              </Row>
            </Row>
          </Card>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={offlineLabel}
            accessibilityState={{ selected: lastPath === 'offline', disabled: busy }}
            disabled={busy}
            onPress={() => void handlePathPress('offline')}
            onFocus={() => setFocusedKey('path-offline')}
            onBlur={() => setFocusedKey(cur => (cur === 'path-offline' ? null : cur))}
            style={({ pressed }) => [
              styles.pathCard,
              styles.pathPrimary,
              lastPath === 'offline' && styles.pathSelected,
              pressed && styles.pressed,
              focusedKey === 'path-offline' && styles.focused,
            ]}
          >
            <Row gap={SPACING.sm} align="flex-start">
              <View style={styles.pathIconBox}>
                <Icon name="shield" size={22} color={COLORS.primary} />
              </View>
              <Col style={styles.flexText} gap={4}>
                <AppText variant="bodySemi" color={COLORS.primary}>
                  {offlineLabel}
                </AppText>
                <AppText variant="secondary" color={COLORS.textSecondary}>
                  {isFil
                    ? 'Walang account o internet na kailangan. Lahat ng litrato at tala ay mananatili lamang sa telepono.'
                    : 'No registration needed. Photographs and records remain completely on-device.'}
                </AppText>
              </Col>
            </Row>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={accountLabel}
            accessibilityState={{ selected: lastPath === 'account', disabled: busy }}
            disabled={busy}
            onPress={() => void handlePathPress('account')}
            onFocus={() => setFocusedKey('path-account')}
            onBlur={() => setFocusedKey(cur => (cur === 'path-account' ? null : cur))}
            style={({ pressed }) => [
              styles.pathCard,
              lastPath === 'account' && styles.pathSelected,
              pressed && styles.pressed,
              focusedKey === 'path-account' && styles.focused,
            ]}
          >
            <Row gap={SPACING.sm} align="flex-start">
              <View style={styles.pathIconBox}>
                <Icon name="cloud" size={22} color={COLORS.info} />
              </View>
              <Col style={styles.flexText} gap={4}>
                <AppText variant="bodySemi">{accountLabel}</AppText>
                <AppText variant="secondary" color={COLORS.textSecondary}>
                  {isFil
                    ? 'I-sync ang mga tala ng pagsubaybay sa pagitan ng mga telepono gamit ang iyong email.'
                    : 'Sync monitoring checkpoints across devices using your email.'}
                </AppText>
              </Col>
            </Row>
          </Pressable>

          {error ? (
            <Col gap={SPACING.sm}>
              <AppText
                variant="secondarySemi"
                color={COLORS.error}
                accessibilityRole="alert"
                accessibilityLiveRegion="assertive"
              >
                {t.onboardingSaveFailed}
              </AppText>
              <Button
                label={t.retry}
                onPress={() => {
                  if (lastPath) void handlePathPress(lastPath);
                }}
                variant="secondary"
              />
            </Col>
          ) : null}

          {busy ? <LoadingState label={t.signingIn} /> : null}

          <Button
            label={t.welcomeAlreadyHaveAccount}
            variant="ghost"
            disabled={busy}
            onPress={() => void handleSignIn()}
            fullWidth
          />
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
  centered: {
    textAlign: 'center',
  },
  flexText: {
    flex: 1,
  },
  langButton: {
    minWidth: 52,
    minHeight: 48,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.fieldParchment,
    borderWidth: 1,
    borderColor: COLORS.leafBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  pathCard: {
    minHeight: 72,
    padding: SPACING.md,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.cardSurface,
    borderWidth: 1.5,
    borderColor: COLORS.leafBorder,
  },
  pathPrimary: {
    backgroundColor: COLORS.primarySurface,
    borderColor: COLORS.primary,
  },
  pathSelected: {
    borderWidth: 2,
    borderColor: COLORS.primaryDark,
  },
  pathIconBox: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  pressed: {
    opacity: 0.85,
  },
  focused: {
    borderColor: COLORS.focus,
    borderWidth: 2,
  },
});
