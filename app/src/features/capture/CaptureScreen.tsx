import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  BtnForestFull,
  BtnOutline,
  Col,
  COLORS,
  FONTS,
  FrostedCard,
  Icon,
  RADIUS,
  Row,
  SPACING,
  useT,
} from '../../ui';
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

/**
 * Dark `#0c140e` camera viewfinder restored from `f29cb2a` with approved
 * line-art controls (flash on/off, gallery, rotate/flip), plain-text `Close`
 * and `On-Device Only` chrome, guidance strictly above the reticle, and
 * zero emojis.
 */
export function CaptureScreen(props: CaptureScreenProps) {
  const t = useT();
  const insets = useSafeAreaInsets();

  const distanceStatus: DistanceStatus = props.distanceStatus ?? 'optimal';
  const lightingStatus: LightingStatus = props.lightingStatus ?? 'good';
  const blurStatus: BlurStatus = props.blurStatus ?? 'sharp';
  const distanceAllowsCapture = distanceStatus === 'optimal';
  const canCapture =
    props.canCapture !== false && distanceAllowsCapture && !props.busy && !props.error;
  const flashOff = props.flashMode === 'off';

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

  const distanceLabel =
    distanceStatus === 'optimal'
      ? t.cameraDistanceOptimal
      : distanceStatus === 'too-close'
        ? t.cameraDistanceTooClose
        : t.cameraDistanceTooFar;

  return (
    <View style={styles.root}>
      {/* Live Preview (fills entire container behind overlays) */}
      <View style={styles.viewfinder}>{props.preview}</View>

      {/* Top Controls: Plain Close text button, plain On-Device Only pill, circular flash vector */}
      <Row
        justify="space-between"
        align="center"
        gap={SPACING.sm}
        style={[styles.top, { paddingTop: insets.top + SPACING.sm }]}
      >
        <Pressable
          testID="camera-close-button"
          accessibilityRole="button"
          accessibilityLabel={t.captureCloseCamera}
          accessibilityState={{ disabled: Boolean(props.busy) }}
          onPress={props.onClose}
          hitSlop={10}
          disabled={props.busy}
          style={[styles.closePillButton, props.busy && styles.controlDisabled]}
        >
          <AppText style={styles.closePillText} allowFontScaling>
            {t.a11yClose}
          </AppText>
        </Pressable>

        <View testID="camera-on-device-pill" style={styles.onDeviceBadge}>
          <AppText style={styles.onDeviceBadgeText} allowFontScaling>
            {t.captureOnDeviceBadge}
          </AppText>
        </View>

        <Pressable
          testID="camera-flash-button"
          accessibilityRole="button"
          accessibilityLabel={t.captureFlash ?? 'Toggle flash'}
          accessibilityState={{ disabled: Boolean(props.busy) }}
          onPress={props.onToggleFlash}
          hitSlop={10}
          disabled={props.busy}
          style={[
            styles.topIconButton,
            props.flashMode === 'on' && styles.flashActiveButton,
            props.busy && styles.controlDisabled,
          ]}
        >
          <View style={flashOff ? styles.flashOff : undefined}>
            <Icon
              name={flashOff ? 'flashOff' : 'flash'}
              size={20}
              color={props.flashMode === 'on' ? '#facc15' : COLORS.surface}
            />
          </View>
        </Pressable>
      </Row>

      {/* Guidance & Distance/Lighting/Blur Feedback Pills strictly ABOVE the reticle */}
      {!props.error ? (
        <View
          style={styles.guidanceSection}
          testID="camera-guidance-header"
          pointerEvents="none"
        >
          <AppText
            variant="secondarySemi"
            color={COLORS.surface}
            style={styles.frameTitle}
            allowFontScaling
          >
            {props.busy ? t.captureSavingLocally : t.captureFrameHeading}
          </AppText>
          <AppText style={styles.srOnly}>{t.captureFrameHint}</AppText>
          {!props.busy ? (
            <AppText
              variant="secondary"
              color="#E2E8F0"
              style={styles.frameSubtitle}
              allowFontScaling
            >
              {t.captureFocusHint}
            </AppText>
          ) : null}

          <Row gap={SPACING.xs} wrap justify="flex-start" style={styles.feedbackRow}>
            <View
              testID="camera-distance-pill"
              style={[
                styles.feedbackPill,
                distanceStatus === 'optimal'
                  ? styles.feedbackPillOk
                  : styles.feedbackPillWarn,
              ]}
            >
              <AppText
                variant="badge"
                color={distanceStatus === 'optimal' ? '#dcfce7' : '#ffedd5'}
                style={styles.pillText}
                allowFontScaling
              >
                {distanceLabel}
              </AppText>
            </View>

            {lightingStatus !== 'good' ? (
              <View
                testID="camera-lighting-pill"
                style={[styles.feedbackPill, styles.feedbackPillWarn]}
              >
                <AppText
                  variant="badge"
                  color="#ffedd5"
                  style={styles.pillText}
                  allowFontScaling
                >
                  {t.cameraLightingHint}
                </AppText>
              </View>
            ) : null}

            {blurStatus === 'blurry' ? (
              <View
                testID="camera-blur-pill"
                style={[styles.feedbackPill, styles.feedbackPillError]}
              >
                <AppText
                  variant="badge"
                  color="#fee2e2"
                  style={styles.pillText}
                  allowFontScaling
                >
                  {t.cameraBlurWarning}
                </AppText>
              </View>
            ) : null}
          </Row>
        </View>
      ) : null}

      {/* Unobstructed Viewfinder Reticle Area / Error Overlay */}
      <View style={styles.reticleArea} pointerEvents={props.error ? 'auto' : 'none'}>
        {props.error ? (
          <View style={styles.errorOverlay}>
            <FrostedCard accentBorder="severe" style={styles.errorCard}>
              <Col gap={SPACING.md}>
                <AppText
                  accessibilityRole="alert"
                  variant="mdSemi"
                  color={COLORS.text}
                  style={styles.justifiedText}
                  allowFontScaling
                >
                  {props.error}
                </AppText>
                <Col gap={SPACING.sm}>
                  <BtnForestFull
                    label={t.captureRetry}
                    onPress={props.onRetry}
                  />
                  <BtnOutline
                    label={t.captureChooseAnotherPhoto}
                    onPress={handlePickGallery}
                  />
                </Col>
              </Col>
            </FrostedCard>
          </View>
        ) : (
          <View
            style={[
              styles.targetFrame,
              !distanceAllowsCapture && styles.targetFrameWarn,
            ]}
            testID="camera-target-frame"
            pointerEvents="none"
          />
        )}
      </View>

      {/* Bottom Shutter & Picker Bar: gallery vector, 76px orange shutter, rotate/flip vector */}
      <Row
        justify="space-around"
        align="center"
        gap={SPACING.sm}
        style={[styles.controls, { paddingBottom: insets.bottom + SPACING.sm }]}
      >
        <Pressable
          testID="camera-gallery-button"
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
          testID="camera-shutter-button"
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
          testID="camera-flip-button"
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
  closePillButton: {
    minWidth: 48,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(0,0,0,0.58)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closePillText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
    fontFamily: FONTS.bold,
  },
  topIconButton: {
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
  flashActiveButton: {
    borderColor: '#facc15',
  },
  flashOff: {
    opacity: 0.65,
  },
  onDeviceBadge: {
    backgroundColor: 'rgba(0,0,0,0.68)',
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
    fontFamily: FONTS.bold,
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
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(15, 29, 20, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(74, 222, 128, 0.35)',
    zIndex: 10,
    gap: 6,
  },
  feedbackRow: {
    marginTop: 2,
  },
  feedbackPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  feedbackPillOk: {
    backgroundColor: '#166534',
  },
  feedbackPillWarn: {
    backgroundColor: '#9a3412',
  },
  feedbackPillError: {
    backgroundColor: '#991b1b',
  },
  pillText: {
    fontWeight: '700',
    fontFamily: FONTS.bold,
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
    backgroundColor: 'rgba(21, 77, 46, 0.14)',
  },
  targetFrameWarn: {
    borderColor: '#f97316',
    backgroundColor: 'rgba(194, 65, 12, 0.1)',
  },
  frameTitle: {
    color: '#ffffff',
    fontWeight: '700',
    fontFamily: FONTS.bold,
  },
  frameSubtitle: {
    color: '#e2e8f0',
    fontWeight: '500',
    fontFamily: FONTS.medium,
    textAlign: 'justify',
    lineHeight: 18,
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
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterOuter: {
    width: 76,
    height: 76,
    minWidth: 48,
    minHeight: 48,
    borderRadius: 38,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 3.5,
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
    backgroundColor: 'rgba(0,0,0,0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
    zIndex: 20,
    borderRadius: RADIUS.lg,
  },
  errorCard: {
    width: '100%',
  },
  justifiedText: {
    textAlign: 'justify',
  },
  srOnly: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
  },
});
