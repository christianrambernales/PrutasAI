import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  AppText,
  BtnOrangeFull,
  BtnOutline,
  BtnSubtle,
  Col,
  COLORS,
  FONTS,
  FrostedCard,
  Icon,
  LoadingState,
  Row,
  Screen,
  SPACING,
  StatusBadge,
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

  const featurePills = isFil
    ? ['Gumagana Offline', '10-Araw na Subaybay', 'Lokal ang Litrato']
    : ['Offline Analysis', 'Day 1 · 5 · 10 Tracking', 'Photos Stay Local'];

  return (
    <Screen testID="welcome-screen" style={styles.screenBg}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Botanical Gradient Hero Banner (matches ui-restoration-preview.html) */}
        <LinearGradient
          testID="welcome-top-cell"
          colors={['#154d2e', '#0b2b19', '#071e11']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroBanner}
        >
          <View pointerEvents="none" style={styles.heroGlowTopRight} />
          <View pointerEvents="none" style={styles.heroGlowBottomLeft} />
          <View style={styles.heroTopRow}>
            <View style={styles.brandChip}>
              <Text style={styles.brandChipText}>PrutasAI PH</Text>
            </View>

            <View
              accessibilityRole="radiogroup"
              accessibilityLabel={t.welcomeSelectLanguage}
              style={styles.langSwitchTrack}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="English language"
                accessibilityState={{ selected: !isFil }}
                onPress={() => void onSelectLanguage?.('EN')}
                onFocus={() => setFocusedKey('lang-en')}
                onBlur={() => setFocusedKey(cur => (cur === 'lang-en' ? null : cur))}
                style={({ pressed }) => [
                  styles.langPill,
                  !isFil && styles.langPillActive,
                  pressed && styles.pressed,
                  focusedKey === 'lang-en' && styles.focused,
                ]}
              >
                <Text style={[styles.langPillText, !isFil && styles.langPillTextActive]}>EN</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Filipino language"
                accessibilityState={{ selected: isFil }}
                onPress={() => void onSelectLanguage?.('FIL')}
                onFocus={() => setFocusedKey('lang-fil')}
                onBlur={() => setFocusedKey(cur => (cur === 'lang-fil' ? null : cur))}
                style={({ pressed }) => [
                  styles.langPill,
                  isFil && styles.langPillActive,
                  pressed && styles.pressed,
                  focusedKey === 'lang-fil' && styles.focused,
                ]}
              >
                <Text style={[styles.langPillText, isFil && styles.langPillTextActive]}>FIL</Text>
              </Pressable>
            </View>
          </View>

          <Text accessibilityRole="header" style={styles.heroTitle}>
            {t.welcomeHeaderTitle}
          </Text>
          <Text style={styles.heroSubtitle}>
            {t.welcomeSubtitle}
          </Text>

          <View style={styles.featureChipsRow}>
            {featurePills.map(label => (
              <View key={label} style={styles.featureMiniPill}>
                <Text style={styles.featureMiniPillText}>{label}</Text>
              </View>
            ))}
          </View>
        </LinearGradient>

        {/* Primary Recommended Offline Path Card */}
        <FrostedCard
          surfaceColor={lastPath === 'offline' ? '#fff4eb' : '#fffaf6'}
          style={styles.offlineCard}
        >
          <View style={styles.offlineHeaderRow}>
            <Text style={styles.offlineTitle}>{offlineLabel}</Text>
            <StatusBadge
              variant="healthy"
              label={isFil ? 'Rekomendado' : 'Recommended'}
            />
          </View>
          <AppText variant="secondary" color={COLORS.textSecondary} style={styles.offlineBody}>
            {t.welcomePathOfflineDetail}
          </AppText>
          <BtnOrangeFull
            testID="welcome-offline-cta"
            label={isFil ? 'Magsimula nang Offline' : 'Get Started Offline'}
            accessibilityLabel={offlineLabel}
            disabled={busy}
            onPress={() => void handlePathPress('offline')}
          />
        </FrostedCard>

        {/* Optional Cloud Sync Account Card (plain text, zero emojis) */}
        <FrostedCard
          surfaceColor={lastPath === 'account' ? '#f0f9ff' : '#ffffff'}
          onPress={() => void handlePathPress('account')}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={accountLabel}
          accessibilityState={{ selected: lastPath === 'account', disabled: busy }}
          style={styles.accountCard}
        >
          <Row justify="space-between" align="center" gap={SPACING.sm}>
            <Col style={styles.flexText} gap={2}>
              <Text style={styles.accountTitle}>{accountLabel}</Text>
              <AppText variant="secondary" color={COLORS.textSecondary}>
                {t.welcomePathAccountDetail}
              </AppText>
            </Col>
            <Icon name="chevronRight" size={18} color="#154d2e" />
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
          label={`${t.welcomeAlreadyHaveAccount} →`}
          accessibilityLabel={t.welcomeAlreadyHaveAccount}
          textColor="#154d2e"
          disabled={busy}
          onPress={() => void handleSignIn()}
          style={styles.signInBtn}
          textStyle={styles.signInBtnText}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenBg: {
    backgroundColor: '#eaf4ed',
  },
  scroll: {
    flex: 1,
    backgroundColor: '#f2f6f3',
  },
  container: {
    flexGrow: 1,
    padding: 14,
    paddingBottom: SPACING.xl,
    gap: 12,
  },
  heroBanner: {
    borderRadius: 26,
    overflow: 'hidden',
    position: 'relative',
    paddingTop: 16,
    paddingHorizontal: 18,
    paddingBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    shadowColor: '#0b2b19',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  heroGlowTopRight: {
    position: 'absolute',
    top: -42,
    right: -36,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(234, 88, 12, 0.22)',
  },
  heroGlowBottomLeft: {
    position: 'absolute',
    bottom: -48,
    left: -30,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(74, 222, 128, 0.18)',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  brandChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  brandChipText: {
    fontSize: 11,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    letterSpacing: 0.3,
    color: '#dcfce7',
  },
  langSwitchTrack: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: 999,
    padding: 2,
    gap: 2,
  },
  langPill: {
    minWidth: 40,
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langPillActive: {
    backgroundColor: '#ffffff',
  },
  langPillText: {
    fontSize: 11,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#cbd5e1',
  },
  langPillTextActive: {
    color: '#0b2b19',
  },
  heroTitle: {
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#ffffff',
    textAlign: 'center',
    letterSpacing: -0.4,
    marginTop: 4,
  },
  heroSubtitle: {
    fontSize: 12.5,
    lineHeight: 18,
    fontFamily: FONTS.regular,
    color: '#d1fae5',
    textAlign: 'justify',
    marginTop: 8,
  },
  featureChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
  },
  featureMiniPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.11)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: 999,
  },
  featureMiniPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    fontFamily: FONTS.bold,
    color: '#ecfdf5',
  },
  offlineCard: {
    padding: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(194, 65, 12, 0.28)',
    gap: 8,
  },
  offlineHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  offlineTitle: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#0f1d14',
  },
  offlineBody: {
    marginBottom: 4,
  },
  accountCard: {
    paddingVertical: 14,
    paddingHorizontal: 15,
  },
  accountTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#0f1d14',
  },
  chevronText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#154d2e',
  },
  flexText: {
    flex: 1,
  },
  justified: {
    textAlign: 'justify',
  },
  signInBtn: {
    alignSelf: 'center',
    minHeight: 48,
    marginTop: 2,
  },
  signInBtnText: {
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
  },
  pressed: {
    opacity: 0.85,
  },
  focused: {
    borderWidth: 2,
    borderColor: '#0284c7',
  },
});
