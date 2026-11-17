import React, { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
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
  Row,
  Screen,
  SPACING,
  useT,
} from '../../ui';

export interface LoginScreenProps {
  busy: boolean;
  error: string | null;
  onSignIn: (email: string, password: string) => void;
  onForgotPassword: () => void;
  onCreateAccount: () => void;
  onContinueOffline: () => void;
  onCancel?: () => void;
}

export function LoginScreen(props: LoginScreenProps) {
  const t = useT();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = () => {
    if (props.busy) return;
    props.onSignIn(email.trim(), password);
  };

  const submitLabel = props.busy ? t.signingIn : t.logInTitle;
  const createAccountLabel = t.noAccountCreateOne;
  const continueOfflineLabel = t.continueOfflineNoAccount;

  return (
    <Screen testID="login-screen">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <GreenTopCell
          testID="login-top-cell"
          title={t.logInTitle}
          subtitle={t.accountSignedOutDetail}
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
            <Icon name="info" size={16} color="#154d2e" />
            <AppText variant="secondary" color={COLORS.text} style={[styles.flexText, styles.justified]}>
              {t.logInSubtitle}
            </AppText>
          </Row>
        </FrostedCard>

        <FrostedCard style={styles.formCard}>
          <FormField
            label={t.emailLabel}
            value={email}
            onChangeText={setEmail}
            placeholder="magsasaka@halimbawa.ph"
            autoCapitalize="none"
            keyboardType="email-address"
            accessibilityLabel={t.emailLabel}
            returnKeyType="next"
            editable={!props.busy}
            helperText={t.usedDuringRegistration}
            testID="login-email-input"
          />

          <FormField
            label={t.passwordLabel}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            accessibilityLabel={t.passwordLabel}
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
            editable={!props.busy}
            testID="login-password-input"
          />

          {props.error ? <ErrorSummary errors={[props.error]} /> : null}

          <BtnForestFull
            label={submitLabel}
            accessibilityLabel={props.busy ? t.signingIn : 'Sign in'}
            disabled={props.busy}
            onPress={handleSubmit}
          />

          <BtnSubtle
            label={t.forgotPassword}
            accessibilityLabel={t.forgotPassword}
            textColor="#c2410c"
            disabled={props.busy}
            onPress={props.onForgotPassword}
            style={styles.linkBtn}
          />
        </FrostedCard>

        <BtnOutline
          label={createAccountLabel}
          accessibilityLabel={createAccountLabel}
          disabled={props.busy}
          onPress={props.onCreateAccount}
        />

        <BtnSubtle
          label={continueOfflineLabel}
          accessibilityLabel={continueOfflineLabel}
          textColor="#475569"
          disabled={props.busy}
          onPress={props.onContinueOffline}
          style={styles.linkBtn}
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
