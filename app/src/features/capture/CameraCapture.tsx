import React, { useCallback, useRef, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CameraType, CameraView, FlashMode, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  SUPPORTED_CROPS,
  type SupportedCrop,
} from '../../core/config/cropMatrix';
import {
  AppText,
  BtnForestFull,
  BtnOrangeFull,
  BtnOutline,
  BtnSubtle,
  Col,
  COLORS,
  CropCircleAvatar,
  FONTS,
  FrostedCard,
  GreenTopCell,
  RADIUS,
  Row,
  SPACING,
  StatusBadge,
  useT,
} from '../../ui';
import { CaptureScreen } from './CaptureScreen';
import type {
  BlurStatus,
  DistanceStatus,
  LightingStatus,
  ScanMachineState,
} from './scanStateMachine';
import { UnsupportedFruitScreen } from './UnsupportedFruitScreen';

export interface CameraCaptureProps {
  onClose: () => void;
  /** Receives the local file URI of the photo the user took or chose. */
  onCaptured: (uri: string) => void | Promise<void>;
  /** Optional scan state machine snapshot for staged review / unsupported-fruit flows. */
  scanState?: ScanMachineState;
  onSaveScan?: () => void | Promise<void>;
  onDiscardScan?: () => void | Promise<void>;
  onSelectManualFruit?: (fruit: SupportedCrop) => void;
  onRetake?: () => void;
  /** Distance, lighting, and blur feedback overrides (default to optimal/good/sharp). */
  distanceStatus?: DistanceStatus;
  lightingStatus?: LightingStatus;
  blurStatus?: BlurStatus;
  /** Set false when live camera hardware is unavailable on the device/browser. */
  cameraAvailable?: boolean;
}

type PhotoAttempt = { uri: string } | { error: string } | null;

/**
 * Owns the camera hardware, permissions, unavailable-camera fallback, photo capture,
 * gallery selection, and staged review / explicit save-or-discard actions.
 */
export function CameraCapture({
  onClose,
  onCaptured,
  scanState,
  onSaveScan,
  onDiscardScan,
  onSelectManualFruit,
  onRetake,
  distanceStatus,
  lightingStatus,
  blurStatus,
  cameraAvailable = true,
}: CameraCaptureProps) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [flash, setFlash] = useState<FlashMode>('auto');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [mountFailed, setMountFailed] = useState(false);
  const camera = useRef<CameraView | null>(null);
  const inFlight = useRef(false);
  const retryPhotoUri = useRef<string | null>(null);

  const granted = permission?.granted === true;
  const effectiveCameraAvailable = cameraAvailable && !mountFailed;
  const resolvedDistance = scanState?.distance ?? distanceStatus ?? 'optimal';
  const resolvedLighting = scanState?.lighting ?? lightingStatus ?? 'good';
  const resolvedBlur = scanState?.blur ?? blurStatus ?? 'sharp';

  const runPhotoAttempt = useCallback(async (operation: () => Promise<PhotoAttempt>) => {
    if (inFlight.current) return;
    inFlight.current = true;
    retryPhotoUri.current = null;
    setBusy(true);
    setError(null);
    setReviewError(null);
    try {
      const attempt = await operation();
      if (attempt === null) return;
      if ('error' in attempt) {
        setError(attempt.error);
        return;
      }
      retryPhotoUri.current = attempt.uri;
      await onCaptured(attempt.uri);
      retryPhotoUri.current = null;
    } catch {
      // The repository already cleaned up a partially owned copy. Never show
      // a raw filesystem or database error, and leave the last selected URI
      // available for an explicit retry.
      setError(t.captureSavingFailed);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }, [onCaptured, t.captureSavingFailed]);

  const capture = useCallback(async () => {
    if (!camera.current || inFlight.current || resolvedDistance !== 'optimal') return;
    await runPhotoAttempt(async () => {
      try {
        const photo = await camera.current?.takePictureAsync({ quality: 0.8 });
        return photo?.uri ? { uri: photo.uri } : { error: t.captureNoImage };
      } catch {
        return { error: t.capturePhotoCaptureFailed };
      }
    });
  }, [resolvedDistance, runPhotoAttempt, t.captureNoImage, t.capturePhotoCaptureFailed]);

  const pickImage = useCallback(async () => {
    await runPhotoAttempt(async () => {
      try {
        const allowed = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!allowed.granted) return { error: t.capturePhotoAccessDenied };
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.8,
        });
        return result.canceled || !result.assets?.[0]?.uri
          ? null
          : { uri: result.assets[0].uri };
      } catch {
        return { error: t.captureLibraryUnavailable };
      }
    });
  }, [runPhotoAttempt, t.captureLibraryUnavailable, t.capturePhotoAccessDenied]);

  const retry = useCallback(() => {
    const uri = retryPhotoUri.current;
    if (uri) {
      void runPhotoAttempt(async () => ({ uri }));
    } else {
      setError(null);
    }
  }, [runPhotoAttempt]);

  const flip = useCallback(() => {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  }, []);

  const toggleFlash = useCallback(() => {
    setFlash(current => {
      if (current === 'auto') return 'on';
      if (current === 'on') return 'off';
      return 'auto';
    });
  }, []);

  const handleSave = useCallback(async () => {
    if (!onSaveScan || busy) return;
    setBusy(true);
    setReviewError(null);
    try {
      await onSaveScan();
    } catch {
      setReviewError(t.captureSavingFailed);
    } finally {
      setBusy(false);
    }
  }, [busy, onSaveScan, t.captureSavingFailed]);

  const handleDiscard = useCallback(async () => {
    if (!onDiscardScan || busy) return;
    setBusy(true);
    setReviewError(null);
    try {
      await onDiscardScan();
    } catch {
      setReviewError(t.localErrorGeneric);
    } finally {
      setBusy(false);
    }
  }, [busy, onDiscardScan, t.localErrorGeneric]);

  const handleRetake = useCallback(() => {
    setReviewError(null);
    if (onRetake) {
      onRetake();
      return;
    }
    if (onDiscardScan) {
      void handleDiscard();
    }
  }, [handleDiscard, onDiscardScan, onRetake]);

  const cropLabel = (crop: SupportedCrop): string => {
    switch (crop) {
      case 'banana':
        return t.fruitBanana;
      case 'mango':
        return t.fruitMango;
      case 'papaya':
        return t.fruitPapaya;
    }
  };

  if (scanState?.phase === 'unsupported-fruit') {
    return (
      <UnsupportedFruitScreen
        photoUri={scanState.stagedUri}
        onRetake={handleRetake}
        onSelectFruit={(fruit) => onSelectManualFruit?.(fruit)}
        onDiscard={onDiscardScan ? () => void handleDiscard() : undefined}
        onBack={handleRetake}
      />
    );
  }

  if (scanState?.phase === 'error') {
    return (
      <View
        testID="scan-error-screen"
        style={[styles.reviewRoot, { paddingTop: insets.top + SPACING.sm }]}
      >
        <ScrollView
          contentContainerStyle={[
            styles.reviewContent,
            { paddingBottom: insets.bottom + SPACING.lg },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <GreenTopCell
            title={t.titleCapture}
            badge={{ label: t.resultAnalysisUnavailable, variant: 'severe' }}
            leftAction={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.a11yBack}
                onPress={handleRetake}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={({ pressed }) => [styles.topCellBackBtn, pressed && { opacity: 0.75 }]}
              >
                <Text style={styles.topCellBackText}>{t.a11yBack}</Text>
              </Pressable>
            }
          />
          <FrostedCard accentBorder="severe" surfaceColor="#fef2f2">
            <Col gap={SPACING.sm}>
              <AppText variant="heading" accessibilityRole="header" color={COLORS.error} allowFontScaling>
                {t.localErrorGeneric}
              </AppText>
              {scanState.errorMessage ? (
                <AppText
                  variant="body"
                  color={COLORS.textSecondary}
                  style={styles.justifiedText}
                  allowFontScaling
                >
                  {scanState.errorMessage}
                </AppText>
              ) : null}
            </Col>
          </FrostedCard>
          <Col gap={SPACING.sm}>
            <BtnOrangeFull label={t.retakePhoto} onPress={handleRetake} />
            {onDiscardScan ? (
              <BtnOutline
                label={t.discardScan}
                onPress={() => void handleDiscard()}
                style={styles.discardBtn}
                textStyle={styles.discardBtnText}
              />
            ) : null}
          </Col>
        </ScrollView>
      </View>
    );
  }

  if (
    scanState &&
    (scanState.phase === 'reviewing' || scanState.phase === 'no-model') &&
    scanState.stagedUri
  ) {
    return (
      <View
        testID="staged-review-screen"
        style={[styles.reviewRoot, { paddingTop: insets.top + SPACING.sm }]}
      >
        <ScrollView
          contentContainerStyle={[
            styles.reviewContent,
            { paddingBottom: insets.bottom + SPACING.lg },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <GreenTopCell
            title={t.titleCapture}
            subtitle={t.photoStaysHere}
            badge={{ label: t.captureOnDeviceBadge, variant: 'offline' }}
            leftAction={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.a11yBack}
                onPress={handleRetake}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={({ pressed }) => [styles.topCellBackBtn, pressed && { opacity: 0.75 }]}
              >
                <Text style={styles.topCellBackText}>{t.a11yBack}</Text>
              </Pressable>
            }
          />

          <FrostedCard accentBorder="forest">
            <Col gap={SPACING.md}>
              <Image
                source={{ uri: scanState.stagedUri }}
                style={styles.stagedImage}
                resizeMode="cover"
                accessible
                accessibilityLabel={t.resultActionReviewPhoto}
              />
              <Col gap={SPACING.xs}>
                <Row justify="space-between" align="center" gap={SPACING.sm} wrap>
                  <AppText variant="heading" accessibilityRole="header" allowFontScaling>
                    {scanState.savedScanId ? t.resultNoModelHeadline : t.reviewBeforeSaveHeadline}
                  </AppText>
                  {scanState.selectedFruit ? (
                    <StatusBadge variant="info" label={cropLabel(scanState.selectedFruit)} />
                  ) : null}
                </Row>
                <AppText
                  variant="body"
                  color={COLORS.textSecondary}
                  style={styles.justifiedText}
                  allowFontScaling
                >
                  {scanState.savedScanId ? t.resultNoModelBody : t.reviewNoModelBody}
                </AppText>
                <AppText
                  variant="secondary"
                  color={COLORS.textSecondary}
                  style={styles.justifiedText}
                  allowFontScaling
                >
                  {t.photoStaysHere}
                </AppText>
              </Col>
            </Col>
          </FrostedCard>

          {onSelectManualFruit ? (
            <FrostedCard accentBorder="forest">
              <Col gap={SPACING.sm}>
                <AppText variant="bodySemi" accessibilityRole="header" allowFontScaling>
                  {t.selectFruitLabel}
                </AppText>
                <Row gap={SPACING.sm} wrap>
                  {SUPPORTED_CROPS.map((crop) => {
                    const selected = scanState.selectedFruit === crop;
                    const label = cropLabel(crop);
                    return (
                      <Pressable
                        key={crop}
                        testID={`review-crop-${crop}`}
                        accessibilityRole="button"
                        accessibilityLabel={label}
                        accessibilityState={{ selected }}
                        onPress={() => onSelectManualFruit(crop)}
                        style={[
                          styles.cropPill,
                          selected && styles.cropPillSelected,
                        ]}
                      >
                        <CropCircleAvatar
                          crop={crop}
                          size={28}
                          backgroundColor={selected ? '#eaf4ed' : '#f2f6f3'}
                        />
                        <AppText
                          variant="secondarySemi"
                          color={selected ? COLORS.surface : COLORS.text}
                          allowFontScaling
                        >
                          {label}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </Row>
              </Col>
            </FrostedCard>
          ) : null}

          {reviewError ? (
            <AppText
              accessibilityRole="alert"
              variant="bodySemi"
              color={COLORS.error}
              style={styles.justifiedText}
              allowFontScaling
            >
              {reviewError}
            </AppText>
          ) : null}

          <Col gap={SPACING.sm}>
            {onSaveScan ? (
              <BtnForestFull
                label={t.saveScan}
                onPress={() => void handleSave()}
                disabled={busy}
                testID="save-scan-button"
              />
            ) : null}
            {onDiscardScan ? (
              <BtnOutline
                label={t.discardScan}
                onPress={() => void handleDiscard()}
                disabled={busy}
                testID="discard-scan-button"
                style={styles.discardBtn}
                textStyle={styles.discardBtnText}
              />
            ) : null}
            <BtnSubtle
              label={t.retakePhoto}
              onPress={handleRetake}
              disabled={busy}
              testID="retake-scan-button"
            />
          </Col>
        </ScrollView>
      </View>
    );
  }

  return (
    <CaptureScreen
      onClose={onClose}
      onCapture={capture}
      onPickImage={pickImage}
      onPickGallery={pickImage}
      onFlip={flip}
      onFlipCamera={flip}
      activeCamera={facing}
      onToggleFlash={toggleFlash}
      flashMode={flash}
      canCapture={granted && effectiveCameraAvailable}
      distanceStatus={resolvedDistance}
      lightingStatus={resolvedLighting}
      blurStatus={resolvedBlur}
      busy={busy}
      error={error}
      onRetry={retry}
      preview={
        !effectiveCameraAvailable ? (
          <UnavailablePrompt onPickGallery={pickImage} />
        ) : granted ? (
          <CameraView
            ref={camera}
            facing={facing}
            flash={flash}
            onMountError={() => setMountFailed(true)}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <PermissionPrompt
            asked={permission != null}
            canAskAgain={permission?.canAskAgain !== false}
            onRequest={requestPermission}
            onPickGallery={pickImage}
            photoStaysHere={t.photoStaysHere}
          />
        )
      }
    />
  );
}

function UnavailablePrompt({ onPickGallery }: { onPickGallery: () => void }) {
  const t = useT();
  return (
    <View style={styles.prompt} testID="camera-unavailable-prompt">
      <FrostedCard accentBorder="amber" style={styles.promptCard}>
        <Col gap={SPACING.md}>
          <GreenTopCell
            title={t.cameraUnavailableTitle}
            subtitle={t.cameraUnavailableBody}
          />
          <BtnForestFull
            label={t.cameraGalleryFallback}
            onPress={onPickGallery}
          />
        </Col>
      </FrostedCard>
    </View>
  );
}

function PermissionPrompt({
  asked,
  canAskAgain,
  onRequest,
  onPickGallery,
  photoStaysHere,
}: {
  asked: boolean;
  canAskAgain: boolean;
  onRequest: () => void;
  onPickGallery: () => void;
  photoStaysHere: string;
}) {
  const t = useT();

  if (!asked) {
    return (
      <View style={styles.prompt}>
        <FrostedCard accentBorder="forest" style={styles.promptCard}>
          <Col gap={SPACING.md}>
            <AppText
              variant="secondary"
              color={COLORS.text}
              style={styles.justifiedText}
              allowFontScaling
            >
              {t.captureStartingCamera}
            </AppText>
            <BtnOutline
              label={t.cameraGalleryFallback}
              onPress={onPickGallery}
            />
          </Col>
        </FrostedCard>
      </View>
    );
  }

  return (
    <View style={styles.prompt} testID="camera-permission-denied">
      <FrostedCard accentBorder="amber" style={styles.promptCard}>
        <Col gap={SPACING.md}>
          <GreenTopCell
            title={t.captureCameraAccessNeeded}
            subtitle={t.cameraPermissionDeniedBody}
          />
          <AppText
            variant="secondary"
            color={COLORS.textSecondary}
            style={styles.justifiedText}
            allowFontScaling
          >
            {photoStaysHere}
          </AppText>
          <Col gap={SPACING.sm}>
            {canAskAgain ? (
              <BtnForestFull
                label={t.captureAllowCameraAccess}
                onPress={onRequest}
              />
            ) : (
              <BtnForestFull
                label={t.openSettings}
                onPress={() => {
                  void Linking.openSettings();
                }}
              />
            )}
            <BtnOutline
              label={t.cameraGalleryFallback}
              onPress={onPickGallery}
            />
          </Col>
        </Col>
      </FrostedCard>
    </View>
  );
}

const styles = StyleSheet.create({
  prompt: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
    backgroundColor: '#0c140e',
  },
  promptCard: {
    width: '100%',
  },
  reviewRoot: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  reviewContent: {
    padding: SPACING.md,
    gap: 12,
  },
  topCellBackBtn: {
    minWidth: 48,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCellBackText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: FONTS.bold,
  },
  stagedImage: {
    width: '100%',
    height: 220,
    borderRadius: RADIUS.md,
    backgroundColor: '#16241a',
  },
  cropPill: {
    minHeight: 48,
    minWidth: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.leafBorder,
    backgroundColor: COLORS.surface,
  },
  cropPillSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  discardBtn: {
    borderColor: COLORS.error,
  },
  discardBtnText: {
    color: COLORS.error,
  },
  justifiedText: {
    textAlign: 'justify',
  },
});
