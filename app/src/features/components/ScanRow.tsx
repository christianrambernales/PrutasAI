import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { isSupportedCrop } from '../../core/config/cropMatrix';
import {
  AppText,
  Col,
  COLORS,
  CropCircleAvatar,
  FrostedCard,
  Icon,
  RADIUS,
  Row,
  SEVERITY_LABEL,
  SPACING,
  StatusBadge,
  type StatusBadgeVariant,
  useT,
} from '../../ui';
import type { ScanSummary } from '../viewModels';

function statusToBadgeVariant(status: ScanSummary['status']): StatusBadgeVariant {
  switch (status) {
    case 'healthy':
      return 'healthy';
    case 'early':
    case 'mild':
    case 'moderate':
      return 'warning';
    case 'severe':
      return 'severe';
    default:
      return 'offline';
  }
}

export function ScanRow({ scan, onPress }: { scan: ScanSummary; onPress?: () => void }) {
  const t = useT();
  const [imageError, setImageError] = useState(false);
  // A model-free record gets the explicit truthful status rather than the
  // generic severity-token label for an undetermined row.
  const badgeLabel =
    scan.status === 'undetermined' ? t.resultNotAnalyzed : SEVERITY_LABEL[scan.status];
  const crop = scan.fruitKey && isSupportedCrop(scan.fruitKey) ? scan.fruitKey : 'unknown';

  return (
    <FrostedCard
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={scan.title}
      style={styles.card}
    >
      <Row gap={SPACING.sm} style={styles.row}>
        {scan.imageUri && !imageError ? (
          <Image
            source={{ uri: scan.imageUri }}
            style={styles.thumb}
            testID={`scan-photo-${scan.id}`}
            onError={() => setImageError(true)}
          />
        ) : imageError ? (
          <View style={[styles.thumb, styles.errorThumb]}>
            <AppText variant="badge" color={COLORS.textSecondary} center numberOfLines={2}>
              {t.localPhotoUnavailable}
            </AppText>
          </View>
        ) : (
          <CropCircleAvatar crop={crop} size={44} backgroundColor="#eaf4ed" />
        )}
        <Col gap={SPACING.xs} style={styles.body}>
          <AppText variant="bodySemi" color="#154d2e">
            {scan.title}
          </AppText>
          <Row gap={SPACING.xs} align="center" wrap>
            <StatusBadge variant={statusToBadgeVariant(scan.status)} label={badgeLabel} />
            <AppText
              variant="secondary"
              color={COLORS.textSecondary}
              numberOfLines={1}
              style={styles.detail}
            >
              {scan.detail}
            </AppText>
          </Row>
        </Col>
        <Col gap={SPACING.xs} align="flex-end">
          <AppText variant="secondary" color={COLORS.textLight}>
            {scan.timeLabel}
          </AppText>
          <Icon name="chevronRight" size={18} color={COLORS.textLight} />
        </Col>
      </Row>
    </FrostedCard>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 12,
  },
  row: {
    minHeight: 48,
    alignItems: 'center',
  },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.sm,
    backgroundColor: '#eaf4ed',
    flexShrink: 0,
  },
  errorThumb: {
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  detail: {
    flex: 1,
  },
});
