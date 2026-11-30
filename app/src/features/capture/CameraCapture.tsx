import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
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
  FrostedCard,
  GreenTopCell,
  Icon,
  RADIUS,
  Row,
  SPACING,
  StatusBadge,
  useT,
} from '../../ui';
import { CaptureScreen } from './CaptureScreen';
import {
  type BlurStatus,
  type DistanceStatus,
  getInferenceLesionPercent,
  type LightingStatus,
  type ScanMachineState,
} from './scanStateMachine';
import { UnsupportedFruitScreen } from './UnsupportedFruitScreen';
import { ResultScreen } from '../result/ResultScreen';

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

  if (scanState?.phase === 'detecting') {
    return (
      <View
        testID="scan-detecting-screen"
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
          />
          <FrostedCard accentBorder="forest">
            <Col gap={SPACING.md} align="center">
              <ActivityIndicator size="large" color={COLORS.primary} />
              <AppText variant="heading" center allowFontScaling>
                Analyzing photo on device...
              </AppText>
              <AppText variant="secondary" color={COLORS.textSecondary} center allowFontScaling>
                {t.photoStaysHere}
              </AppText>
            </Col>
          </FrostedCard>
          <BtnOutline label={t.retakePhoto} onPress={handleRetake} />
        </ScrollView>
      </View>
    );
  }

  if (
    scanState &&
    (scanState.phase === 'result-disease' ||
      scanState.phase === 'result-awareness' ||
      scanState.phase === 'result-healthy') &&
    scanState.inference
  ) {
    const inf = scanState.inference;
    return (
      <View testID="scan-result-live-screen" style={styles.reviewRoot}>
        <ResultScreen
          cropKey={inf.fruitKey}
          diseaseKey={inf.diseaseKey}
          cropConfidencePct={inf.fruitConf !== null ? Math.round(inf.fruitConf * 100) : null}
          lesionPercent={getInferenceLesionPercent(inf)}
          photoUri={scanState.stagedUri}
          gradCamUri={inf.gradCamUri}
          bbox={
            inf.bbox
              ? {
                  x: inf.bbox.x ?? 0.2,
                  y: inf.bbox.y ?? 0.2,
                  width: inf.bbox.width,
                  height: inf.bbox.height,
                }
              : null
          }
          boxes={inf.boxes ?? null}
          onSave={onSaveScan && !scanState.savedScanId ? () => void handleSave() : undefined}
          onDiscard={onDiscardScan ? () => void handleDiscard() : undefined}
          onRetake={handleRetake}
          onBack={handleRetake}
        />
        {onSelectManualFruit ? (
          <View style={[styles.overrideBar, { paddingBottom: insets.bottom + SPACING.sm }]}>
            <AppText variant="badge" color={COLORS.textSecondary}>
              {t.selectFruitLabel}:
            </AppText>
            <Row gap={SPACING.xs}>
              {SUPPORTED_CROPS.map((crop) => {
                const active = inf.fruitKey === crop;
                return (
                  <Pressable
                    key={crop}
                    testID={`result-override-${crop}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => onSelectManualFruit(crop)}
                    style={[styles.overrideChip, active && styles.overrideChipActive]}
                  >
                    <AppText
                      variant="badge"
                      color={active ? COLORS.primary : COLORS.text}
                    >
                      {cropLabel(crop)}
                    </AppText>
                  </Pressable>
                );
              })}
            </Row>
          </View>
        ) : null}
      </View>
    );
  }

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
              <BtnSubtle
                onDark
                icon={<Icon name="chevronLeft" size={14} color="#ffffff" />}
                label={t.a11yBack}
                accessibilityLabel={t.a11yBack}
                onPress={handleRetake}
              />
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
                  allowFontScaling
                >
                  {scanState.savedScanId ? t.resultNoModelBody : t.reviewNoModelBody}
                </AppText>
                <AppText
                  variant="secondary"
                  color={COLORS.textSecondary}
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
                <View style={styles.cropGrid}>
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
                          size={34}
                          backgroundColor={selected ? '#dcfce7' : '#eaf4ed'}
                        />
                        <AppText
                          variant="secondarySemi"
                          color={selected ? COLORS.primary : COLORS.text}
                          center
                          allowFontScaling
                        >
                          {label}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </View>
              </Col>
            </FrostedCard>
          ) : null}

          {reviewError ? (
            <AppText
              accessibilityRole="alert"
              variant="bodySemi"
              color={COLORS.error}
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
            <Row gap={SPACING.sm}>
              <BtnOutline
                label={t.retakePhoto}
                onPress={handleRetake}
                disabled={busy}
                testID="retake-scan-button"
                style={styles.splitBtn}
              />
              {onDiscardScan ? (
                <BtnOutline
                  label={t.discardScan}
                  onPress={() => void handleDiscard()}
                  disabled={busy}
                  testID="discard-scan-button"
                  style={[styles.splitBtn, styles.discardBtn]}
                  textStyle={styles.discardBtnText}
                />
              ) : null}
            </Row>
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
  stagedImage: {
    width: '100%',
    height: 220,
    borderRadius: RADIUS.md,
    backgroundColor: '#16241a',
  },
  cropGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  cropPill: {
    flex: 1,
    minHeight: 74,
    minWidth: 48,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: SPACING.xs,
    paddingVertical: SPACING.sm,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.leafBorder,
    backgroundColor: COLORS.surface,
  },
  cropPillSelected: {
    backgroundColor: '#eaf4ed',
    borderColor: COLORS.primary,
  },
  splitBtn: {
    flex: 1,
    width: undefined,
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
  overrideBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: COLORS.leafBorder,
    backgroundColor: COLORS.cardSurface,
  },
  overrideChip: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.leafBorder,
    backgroundColor: COLORS.background,
  },
  overrideChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySurface,
  },
});
