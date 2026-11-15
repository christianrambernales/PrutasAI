import React, { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import {
  AppText,
  Button,
  Card,
  Col,
  COLORS,
  ErrorSummary,
  FormField,
  Header,
  Icon,
  RADIUS,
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
  const isFil = t.logInTitle === 'Mag-log in';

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
      <Header
        title={t.signUp}
        onBack={props.onCancel}
        backLabel={t.cancel}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Col gap={SPACING.md}>
          <Row gap={SPACING.xs} align="center" style={styles.infoBanner}>
            <Icon name="shield" size={16} color={COLORS.primary} />
            <AppText variant="secondary" color={COLORS.text} style={styles.flexText}>
              {t.privacyPhotosOnDeviceBody}
            </AppText>
          </Row>

          <Card>
            <Col gap={SPACING.md}>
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
                helperText={isFil ? 'Magpapadala ng confirmation link' : 'We will send a confirmation link'}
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
                helperText={isFil ? 'Hindi bababa sa 8 karakter' : 'At least 8 characters'}
                testID="signup-password-input"
              />

              <FormField
                label={isFil ? 'Ulitin ang Password' : 'Confirm Password'}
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

              <Button
                label={submitLabel}
                accessibilityLabel={submitLabel}
                variant="primary"
                disabled={props.busy}
                onPress={handleSubmit}
                fullWidth
              />
            </Col>
          </Card>

          <Col gap={SPACING.xs}>
            <Button
              label={t.alreadyHaveAccount}
              accessibilityLabel={t.alreadyHaveAccount}
              variant="secondary"
              disabled={props.busy}
              onPress={props.onGoToSignIn}
              fullWidth
            />
            {props.onContinueOffline ? (
              <Button
                label={t.continueOffline}
                accessibilityLabel={t.continueOffline}
                variant="ghost"
                disabled={props.busy}
                onPress={props.onContinueOffline}
                fullWidth
              />
            ) : null}
          </Col>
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
  },
  flexText: {
    flex: 1,
  },
  infoBanner: {
    backgroundColor: COLORS.primarySurface,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.leafBorder,
  },
});
