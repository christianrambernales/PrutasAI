import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AppText,
  BtnOutline,
  BtnSubtle,
  Col,
  COLORS,
  FONTS,
  FrostedCard,
  GreenTopCell,
  Icon,
  LoadingState,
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

  const offlineLabel = t.welcomePathOfflineTitle;
  const accountLabel = t.welcomePathAccountTitle;

  return (
    <Screen testID="welcome-screen">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <GreenTopCell
          centered
          testID="welcome-top-cell"
          headerIcon={
            <View style={styles.heroIconCircle}>
              <Icon name="leaf" size={28} color="#ffffff" />
            </View>
          }
          title={t.welcomeHeaderTitle}
          subtitle={t.welcomeSubtitle}
        />

        <FrostedCard style={styles.langCard}>
          <Row justify="space-between" align="center" gap={SPACING.sm} wrap>
            <Col style={styles.flexText} gap={2}>
              <Text style={styles.langTitle}>{t.welcomeSelectLanguage}</Text>
              <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
                {t.welcomeLanguageHint}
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
                  styles.langBtn,
                  isFil ? styles.langBtnActive : styles.langBtnInactive,
                  pressed && styles.pressed,
                  focusedKey === 'lang-fil' && styles.focused,
                ]}
              >
                <Text
                  style={[
                    styles.langBtnText,
                    isFil ? styles.langBtnTextActive : styles.langBtnTextInactive,
                  ]}
                >
                  FIL
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="English language"
                accessibilityState={{ selected: !isFil }}
                onPress={() => void onSelectLanguage?.('EN')}
                onFocus={() => setFocusedKey('lang-en')}
                onBlur={() => setFocusedKey(cur => (cur === 'lang-en' ? null : cur))}
                style={({ pressed }) => [
                  styles.langBtn,
                  !isFil ? styles.langBtnActive : styles.langBtnInactive,
                  pressed && styles.pressed,
                  focusedKey === 'lang-en' && styles.focused,
                ]}
              >
                <Text
                  style={[
                    styles.langBtnText,
                    !isFil ? styles.langBtnTextActive : styles.langBtnTextInactive,
                  ]}
                >
                  EN
                </Text>
              </Pressable>
            </Row>
          </Row>
        </FrostedCard>

        <FrostedCard
          accentBorder="forest"
          surfaceColor={lastPath === 'offline' ? '#eaf4ed' : '#f7fbf8'}
          onPress={() => void handlePathPress('offline')}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={offlineLabel}
          accessibilityState={{ selected: lastPath === 'offline', disabled: busy }}
          style={styles.pathCard}
        >
          <Row gap={SPACING.sm} align="flex-start">
            <View style={styles.pathIconBox}>
              <Icon name="shield" size={22} color="#154d2e" />
            </View>
            <Col style={styles.flexText} gap={4}>
              <Text style={[styles.pathTitle, styles.path1Title]}>{offlineLabel}</Text>
              <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
                {t.welcomePathOfflineDetail}
              </AppText>
            </Col>
          </Row>
        </FrostedCard>

        <FrostedCard
          accentBorder="info"
          surfaceColor={lastPath === 'account' ? '#f0f9ff' : '#ffffff'}
          onPress={() => void handlePathPress('account')}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={accountLabel}
          accessibilityState={{ selected: lastPath === 'account', disabled: busy }}
          style={styles.pathCard}
        >
          <Row gap={SPACING.sm} align="flex-start">
            <View style={styles.pathIconBoxInfo}>
              <Icon name="cloud" size={22} color="#0369a1" />
            </View>
            <Col style={styles.flexText} gap={4}>
              <Text style={[styles.pathTitle, styles.path2Title]}>{accountLabel}</Text>
              <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
                {t.welcomePathAccountDetail}
              </AppText>
            </Col>
          </Row>
        </FrostedCard>

        {error ? (
          <Col gap={SPACING.sm}>
            <AppText
              variant="secondarySemi"
              color={COLORS.error}
              accessibilityRole="alert"
              accessibilityLiveRegion="assertive"
              style={styles.justified}
            >
              {t.onboardingSaveFailed}
            </AppText>
            <BtnOutline
              label={t.retry}
              onPress={() => {
                if (lastPath) void handlePathPress(lastPath);
              }}
            />
          </Col>
        ) : null}

        {busy ? <LoadingState label={t.signingIn} /> : null}

        <BtnSubtle
          label={t.welcomeAlreadyHaveAccount}
          accessibilityLabel={t.welcomeAlreadyHaveAccount}
          textColor="#154d2e"
          disabled={busy}
          onPress={() => void handleSignIn()}
          style={styles.signInBtn}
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
  heroIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  langCard: {
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  langTitle: {
    fontSize: 14,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#154d2e',
  },
  langBtn: {
    minWidth: 54,
    minHeight: 48,
    paddingHorizontal: SPACING.md,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langBtnActive: {
    backgroundColor: '#fef3c7',
    borderColor: '#fde68a',
  },
  langBtnInactive: {
    backgroundColor: '#ffffff',
    borderColor: '#d1fae5',
  },
  langBtnText: {
    fontSize: 13,
    fontWeight: '800',
    fontFamily: FONTS.bold,
  },
  langBtnTextActive: {
    color: '#92400e',
  },
  langBtnTextInactive: {
    color: '#475569',
  },
  flexText: {
    flex: 1,
  },
  justified: {
    textAlign: 'justify',
  },
  pathCard: {
    padding: 16,
  },
  pathIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#eaf4ed',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  pathIconBoxInfo: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#e0f2fe',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  pathTitle: {
    fontSize: 14,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
  },
  path1Title: {
    color: '#154d2e',
  },
  path2Title: {
    color: '#1e293b',
  },
  signInBtn: {
    minHeight: 48,
    justifyContent: 'center',
    alignSelf: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
  focused: {
    borderColor: COLORS.focus,
    borderWidth: 2,
  },
});
