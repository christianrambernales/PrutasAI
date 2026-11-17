import React, { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import {
  AppText,
  BtnOrangeFull,
  BtnOutline,
  BtnSubtle,
  COLORS,
  ErrorSummary,
  FormField,
  FrostedCard,
  GreenTopCell,
  Icon,
  Row,
  Screen,
  SPACING,
  useT,
} from '../../ui';
import { EmailConfirmationScreen } from './EmailConfirmationScreen';

export interface SignUpScreenProps {
  busy: boolean;
  error: string | null;
  confirmationPendingEmail?: string | null;
  noticeMessage?: string | null;
  onSignUp: (email: string, password: string) => void;
  onGoToSignIn: () => void;
  onResendConfirmation?: (email?: string) => void;
  onContinueOffline?: () => void;
  onCancel?: () => void;
}

export function SignUpScreen(props: SignUpScreenProps) {
  const t = useT();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  if (props.confirmationPendingEmail) {
    return (
      <EmailConfirmationScreen
        email={props.confirmationPendingEmail}
        busy={props.busy}
        error={props.error}
        message={props.noticeMessage ?? null}
        onResend={() => props.onResendConfirmation?.(props.confirmationPendingEmail!)}
        onBackToSignIn={props.onGoToSignIn}
        onContinueOffline={() => props.onContinueOffline?.()}
      />
    );
  }

  const handleSubmit = () => {
    if (props.busy) return;

    if (password.length > 0 && password.length < 8) {
      setLocalError(t.authErrorWeakPassword);
      return;
    }

    if (confirmPassword.length > 0 && password !== confirmPassword) {
      setLocalError(t.passwordMismatch);
      return;
    }

    setLocalError(null);
    props.onSignUp(email.trim(), password);
  };

  const displayError = localError || props.error;
  const submitLabel = props.busy ? t.signingIn : t.signUp;

  return (
    <Screen testID="signup-screen">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <GreenTopCell
          testID="signup-top-cell"
          title={t.signUp}
          subtitle={t.privacyPhotosOnDeviceTitle}
          rightAction={
            props.onCancel ? (
              <BtnSubtle
                label={t.cancel}
                accessibilityLabel={t.cancel}
                textColor="#ffffff"
                onPress={props.onCancel}
                style={styles.cancelBtn}
              />
            ) : undefined
          }
        />

        <FrostedCard accentBorder="forest" style={styles.infoBanner}>
          <Row gap={SPACING.xs} align="center">
            <Icon name="shield" size={16} color="#154d2e" />
            <AppText variant="secondary" color={COLORS.text} style={[styles.flexText, styles.justified]}>
              {t.privacyPhotosOnDeviceBody}
            </AppText>
          </Row>
        </FrostedCard>

        <FrostedCard style={styles.formCard}>
          <FormField
            label={t.emailLabel}
            value={email}
            onChangeText={text => {
              setEmail(text);
              if (localError) setLocalError(null);
            }}
            placeholder="magsasaka@halimbawa.ph"
            autoCapitalize="none"
            keyboardType="email-address"
            accessibilityLabel="Email"
            returnKeyType="next"
            editable={!props.busy}
            helperText={t.sendConfirmationLinkHint}
            testID="signup-email-input"
          />

          <FormField
            label={t.passwordLabel}
            value={password}
            onChangeText={text => {
              setPassword(text);
              if (localError) setLocalError(null);
            }}
            secureTextEntry
            accessibilityLabel="Password"
            returnKeyType="next"
            editable={!props.busy}
            helperText={t.passwordLengthHint}
            testID="signup-password-input"
          />

          <FormField
            label={t.confirmPasswordLabel}
            value={confirmPassword}
            onChangeText={text => {
              setConfirmPassword(text);
              if (localError) setLocalError(null);
            }}
            secureTextEntry
            accessibilityLabel="Confirm password"
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
            editable={!props.busy}
            testID="signup-confirm-password-input"
          />

          {displayError ? <ErrorSummary errors={[displayError]} /> : null}

          <BtnOrangeFull
            label={submitLabel}
            accessibilityLabel={submitLabel}
            disabled={props.busy}
            onPress={handleSubmit}
          />
        </FrostedCard>

        <BtnOutline
          label={t.alreadyHaveAccount}
          accessibilityLabel={t.alreadyHaveAccount}
          disabled={props.busy}
          onPress={props.onGoToSignIn}
        />

        {props.onContinueOffline ? (
          <BtnSubtle
            label={t.continueOffline}
            accessibilityLabel={t.continueOffline}
            textColor="#475569"
            disabled={props.busy}
            onPress={props.onContinueOffline}
            style={styles.linkBtn}
          />
        ) : null}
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
  cancelBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    paddingHorizontal: 10,
    minHeight: 48,
    justifyContent: 'center',
  },
  infoBanner: {
    backgroundColor: '#eaf4ed',
  },
  formCard: {
    gap: 12,
  },
  flexText: {
    flex: 1,
  },
  justified: {
    textAlign: 'justify',
  },
  linkBtn: {
    minHeight: 48,
    justifyContent: 'center',
    alignSelf: 'center',
  },
});
