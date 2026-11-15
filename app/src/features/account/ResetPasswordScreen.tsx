import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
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
  Screen,
  SPACING,
  useT,
} from '../../ui';

export interface ResetPasswordScreenProps {
  busy: boolean;
  error: string | null;
  onSubmitNewPassword: (password: string) => Promise<{ ok: boolean; errorKey?: string }>;
  onCancel?: () => void;
  onDone?: () => void;
}

export function ResetPasswordScreen(props: ResetPasswordScreenProps) {
  const t = useT();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [succeeded, setSucceeded] = useState(false);

  const handleSubmit = async () => {
    if (props.busy || submitting) return;

    if (password.length < 6) {
      setLocalError(t.authErrorWeakPassword);
      return;
    }

    if (password !== confirmPassword) {
      setLocalError(t.passwordMismatch);
      return;
    }

    setLocalError(null);
    setSubmitting(true);

    try {
      const outcome = await props.onSubmitNewPassword(password);
      if (outcome.ok) {
        setSucceeded(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (succeeded) {
    return (
      <Screen testID="reset-password-screen">
        <Header title={t.passwordResetSuccessTitle} />

        <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
          <Col gap={SPACING.md}>
            <Card>
              <Col gap={SPACING.sm} align="center">
                <View style={styles.iconBadge}>
                  <Icon name="check" size={28} color={COLORS.primary} />
                </View>
                <AppText
                  variant="body"
                  color={COLORS.textSecondary}
                  center
                  accessibilityLiveRegion="polite"
                >
                  {t.passwordResetSuccessDetail}
                </AppText>
              </Col>
            </Card>

            <Button
              label={t.done}
              accessibilityLabel={t.done}
              variant="primary"
              onPress={() => {
                if (props.onDone) props.onDone();
              }}
              fullWidth
            />
          </Col>
        </ScrollView>
      </Screen>
    );
  }

  const isBusy = props.busy || submitting;
  const displayError = localError || props.error;
  const submitLabel = isBusy ? t.updatingPassword : t.setNewPassword;

  return (
    <Screen testID="reset-password-screen">
      <Header
        title={t.titleResetPassword}
        subtitle={t.forgotPasswordSubtitle}
        onBack={props.onCancel}
        backLabel={t.cancel}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Col gap={SPACING.md}>
          <Card>
            <Col gap={SPACING.md}>
              <FormField
                label={t.newPasswordLabel}
                value={password}
                onChangeText={text => {
                  setPassword(text);
                  if (localError) setLocalError(null);
                }}
                secureTextEntry
                accessibilityLabel={t.newPasswordLabel}
                returnKeyType="next"
                editable={!isBusy}
                testID="reset-password-new-input"
              />

              <FormField
                label={t.confirmPasswordLabel}
                value={confirmPassword}
                onChangeText={text => {
                  setConfirmPassword(text);
                  if (localError) setLocalError(null);
                }}
                secureTextEntry
                accessibilityLabel={t.confirmPasswordLabel}
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
                editable={!isBusy}
                testID="reset-password-confirm-input"
              />

              {displayError ? <ErrorSummary errors={[displayError]} /> : null}

              <Button
                label={submitLabel}
                accessibilityLabel={submitLabel}
                variant="primary"
                onPress={handleSubmit}
                disabled={isBusy}
                fullWidth
              />

              {props.onCancel ? (
                <Button
                  label={t.cancel}
                  accessibilityLabel={t.cancel}
                  variant="secondary"
                  onPress={props.onCancel}
                  disabled={isBusy}
                  fullWidth
                />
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
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
