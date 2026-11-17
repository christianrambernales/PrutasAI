import React from 'react';
import { StyleSheet, View } from 'react-native';
import {
  AppText,
  BtnForestFull,
  BtnOutline,
  Col,
  COLORS,
  ErrorSummary,
  FrostedCard,
  GreenTopCell,
  Icon,
  Row,
  Section,
  SPACING,
  useT,
} from '../../ui';

export interface ConsentScreenProps {
  onAcknowledge: () => void | Promise<void>;
}

function Item({
  icon,
  color,
  title,
  body,
}: {
  icon: 'send' | 'shield';
  color: string;
  title: string;
  body: string;
}) {
  return (
    <Row gap={SPACING.md - 4} style={styles.item}>
      <Icon name={icon} size={22} color={color} />
      <Col gap={4} style={styles.flexCol}>
        <AppText variant="bodySemi" color={color}>
          {title}
        </AppText>
        <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
          {body}
        </AppText>
      </Col>
    </Row>
  );
}

/**
 * Shown on the account path only, immediately before sign-in.
 *
 * It is disclosure, not a choice: by this point the user has already chosen to
 * sync, and this says what syncing sends. An offline install never reaches it,
 * because an offline install sends nothing.
 */
export function ConsentScreen({ onAcknowledge }: ConsentScreenProps) {
  const t = useT();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);

  const handleAcknowledge = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await onAcknowledge();
    } catch (e) {
      setError(e instanceof Error ? e : new Error('Unknown error'));
      setBusy(false);
    }
  };

  return (
    <Section gap={SPACING.md}>
      <GreenTopCell
        title={t.consentTitle}
        subtitle={t.onboardingStepConsent}
      />

      <FrostedCard style={styles.card}>
        <Item icon="send" color={COLORS.text} title={t.consentSent} body={t.consentSentList} />
        <View style={styles.divider} />
        <Item
          icon="shield"
          color={COLORS.healthy}
          title={t.consentNeverSent}
          body={t.consentNeverSentList}
        />
      </FrostedCard>

      {error ? (
        <Col gap={SPACING.sm}>
          <ErrorSummary errors={[t.onboardingSaveFailed]} />
          <BtnOutline label={t.retry} onPress={handleAcknowledge} />
        </Col>
      ) : null}

      <BtnForestFull
        label={t.onboardingFinishSetup}
        onPress={handleAcknowledge}
        disabled={busy}
      />
      {busy ? (
        <AppText variant="secondary" color={COLORS.textSecondary} center accessibilityLiveRegion="polite">
          {t.onboardingSaving}
        </AppText>
      ) : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 0,
    overflow: 'hidden',
  },
  flexCol: {
    flex: 1,
  },
  justified: {
    textAlign: 'justify',
  },
  item: {
    padding: SPACING.md,
  },
  divider: {
    height: 1,
    backgroundColor: '#e2ece6',
  },
});
