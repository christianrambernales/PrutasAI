import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useT } from '../i18n/LanguageContext';
import { isMotionInstant, NATIVE_DRIVER, useReducedMotion } from '../motion';
import { COLORS, RADIUS, SPACING } from '../tokens';
import { Button, IconButton } from './controls';
import { Icon, IconName } from './Icon';
import { AppText, Card, Col, Row } from './primitives';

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
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const opacity = useRef(new Animated.Value(instant ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(instant ? 0 : 12)).current;

  useEffect(() => {
    if (!visible || !durationMs || !onDismiss) return;
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [visible, durationMs, onDismiss]);

  useEffect(() => {
    if (!visible) return;
    if (instant) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }
    opacity.setValue(0);
    translateY.setValue(12);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        speed: 24,
        bounciness: 4,
        useNativeDriver: NATIVE_DRIVER,
      }),
    ]).start();
  }, [instant, message, opacity, translateY, visible]);

  if (!visible) return null;

  const palette = TOAST_TONES[tone];

  return (
    <Animated.View style={!instant ? { opacity, transform: [{ translateY }] } : undefined}>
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
    </Animated.View>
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
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const opacity = useRef(new Animated.Value(instant ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(instant ? 0 : 14)).current;

  useEffect(() => {
    if (!visible || !durationMs || !onDismiss) return;
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [visible, durationMs, onDismiss]);

  useEffect(() => {
    if (!visible) return;
    if (instant) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }
    opacity.setValue(0);
    translateY.setValue(14);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        speed: 24,
        bounciness: 4,
        useNativeDriver: NATIVE_DRIVER,
      }),
    ]).start();
  }, [instant, message, opacity, translateY, visible]);

  if (!visible) return null;

  return (
    <Animated.View style={!instant ? { opacity, transform: [{ translateY }] } : undefined}>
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
    </Animated.View>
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
