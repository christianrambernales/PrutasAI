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
  const isFil = t.logInTitle === 'Mag-log in';

  const handleSubmit = () => {
    if (props.busy) return;
    props.onSubmit(email.trim());
  };

  const submitLabel = props.busy
    ? isFil
      ? 'Ipinapadala ang recovery link…'
      : 'Sending reset link…'
    : isFil
      ? 'Ipadala ang Recovery Link'
      : 'Send Reset Link';

  return (
    <Screen testID="forgot-password-screen">
      <Header
        title={t.titleResetPassword}
        onBack={props.onBack}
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
                label={isFil ? 'Rehistradong Email' : 'Registered Email'}
                value={email}
                onChangeText={setEmail}
                placeholder="magsasaka@halimbawa.ph"
                autoCapitalize="none"
                keyboardType="email-address"
                accessibilityLabel={t.emailLabel}
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
                editable={!props.busy}
                helperText={
                  isFil
                    ? 'Kung may umiiral na account sa email na ito, makakatanggap ka ng recovery link.'
                    : 'If an account exists for this address, you will receive recovery instructions.'
                }
              />

              {props.message ? (
                <Row gap={SPACING.xs} align="center" style={styles.infoBanner}>
                  <Icon name="info" size={16} color={COLORS.info} />
                  <AppText variant="secondary" color={COLORS.text} style={styles.flexText}>
                    {props.message}
                  </AppText>
                </Row>
              ) : null}
              {props.error ? <ErrorSummary errors={[props.error]} /> : null}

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
