import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText,
  BtnForestFull,
  BtnOutline,
  BtnSubtle,
  COLORS,
  ErrorSummary,
  FormField,
  FrostedCard,
  GreenTopCell,
  Icon,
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
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          <GreenTopCell
            centered
            headerIcon={
              <View style={styles.topIconCircle}>
                <Icon name="check" size={28} color="#ffffff" />
              </View>
            }
            title={t.passwordResetSuccessTitle}
          />

          <FrostedCard style={styles.card}>
            <AppText
              variant="body"
              color={COLORS.textSecondary}
              style={styles.justified}
              accessibilityLiveRegion="polite"
            >
              {t.passwordResetSuccessDetail}
            </AppText>
          </FrostedCard>

          <BtnForestFull
            label={t.done}
            accessibilityLabel={t.done}
            onPress={() => {
              if (props.onDone) props.onDone();
            }}
          />
        </ScrollView>
      </Screen>
    );
  }

  const isBusy = props.busy || submitting;
  const displayError = localError || props.error;
  const submitLabel = isBusy ? t.updatingPassword : t.setNewPassword;

  return (
    <Screen testID="reset-password-screen">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <GreenTopCell
          testID="reset-password-top-cell"
          title={t.titleResetPassword}
          subtitle={t.forgotPasswordSubtitle}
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

        <FrostedCard style={styles.card}>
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

          <BtnForestFull
            label={submitLabel}
            accessibilityLabel={submitLabel}
            onPress={handleSubmit}
            disabled={isBusy}
          />

          {props.onCancel ? (
            <BtnOutline
              label={t.cancel}
              accessibilityLabel={t.cancel}
              onPress={props.onCancel}
              disabled={isBusy}
            />
          ) : null}
        </FrostedCard>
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
  topIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    gap: 12,
  },
  justified: {
    textAlign: 'justify',
  },
});
