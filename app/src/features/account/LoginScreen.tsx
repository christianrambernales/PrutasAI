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
  const isFil = t.logInTitle === 'Mag-log in';

  const handleSubmit = () => {
    if (props.busy) return;
    props.onSignIn(email.trim(), password);
  };

  const submitLabel = props.busy
    ? t.signingIn
    : t.logInTitle;

  const createAccountLabel = isFil
    ? 'Wala pang account? Gumawa rito'
    : 'Don’t have an account? Create one';

  const continueOfflineLabel = isFil
    ? 'Magpatuloy nang Offline (Walang Account)'
    : 'Continue Offline (No Account)';

  return (
    <Screen testID="login-screen">
      <Header
        title={t.logInTitle}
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
            <Icon name="info" size={16} color={COLORS.info} />
            <AppText variant="secondary" color={COLORS.text} style={styles.flexText}>
              {t.logInSubtitle}
            </AppText>
          </Row>

          <Card>
            <Col gap={SPACING.md}>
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
                helperText={isFil ? 'Ginamit noong pagpaparehistro' : 'Used during registration'}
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

              <Button
                label={submitLabel}
                accessibilityLabel={props.busy ? t.signingIn : 'Sign in'}
                variant="primary"
                disabled={props.busy}
                onPress={handleSubmit}
                fullWidth
              />

              <Button
                label={t.forgotPassword}
                accessibilityLabel={t.forgotPassword}
                variant="ghost"
                disabled={props.busy}
                onPress={props.onForgotPassword}
                fullWidth
              />
            </Col>
          </Card>

          <Col gap={SPACING.xs}>
            <Button
              label={createAccountLabel}
              accessibilityLabel={createAccountLabel}
              variant="secondary"
              disabled={props.busy}
              onPress={props.onCreateAccount}
              fullWidth
            />
            <Button
              label={continueOfflineLabel}
              accessibilityLabel={continueOfflineLabel}
              variant="ghost"
              disabled={props.busy}
              onPress={props.onContinueOffline}
              fullWidth
            />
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
    backgroundColor: COLORS.infoSurface,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.info,
  },
});
