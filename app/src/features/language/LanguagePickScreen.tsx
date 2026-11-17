import React, { useState } from 'react';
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

export interface LanguagePickScreenProps {
  onPick: (language: 'EN' | 'FIL') => void | Promise<void>;
}

export function LanguagePickScreen({ onPick }: LanguagePickScreenProps) {
  const [selected, setSelected] = useState<'EN' | 'FIL' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const t = useT();

  const handleContinue = async () => {
    if (!selected || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onPick(selected);
    } catch (e) {
      setError(e instanceof Error ? e : new Error('Unknown error'));
      setBusy(false);
    }
  };

  return (
    <Section gap={SPACING.md}>
      <GreenTopCell
        title={t.onboardingChooseLanguage}
        subtitle={t.onboardingStepLanguage}
      />

      <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
        {t.onboardingLanguageHint}
      </AppText>

      <FrostedCard
        accentBorder={selected === 'EN' ? 'forest' : 'none'}
        surfaceColor={selected === 'EN' ? '#eaf4ed' : '#ffffff'}
        accessibilityRole="button"
        accessibilityLabel={t.languageEnglish}
        accessibilityState={{ selected: selected === 'EN', disabled: busy }}
        disabled={busy}
        onPress={() => setSelected('EN')}
        style={styles.option}
      >
        <Row gap={SPACING.sm + 2} align="center" style={styles.flexRow}>
          <View style={[styles.iconBox, selected === 'EN' && styles.iconBoxSelected]}>
            <Icon
              name="globe"
              size={20}
              color={selected === 'EN' ? '#154d2e' : COLORS.textSecondary}
            />
          </View>
          <Col gap={2} style={styles.flexRow}>
            <AppText
              variant="bodySemi"
              color={selected === 'EN' ? '#154d2e' : COLORS.text}
            >
              {t.languageEnglish}
            </AppText>
            <AppText variant="secondary" color={COLORS.textSecondary}>
              English
            </AppText>
          </Col>
          {selected === 'EN' ? <Icon name="check" size={20} color="#154d2e" /> : null}
        </Row>
      </FrostedCard>

      <FrostedCard
        accentBorder={selected === 'FIL' ? 'forest' : 'none'}
        surfaceColor={selected === 'FIL' ? '#eaf4ed' : '#ffffff'}
        accessibilityRole="button"
        accessibilityLabel={t.languageFilipino}
        accessibilityState={{ selected: selected === 'FIL', disabled: busy }}
        disabled={busy}
        onPress={() => setSelected('FIL')}
        style={styles.option}
      >
        <Row gap={SPACING.sm + 2} align="center" style={styles.flexRow}>
          <View style={[styles.iconBox, selected === 'FIL' && styles.iconBoxSelected]}>
            <Icon
              name="globe"
              size={20}
              color={selected === 'FIL' ? '#154d2e' : COLORS.textSecondary}
            />
          </View>
          <Col gap={2} style={styles.flexRow}>
            <AppText
              variant="bodySemi"
              color={selected === 'FIL' ? '#154d2e' : COLORS.text}
            >
              {t.languageFilipino}
            </AppText>
            <AppText variant="secondary" color={COLORS.textSecondary}>
              Filipino (Tagalog)
            </AppText>
          </Col>
          {selected === 'FIL' ? <Icon name="check" size={20} color="#154d2e" /> : null}
        </Row>
      </FrostedCard>

      {error ? (
        <Col gap={SPACING.sm}>
          <ErrorSummary errors={[t.onboardingSaveFailed]} />
          <BtnOutline label={t.retry} onPress={handleContinue} />
        </Col>
      ) : null}

      {selected ? (
        <BtnForestFull
          label={t.onboardingContinueToMode}
          onPress={handleContinue}
          disabled={busy}
        />
      ) : null}
      {busy ? (
        <AppText variant="secondary" color={COLORS.textSecondary} center accessibilityLiveRegion="polite">
          {t.onboardingSaving}
        </AppText>
      ) : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  flexRow: {
    flex: 1,
  },
  justified: {
    textAlign: 'justify',
  },
  option: {
    minHeight: 56,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#f1f5f3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxSelected: {
    backgroundColor: '#ffffff',
  },
});
