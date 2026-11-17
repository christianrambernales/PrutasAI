import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText,
  BtnForestFull,
  BtnOutline,
  BtnSubtle,
  COLORS,
  ErrorSummary,
  FrostedCard,
  GreenTopCell,
  Icon,
  Row,
  Screen,
  SPACING,
  StatusBadge,
  useT,
} from '../../ui';

export interface EmailConfirmationScreenProps {
  email: string;
  busy: boolean;
  error: string | null;
  message: string | null;
  onResend: () => void;
  onContinueOffline: () => void;
  onBackToSignIn?: () => void;
}

export function EmailConfirmationScreen(props: EmailConfirmationScreenProps) {
  const t = useT();

  const title = t.checkYourEmail;
  const resendLabel = props.busy ? t.resendingConfirmation : t.resendEmail;
  const backSignInLabel = t.backToLogIn;
  const offlineLabel = t.continueUsingOffline;

  return (
    <Screen testID="email-confirmation-screen">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <GreenTopCell
          centered
          testID="email-confirmation-top-cell"
          headerIcon={
            <View style={styles.topIconCircle}>
              <Icon name="mail" size={28} color="#ffffff" />
            </View>
          }
          title={title}
          rightAction={
            props.onBackToSignIn ? (
              <BtnSubtle
                label={t.goBack}
                accessibilityLabel={t.goBack}
                textColor="#ffffff"
                onPress={props.onBackToSignIn}
                style={styles.backBtn}
              />
            ) : undefined
          }
        />

        <FrostedCard style={styles.card}>
          <AppText variant="body" color={COLORS.textSecondary} style={styles.justified}>
            {t.sentConfirmationLinkTo}
          </AppText>

          <View style={styles.emailBadgeWrap}>
            <StatusBadge variant="info" label={props.email} />
          </View>

          <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
            {t.clickVerificationLinkHint}
          </AppText>
        </FrostedCard>

        {props.message ? (
          <FrostedCard accentBorder="info" style={styles.infoBanner}>
            <Row gap={SPACING.xs} align="center" accessibilityLiveRegion="polite">
              <Icon name="info" size={16} color={COLORS.info} />
              <AppText variant="secondary" color={COLORS.text} style={[styles.flexText, styles.justified]}>
                {props.message}
              </AppText>
            </Row>
          </FrostedCard>
        ) : null}

        {props.error ? <ErrorSummary errors={[props.error]} /> : null}

        <BtnForestFull
          label={resendLabel}
          accessibilityLabel={resendLabel}
          icon={<Icon name="refresh" size={18} color="#ffffff" />}
          disabled={props.busy}
          onPress={() => {
            if (!props.busy) props.onResend();
          }}
        />

        {props.onBackToSignIn ? (
          <BtnOutline
            label={backSignInLabel}
            accessibilityLabel={backSignInLabel}
            disabled={props.busy}
            onPress={props.onBackToSignIn}
          />
        ) : null}

        <BtnSubtle
          label={offlineLabel}
          accessibilityLabel={offlineLabel}
          textColor="#475569"
          disabled={props.busy}
          onPress={props.onContinueOffline}
          style={styles.offlineBtn}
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
  backBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    paddingHorizontal: 10,
    minHeight: 48,
    justifyContent: 'center',
  },
  topIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    gap: 10,
  },
  emailBadgeWrap: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  justified: {
    textAlign: 'justify',
  },
  flexText: {
    flex: 1,
  },
  infoBanner: {
    backgroundColor: '#e0f2fe',
  },
  offlineBtn: {
    minHeight: 48,
    justifyContent: 'center',
    alignSelf: 'center',
  },
});
