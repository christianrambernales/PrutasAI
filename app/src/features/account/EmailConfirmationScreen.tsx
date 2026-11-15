import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText,
  Badge,
  Button,
  Card,
  Col,
  COLORS,
  ErrorSummary,
  Header,
  Icon,
  RADIUS,
  Row,
  Screen,
  SPACING,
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
      <Header
        title={title}
        onBack={props.onBackToSignIn}
        backLabel={t.goBack}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Col gap={SPACING.md}>
          <Card>
            <Col gap={SPACING.sm} align="center">
              <View style={styles.iconBadge}>
                <Icon name="mail" size={28} color={COLORS.primary} />
              </View>

              <AppText variant="body" color={COLORS.textSecondary} style={styles.centered}>
                {t.sentConfirmationLinkTo}
              </AppText>

              <Badge variant="info" icon="mail" label={props.email} />

              <AppText variant="secondary" color={COLORS.textSecondary} style={styles.centered}>
                {t.clickVerificationLinkHint}
              </AppText>
            </Col>
          </Card>

          {props.message ? (
            <Row gap={SPACING.xs} align="center" style={styles.infoBanner}>
              <Icon name="info" size={16} color={COLORS.info} />
              <AppText variant="secondary" color={COLORS.text} style={styles.flexText}>
                {props.message}
              </AppText>
            </Row>
          ) : null}
          {props.error ? <ErrorSummary errors={[props.error]} /> : null}

          <Col gap={SPACING.sm}>
            <Button
              label={resendLabel}
              accessibilityLabel={resendLabel}
              variant="primary"
              icon="refresh"
              disabled={props.busy}
              onPress={() => {
                if (!props.busy) props.onResend();
              }}
              fullWidth
            />

            {props.onBackToSignIn ? (
              <Button
                label={backSignInLabel}
                accessibilityLabel={backSignInLabel}
                variant="secondary"
                disabled={props.busy}
                onPress={props.onBackToSignIn}
                fullWidth
              />
            ) : null}

            <Button
              label={offlineLabel}
              accessibilityLabel={offlineLabel}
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
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: {
    textAlign: 'center',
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
