import React from 'react';
import { ActivityIndicator, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useT } from '../i18n/LanguageContext';
import { COLORS, RADIUS, SPACING } from '../tokens';
import { Button } from './controls';
import { Icon, IconName } from './Icon';
import { AppText, Card, Col, Row } from './primitives';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: IconName;
  illustration?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Accessible flat bordered card for empty list/history/search states. */
export function EmptyState({
  title,
  description,
  icon = 'search',
  illustration,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  style,
  testID,
}: EmptyStateProps) {
  return (
    <Card testID={testID ?? 'empty-state'} style={[styles.card, style]}>
      <Col gap={SPACING.md} align="center">
        {illustration ?? (
          <View style={styles.iconBadge}>
            <Icon name={icon} size={24} color={COLORS.primary} />
          </View>
        )}
        <Col gap={SPACING.xs} align="center">
          <AppText variant="heading" center accessibilityRole="header">
            {title}
          </AppText>
          {description ? (
            <AppText variant="body" color={COLORS.textSecondary} style={styles.justified}>
              {description}
            </AppText>
          ) : null}
        </Col>
        {(actionLabel && onAction) || (secondaryActionLabel && onSecondaryAction) ? (
          <Row gap={SPACING.sm} wrap justify="center">
            {actionLabel && onAction ? (
              <Button label={actionLabel} variant="primary" onPress={onAction} />
            ) : null}
            {secondaryActionLabel && onSecondaryAction ? (
              <Button label={secondaryActionLabel} variant="secondary" onPress={onSecondaryAction} />
            ) : null}
          </Row>
        ) : null}
      </Col>
    </Card>
  );
}

export interface ErrorStateProps {
  title: string;
  description?: string;
  retryLabel?: string;
  onRetry?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** High-contrast accessible error card announcing failures without provider secrets. */
export function ErrorState({
  title,
  description,
  retryLabel,
  onRetry,
  secondaryActionLabel,
  onSecondaryAction,
  style,
  testID,
}: ErrorStateProps) {
  const t = useT();
  return (
    <Card
      testID={testID ?? 'error-state'}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.errorCard, style]}
    >
      <Col gap={SPACING.md}>
        <Row gap={SPACING.sm} align="flex-start">
          <View style={styles.errorIconWrap}>
            <Icon name="warning" size={20} color={COLORS.error} />
          </View>
          <Col gap={SPACING.xs} style={{ flex: 1 }}>
            <AppText variant="heading" color={COLORS.error} accessibilityRole="header">
              {title}
            </AppText>
            {description ? (
              <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
                {description}
              </AppText>
            ) : null}
          </Col>
        </Row>
        {(onRetry || (secondaryActionLabel && onSecondaryAction)) ? (
          <Row gap={SPACING.sm} wrap>
            {onRetry ? (
              <Button label={retryLabel ?? t.tryAgain} variant="primary" icon="refresh" onPress={onRetry} />
            ) : null}
            {secondaryActionLabel && onSecondaryAction ? (
              <Button label={secondaryActionLabel} variant="secondary" onPress={onSecondaryAction} />
            ) : null}
          </Row>
        ) : null}
      </Col>
    </Card>
  );
}

export interface LoadingStateProps {
  label: string;
  detail?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Accessible loading card with progressbar semantics and polite live region. */
export function LoadingState({ label, detail, style, testID }: LoadingStateProps) {
  return (
    <Card
      testID={testID ?? 'loading-state'}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      accessibilityLiveRegion="polite"
      style={[styles.card, style]}
    >
      <Row gap={SPACING.md}>
        <ActivityIndicator size="small" color={COLORS.primary} />
        <Col gap={SPACING.xs} style={{ flex: 1 }}>
          <AppText variant="bodySemi">{label}</AppText>
          {detail ? (
            <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
              {detail}
            </AppText>
          ) : null}
        </Col>
      </Row>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderColor: COLORS.leafBorder,
    backgroundColor: COLORS.cardSurface,
  },
  justified: {
    textAlign: 'justify',
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorCard: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.cardSurface,
  },
  errorIconWrap: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.errorSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
