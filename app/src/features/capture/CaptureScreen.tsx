import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, Col, COLORS, Icon, type IconName, RADIUS, Row, SPACING, useLanguage, useT } from '../../ui';
import type { BlurStatus, DistanceStatus, LightingStatus } from './scanStateMachine';

export interface CaptureScreenProps {
  onClose: () => void;
  onCapture: () => void;
  onPickImage?: () => void;
  onPickGallery?: () => void;
  onFlip?: () => void;
  onFlipCamera?: () => void;
  activeCamera?: 'back' | 'front';
  onToggleFlash?: () => void;
  flashMode?: 'off' | 'on' | 'auto';
  /**
   * The live camera preview, supplied by the container. Kept as a node so this
   * screen stays presentational and testable without a camera.
   */
  preview?: React.ReactNode;
  /** False while permission is pending or denied — the shutter is disabled. */
  canCapture?: boolean;
  /** Distance check feedback status; blocks shutter when too-close or too-far. */
  distanceStatus?: DistanceStatus;
  /** Lighting check feedback status. */
  lightingStatus?: LightingStatus;
  /** Focus/blur check feedback status. */
  blurStatus?: BlurStatus;
  /** True while a photo is being written. */
  busy?: boolean;
  /** Present if saving the photo failed. */
  error?: string | null;
  /** Triggered when the user wants to retry after an error. */
  onRetry?: () => void;
}

interface PillTone {
  bg: string;
  fg: string;
  border: string;
  icon: IconName;
  label: string;
}

/**
 * Camera viewfinder with guidance and live quality feedback pills positioned
 * strictly ABOVE the reticle frame so the fruit subject stays unobstructed (P2-5).
 */
export function CaptureScreen(props: CaptureScreenProps) {
  const t = useT();
  const language = useLanguage();
  const isFil = language === 'FIL';
  const insets = useSafeAreaInsets();

  const distanceStatus: DistanceStatus = props.distanceStatus ?? 'optimal';
  const lightingStatus: LightingStatus = props.lightingStatus ?? 'good';
  const blurStatus: BlurStatus = props.blurStatus ?? 'sharp';
  const distanceAllowsCapture = distanceStatus === 'optimal';
  const canCapture = props.canCapture !== false && distanceAllowsCapture && !props.busy && !props.error;

  const handlePickGallery = () => {
    if (props.onPickGallery) {
      props.onPickGallery();
    }
    if (props.onPickImage && props.onPickImage !== props.onPickGallery) {
      props.onPickImage();
    }
  };

  const handleFlipCamera = () => {
    if (props.onFlipCamera) {
      props.onFlipCamera();
    }
    if (props.onFlip && props.onFlip !== props.onFlipCamera) {
      props.onFlip();
    }
  };

  const frameHeading = isFil
    ? 'Itapat ang prutas sa gitna ng frame'
    : 'Center the fruit within the frame';
  const frameSubtitle = t.captureFocusHint;

  const distancePill: PillTone =
    distanceStatus === 'optimal'
      ? {
          bg: COLORS.healthySurface,
          fg: COLORS.healthy,
          border: COLORS.healthy,
          icon: 'check',
          label: t.cameraDistanceOptimal,
        }
      : {
          bg: COLORS.warningSurface,
          fg: COLORS.warningText,
          border: COLORS.warningText,
          icon: 'warning',
          label:
            distanceStatus === 'too-close'
              ? t.cameraDistanceTooClose
              : t.cameraDistanceTooFar,
        };

  return (
    <View style={styles.root}>
      {/* Live Preview (fills entire container behind chrome) */}
      <View style={styles.viewfinder}>
        {props.preview}
      </View>

      {/* Top Controls: Close left, On-Device Only badge center, Flash toggle right */}
      <Row
        justify="space-between"
        align="center"
        gap={SPACING.sm}
        style={[styles.top, { paddingTop: insets.top + SPACING.sm }]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.captureCloseCamera}
          accessibilityState={{ disabled: Boolean(props.busy) }}
          onPress={props.onClose}
          hitSlop={10}
          disabled={props.busy}
          style={[styles.topButton, props.busy && styles.controlDisabled]}
        >
          <Icon name="close" size={20} color={COLORS.surface} />
        </Pressable>

        <View style={styles.onDeviceBadge}>
          <Row gap={SPACING.xs} align="center">
            <Icon name="lock" size={13} color={COLORS.surface} />
            <AppText style={styles.onDeviceBadgeText} allowFontScaling>
              {t.captureOnDeviceBadge}
            </AppText>
          </Row>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.captureFlash ?? 'Toggle flash'}
          accessibilityState={{ disabled: Boolean(props.busy) }}
          onPress={props.onToggleFlash}
          hitSlop={10}
          disabled={props.busy}
          style={[styles.topButton, props.busy && styles.controlDisabled]}
        >
          <View style={props.flashMode === 'off' ? styles.flashOff : undefined}>
            <Icon name="flash" size={20} color={COLORS.surface} />
          </View>
        </Pressable>
      </Row>

      {/* Guidance & Distance/Lighting/Blur Feedback Pills ABOVE the viewfinder frame (P2-5) */}
      {!props.error ? (
        <View style={styles.guidanceSection} testID="camera-guidance-header" pointerEvents="none">
          <AppText variant="smSemi" color={COLORS.surface} center style={styles.frameTitle} allowFontScaling>
            {props.busy ? t.captureSavingLocally : frameHeading}
          </AppText>
          <AppText style={styles.srOnly}>{t.captureFrameHint}</AppText>
          {!props.busy ? (
            <AppText variant="xs" color="#E2E8F0" center style={styles.frameSubtitle} allowFontScaling>
              {frameSubtitle}
            </AppText>
          ) : null}

          <Row gap={SPACING.sm} wrap justify="center" style={styles.feedbackRow}>
            <View
              testID="camera-distance-pill"
              style={[
                styles.feedbackPill,
                { backgroundColor: distancePill.bg, borderColor: distancePill.border },
              ]}
            >
              <Icon name={distancePill.icon} size={14} color={distancePill.fg} />
              <AppText variant="badge" color={distancePill.fg} allowFontScaling>
                {distancePill.label}
              </AppText>
            </View>

            {lightingStatus !== 'good' ? (
              <View
                testID="camera-lighting-pill"
                style={[
                  styles.feedbackPill,
                  { backgroundColor: COLORS.warningSurface, borderColor: COLORS.warningText },
                ]}
              >
                <Icon name="sun" size={14} color={COLORS.warningText} />
                <AppText variant="badge" color={COLORS.warningText} allowFontScaling>
                  {t.cameraLightingHint}
                </AppText>
              </View>
            ) : null}

            {blurStatus === 'blurry' ? (
              <View
                testID="camera-blur-pill"
                style={[
                  styles.feedbackPill,
                  { backgroundColor: COLORS.errorSurface, borderColor: COLORS.error },
                ]}
              >
                <Icon name="warning" size={14} color={COLORS.error} />
                <AppText variant="badge" color={COLORS.error} allowFontScaling>
                  {t.cameraBlurWarning}
                </AppText>
              </View>
            ) : null}
          </Row>
        </View>
      ) : null}

      {/* Unobstructed Viewfinder Reticle Area (P2-5) / Error Overlay */}
      <View style={styles.reticleArea} pointerEvents={props.error ? 'auto' : 'none'}>
        {props.error ? (
          <View style={styles.errorOverlay}>
            <Col gap={SPACING.md} align="center">
              <Icon name="warning" size={32} color={COLORS.surface} />
              <AppText accessibilityRole="alert" variant="mdSemi" color={COLORS.surface} center allowFontScaling>
                {props.error}
              </AppText>
              <Row gap={SPACING.sm} wrap justify="center">
                <Button label={t.captureRetry} variant="accent" onPress={props.onRetry} />
                <Button label={t.captureChooseAnotherPhoto} variant="secondary" onPress={handlePickGallery} />
              </Row>
            </Col>
          </View>
        ) : (
          <View style={styles.targetFrame} testID="camera-target-frame" pointerEvents="none" />
        )}
      </View>

      {/* Bottom Shutter & Picker Bar */}
      <Row
        justify="space-around"
        align="center"
        gap={SPACING.sm}
        style={[styles.controls, { paddingBottom: insets.bottom + SPACING.sm }]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.captureChoosePhoto}
          accessibilityState={{ disabled: Boolean(props.busy) }}
          onPress={handlePickGallery}
          disabled={props.busy}
          style={[styles.sideButton, props.busy && styles.controlDisabled]}
        >
          <Icon name="image" size={22} color={COLORS.surface} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.captureTakePhoto}
          accessibilityState={{ disabled: !canCapture }}
          disabled={!canCapture}
          onPress={props.onCapture}
          style={[styles.shutterOuter, !canCapture && styles.controlDisabled]}
        >
          <LinearGradient
            colors={['#c2410c', '#ea580c']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.shutterInner}
          />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.captureFlipCamera}
          accessibilityState={{ disabled: Boolean(props.busy) }}
          onPress={handleFlipCamera}
          disabled={props.busy}
          style={[styles.sideButton, props.busy && styles.controlDisabled]}
        >
          <Icon name="flip" size={22} color={COLORS.surface} />
        </Pressable>
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0c140e',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'space-between',
  },
  top: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xs,
    zIndex: 10,
  },
  topButton: {
    width: 48,
    height: 48,
    minWidth: 48,
    minHeight: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashOff: {
    opacity: 0.45,
  },
  onDeviceBadge: {
    backgroundColor: 'rgba(0,0,0,0.72)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  onDeviceBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  viewfinder: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0c140e',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  guidanceSection: {
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(12, 20, 14, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    zIndex: 10,
    gap: SPACING.xs,
  },
  feedbackRow: {
    marginTop: SPACING.xs,
  },
  feedbackPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  reticleArea: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  targetFrame: {
    width: '100%',
    height: '100%',
    borderWidth: 2.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(74, 222, 128, 0.85)',
    borderRadius: 24,
    backgroundColor: 'rgba(34, 197, 94, 0.05)',
  },
  frameTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  frameSubtitle: {
    color: '#e2e8f0',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 17,
  },
  controls: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    zIndex: 10,
    marginBottom: 8,
  },
  sideButton: {
    width: 48,
    height: 48,
    minWidth: 48,
    minHeight: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterOuter: {
    width: 76,
    height: 76,
    minWidth: 48,
    minHeight: 48,
    borderRadius: 38,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    shadowColor: '#c2410c',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.7,
    shadowRadius: 16,
    elevation: 8,
  },
  controlDisabled: {
    opacity: 0.4,
  },
  errorOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
    zIndex: 20,
    borderRadius: RADIUS.lg,
  },
  srOnly: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
  },
});
