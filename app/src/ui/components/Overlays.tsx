import React, { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Modal,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useT } from '../i18n/LanguageContext';
import { COLORS, RADIUS, SPACING } from '../tokens';
import { Button, IconButton } from './controls';
import { Icon, IconName } from './Icon';
import { AppText, Card, Col, Row } from './primitives';

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then(v => {
        if (active) setReduced(Boolean(v));
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', v => {
      setReduced(Boolean(v));
    });
    return () => {
      active = false;
      sub?.remove?.();
    };
  }, []);
  return reduced;
}

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export interface ToastProps {
  visible: boolean;
  message: string;
  tone?: ToastTone;
  onDismiss?: () => void;
  durationMs?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const TOAST_TONES: Record<ToastTone, { bg: string; fg: string; border: string; icon: IconName }> = {
  info: { bg: COLORS.infoSurface, fg: COLORS.info, border: COLORS.info, icon: 'info' },
  success: { bg: COLORS.healthySurface, fg: COLORS.healthy, border: COLORS.healthy, icon: 'check' },
  warning: { bg: COLORS.warningSurface, fg: COLORS.warningText, border: COLORS.warningText, icon: 'warning' },
  error: { bg: COLORS.errorSurface, fg: COLORS.error, border: COLORS.error, icon: 'warning' },
};

/** Transient accessible toast notification with polite live region. */
export function Toast({
  visible,
  message,
  tone = 'info',
  onDismiss,
  durationMs,
  style,
  testID,
}: ToastProps) {
  const t = useT();

  useEffect(() => {
    if (!visible || !durationMs || !onDismiss) return;
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [visible, durationMs, onDismiss]);

  if (!visible) return null;

  const palette = TOAST_TONES[tone];

  return (
    <Row
      testID={testID ?? 'toast'}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      gap={SPACING.sm}
      style={[
        styles.toast,
        { backgroundColor: palette.bg, borderColor: palette.border },
        style,
      ]}
    >
      <Icon name={palette.icon} size={18} color={palette.fg} />
      <AppText variant="secondarySemi" color={palette.fg} style={{ flex: 1 }}>
        {message}
      </AppText>
      {onDismiss ? (
        <IconButton
          icon="close"
          size={18}
          color={palette.fg}
          accessibilityLabel={t.dismiss}
          onPress={onDismiss}
        />
      ) : null}
    </Row>
  );
}

export interface SnackbarProps {
  visible: boolean;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss?: () => void;
  durationMs?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** High-contrast bottom snackbar supporting an accessible Undo / action button. */
export function Snackbar({
  visible,
  message,
  actionLabel,
  onAction,
  onDismiss,
  durationMs,
  style,
  testID,
}: SnackbarProps) {
  const t = useT();

  useEffect(() => {
    if (!visible || !durationMs || !onDismiss) return;
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [visible, durationMs, onDismiss]);

  if (!visible) return null;

  return (
    <Row
      testID={testID ?? 'snackbar'}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      gap={SPACING.sm}
      style={[styles.snackbar, style]}
    >
      <AppText variant="secondary" color={COLORS.surface} style={{ flex: 1 }}>
        {message}
      </AppText>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          style={({ pressed }) => [
            styles.snackbarAction,
            pressed && { backgroundColor: 'rgba(255, 255, 255, 0.16)' },
          ]}
        >
          <AppText variant="secondarySemi" color="#FEF08A">
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
      {onDismiss ? (
        <IconButton
          icon="close"
          size={18}
          color={COLORS.surface}
          accessibilityLabel={t.dismiss}
          onPress={onDismiss}
        />
      ) : null}
    </Row>
  );
}

export interface DialogProps {
  visible: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  destructive?: boolean;
  loading?: boolean;
  testID?: string;
}

/**
 * Confirmation modal reserved strictly for destructive actions (e.g. discard or
 * permanent deletion). Never uses Alert.alert or window.alert.
 */
export function Dialog({
  visible,
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  destructive = true,
  loading = false,
  testID,
}: DialogProps) {
  const t = useT();
  const reduceMotion = useReducedMotion();

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      onRequestClose={() => {
        if (!loading) onCancel();
      }}
    >
      <View
        testID={testID ?? 'confirm-dialog'}
        accessibilityViewIsModal
        style={styles.backdrop}
      >
        <Card style={styles.dialogCard}>
          <Col gap={SPACING.md}>
            <Row gap={SPACING.sm}>
              {destructive ? <Icon name="warning" size={22} color={COLORS.error} /> : null}
              <AppText variant="heading" accessibilityRole="header" style={{ flex: 1 }}>
                {title}
              </AppText>
            </Row>
            <AppText variant="body" color={COLORS.textSecondary} style={{ textAlign: 'justify' }}>
              {body}
            </AppText>
            <Row gap={SPACING.sm} justify="flex-end" wrap>
              <Button
                label={cancelLabel ?? t.cancel}
                variant="secondary"
                onPress={onCancel}
                disabled={loading}
              />
              <Button
                label={confirmLabel}
                variant={destructive ? 'danger' : 'primary'}
                onPress={onConfirm}
                disabled={loading}
              />
            </Row>
          </Col>
        </Card>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  toast: {
    minHeight: 48,
    borderWidth: 1.5,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  snackbar: {
    minHeight: 48,
    backgroundColor: COLORS.soilInk,
    borderRadius: RADIUS.md,
    paddingLeft: SPACING.md,
    paddingRight: SPACING.xs,
    paddingVertical: SPACING.xs,
  },
  snackbarAction: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.sm + 4,
    borderRadius: RADIUS.sm,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 29, 20, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 400,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.cardSurface,
    padding: SPACING.lg,
  },
});
