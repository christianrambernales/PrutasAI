import React, { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import {
  AppText,
  BtnForestFull,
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

export interface ForgotPasswordScreenProps {
  busy: boolean;
  error: string | null;
  message: string | null;
  onSubmit: (email: string) => void;
  onBack: () => void;
}

export function ForgotPasswordScreen(props: ForgotPasswordScreenProps) {
  const t = useT();
  const [email, setEmail] = useState('');

  const handleSubmit = () => {
    if (props.busy) return;
    props.onSubmit(email.trim());
  };

  const submitLabel = props.busy ? t.sendingResetLink : t.sendResetLink;

  return (
    <Screen testID="forgot-password-screen">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <GreenTopCell
          testID="forgot-password-top-cell"
          title={t.titleResetPassword}
          subtitle={t.forgotPasswordSubtitle}
          rightAction={
            <BtnSubtle
              label={t.cancel}
              accessibilityLabel={t.cancel}
              textColor="#ffffff"
              onPress={props.onBack}
              style={styles.cancelBtn}
            />
          }
        />

        <FrostedCard style={styles.formCard}>
          <FormField
            label={t.registeredEmailLabel}
            value={email}
            onChangeText={setEmail}
            placeholder="magsasaka@halimbawa.ph"
            autoCapitalize="none"
            keyboardType="email-address"
            accessibilityLabel={t.emailLabel}
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
            editable={!props.busy}
            helperText={t.recoveryInstructionsHint}
          />

          {props.message ? (
            <Row gap={SPACING.xs} align="center" style={styles.infoBanner}>
              <Icon name="info" size={16} color={COLORS.info} />
              <AppText variant="secondary" color={COLORS.text} style={[styles.flexText, styles.justified]}>
                {props.message}
              </AppText>
            </Row>
          ) : null}

          {props.error ? <ErrorSummary errors={[props.error]} /> : null}

          <BtnForestFull
            label={submitLabel}
            accessibilityLabel={submitLabel}
            disabled={props.busy}
            onPress={handleSubmit}
          />
        </FrostedCard>

        <BtnSubtle
          label={t.backToLogIn}
          accessibilityLabel={t.backToLogIn}
          textColor="#154d2e"
          disabled={props.busy}
          onPress={props.onBack}
          style={styles.backBtn}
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
  cancelBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    paddingHorizontal: 10,
    minHeight: 48,
    justifyContent: 'center',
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
  infoBanner: {
    backgroundColor: '#e0f2fe',
    borderRadius: 10,
    padding: SPACING.sm,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  backBtn: {
    minHeight: 48,
    justifyContent: 'center',
    alignSelf: 'center',
  },
});
