import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useT } from '../i18n/LanguageContext';
import { COLORS, FONTS, RADIUS, SEVERITY_TOKENS, SPACING } from '../tokens';
import { Icon, IconName } from './Icon';
import { AppText, Col, Row } from './primitives';

/** A single-value progress bar, used for model confidence. */
export function Meter({
  value,
  color,
  height = 6,
  accessibilityLabel,
}: {
  value: number;
  color: string;
  height?: number;
  accessibilityLabel?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
      style={[styles.meter, { height, borderRadius: height / 2 }]}
    >
      <View style={{ width: `${pct}%`, height: '100%', backgroundColor: color, borderRadius: height / 2 }} />
    </View>
  );
}

/**
 * The Mild / Moderate / Severe bands with a marker at the measured value.
 * Band widths mirror the thresholds in core/severity.
 */
export function SeverityScale({ percent }: { percent: number }) {
  const t = useT();
  const at = Math.max(0, Math.min(100, percent));
  return (
    <Col gap={SPACING.xs + 2}>
      <View style={styles.track}>
        <View style={[styles.band, { left: '0%', width: '15%', backgroundColor: SEVERITY_TOKENS.mild.fg }]} />
        <View style={[styles.band, { left: '15%', width: '25%', backgroundColor: SEVERITY_TOKENS.moderate.fg }]} />
        <View style={[styles.band, { left: '40%', width: '60%', backgroundColor: SEVERITY_TOKENS.severe.fg }]} />
        <View style={[styles.marker, { left: `${at}%` }]} />
      </View>
      <Row justify="space-between" gap={SPACING.sm} wrap>
        <AppText variant="badge" color={COLORS.textSecondary}>{t.severityMildRange}</AppText>
        <AppText variant="badge" color={COLORS.textSecondary}>{t.severityModerateRange}</AppText>
        <AppText variant="badge" color={COLORS.textSecondary}>{t.severitySevereRange}</AppText>
      </Row>
    </Col>
  );
}

/** Twelve-month rainfall normals. Values are millimetres. */
export function MonthlyBars({ values, highlightFrom }: { values: number[]; highlightFrom?: number }) {
  const max = Math.max(...values, 1);
  const months = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  return (
    <Col gap={5}>
      <Row style={styles.chart} align="flex-end" gap={4}>
        {values.map((v, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              height: `${Math.max(4, (v / max) * 100)}%`,
              borderTopLeftRadius: 2,
              borderTopRightRadius: 2,
              backgroundColor:
                highlightFrom !== undefined && v >= highlightFrom ? COLORS.primaryLight : COLORS.stable,
            }}
          />
        ))}
      </Row>
      <Row gap={4}>
        {months.map((m, i) => (
          <AppText key={i} variant="badge" color={COLORS.textSecondary} center style={{ flex: 1, fontSize: FONTS.sizes.badge }}>
            {m}
          </AppText>
        ))}
      </Row>
    </Col>
  );
}

export type EvidenceStatus = 'optimal' | 'tolerated' | 'outside' | 'unknown';

const EVIDENCE_TONE: Record<EvidenceStatus, { bg: string; fg: string; border: string; icon: IconName }> = {
  optimal: { bg: COLORS.healthySurface, fg: COLORS.healthy, border: COLORS.healthy, icon: 'check' },
  tolerated: { bg: COLORS.warningSurface, fg: COLORS.warningText, border: COLORS.warningText, icon: 'info' },
  outside: { bg: COLORS.errorSurface, fg: COLORS.error, border: COLORS.error, icon: 'warning' },
  unknown: { bg: COLORS.surfaceAlt, fg: COLORS.textSecondary, border: COLORS.borderStrong, icon: 'search' },
};

export function EvidencePill({ status }: { status: EvidenceStatus }) {
  const tone = EVIDENCE_TONE[status];
  return (
    <Row gap={SPACING.xs} style={[styles.pill, { backgroundColor: tone.bg, borderColor: tone.border }]}>
      <Icon name={tone.icon} size={12} color={tone.fg} />
      <AppText variant="badge" color={tone.fg}>
        {status}
      </AppText>
    </Row>
  );
}

const styles = StyleSheet.create({
  meter: { backgroundColor: COLORS.surfaceAlt, overflow: 'hidden' },
  track: {
    height: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceAlt,
    overflow: 'visible',
  },
  band: { position: 'absolute', top: 0, bottom: 0, borderRadius: RADIUS.full },
  marker: {
    position: 'absolute',
    top: -3,
    width: 3,
    height: 14,
    borderRadius: 2,
    backgroundColor: COLORS.text,
  },
  chart: { height: 74 },
  pill: {
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
});
