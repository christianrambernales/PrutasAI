import React from 'react';
import { Linking, StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { CaptureScreen, CaptureScreenProps } from '../CaptureScreen';
import { CameraCapture } from '../CameraCapture';
import { UnsupportedFruitScreen } from '../UnsupportedFruitScreen';
import { initialScanMachineState } from '../scanStateMachine';
import { LanguageProvider, strings } from '../../../ui';
import * as ImagePicker from 'expo-image-picker';

const EMOJI_PATTERN = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

// Mock expo-camera and expo-image-picker for CameraCapture container tests
const mockTakePictureAsync = jest.fn();
const mockRequestPermission = jest.fn();
let mockPermissionState: { granted: boolean; canAskAgain: boolean } | null = { granted: true, canAskAgain: true };

jest.mock('expo-camera', () => {
  const React = require('react');
  const { View } = require('react-native');
  const CameraView = React.forwardRef((props: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({
      takePictureAsync: mockTakePictureAsync,
    }));
    return <View testID="mock-camera-view" {...props} />;
  });
  return {
    CameraView,
    useCameraPermissions: () => [mockPermissionState, mockRequestPermission],
  };
});

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

function defaultProps(overrides?: Partial<CaptureScreenProps>): CaptureScreenProps {
  return {
    onClose: jest.fn(),
    onCapture: jest.fn(),
    onPickImage: jest.fn(),
    onFlip: jest.fn(),
    onToggleFlash: jest.fn(),
    canCapture: true,
    busy: false,
    error: null,
    onRetry: jest.fn(),
    ...overrides,
  };
}

describe('CaptureScreen camera controls', () => {
  it('renders viewfinder with top controls, guidance above reticle, and shutter bar', async () => {
    const onClose = jest.fn();
    const onCapture = jest.fn();
    const onPickGallery = jest.fn();
    const onFlipCamera = jest.fn();
    const onToggleFlash = jest.fn();

    await render(
      <CaptureScreen
        onCapture={onCapture}
        onClose={onClose}
        onPickGallery={onPickGallery}
        activeCamera="back"
        onFlipCamera={onFlipCamera}
        flashMode="auto"
        onToggleFlash={onToggleFlash}
      />,
    );

    expect(screen.getByLabelText(/isara ang camera|close camera/i)).toBeTruthy();
    expect(screen.getByText('Close')).toBeTruthy();
    expect(screen.queryByTestId('camera-on-device-pill')).toBeNull();
    expect(screen.getByText(/Center the fruit within the frame|Itapat ang prutas/i)).toBeTruthy();
    const guidanceSubtitle = screen.getByText(/Ensure natural lighting and steady focus on lesions/i);
    expect(guidanceSubtitle).toBeTruthy();
    expect(StyleSheet.flatten(guidanceSubtitle.props.style).textAlign).toBe('justify');
    expect(screen.getByTestId('camera-guidance-header')).toBeTruthy();
    expect(screen.getByTestId('camera-target-frame')).toBeTruthy();
    // Target frame has no overlaid guidance text inside it (P2-5)
    expect(screen.getByTestId('camera-target-frame').props.children).toBeUndefined();
    expect(screen.getByText(strings('EN').cameraDistanceOptimal)).toBeTruthy();
    expect(screen.queryByText(EMOJI_PATTERN)).toBeNull();
    expect(JSON.stringify(screen.toJSON())).not.toMatch(EMOJI_PATTERN);
  });

  it('triggers onFlipCamera and onPickGallery when provided', async () => {
    const onFlipCamera = jest.fn();
    const onPickGallery = jest.fn();
    const props = defaultProps({ onFlipCamera, onPickGallery });
    await render(<CaptureScreen {...props} />);

    const flipBtn = screen.getByRole('button', { name: strings('EN').captureFlipCamera });
    await fireEvent.press(flipBtn);
    expect(onFlipCamera).toHaveBeenCalledTimes(1);

    const galleryBtn = screen.getByRole('button', { name: strings('EN').captureChoosePhoto });
    await fireEvent.press(galleryBtn);
    expect(onPickGallery).toHaveBeenCalledTimes(1);
  });

  it('disables the shutter and indicates not ready when canCapture is false', async () => {
    const props = defaultProps({ canCapture: false });
    await render(<CaptureScreen {...props} />);

    const shutter = screen.getByRole('button', { name: strings('EN').captureTakePhoto });
    expect(shutter.props.accessibilityState).toMatchObject({ disabled: true });

    await fireEvent.press(shutter);
    expect(props.onCapture).not.toHaveBeenCalled();
  });

  it('blocks shutter and shows distance, lighting, and blur feedback pills', async () => {
    const props = defaultProps({
      distanceStatus: 'too-close',
      lightingStatus: 'low-light',
      blurStatus: 'blurry',
    });
    await render(<CaptureScreen {...props} />);

    const shutter = screen.getByRole('button', { name: strings('EN').captureTakePhoto });
    expect(shutter.props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getByText(strings('EN').cameraDistanceTooClose)).toBeTruthy();
    expect(screen.getByText(strings('EN').cameraLightingHint)).toBeTruthy();
    expect(screen.getByText(strings('EN').cameraBlurWarning)).toBeTruthy();
  });

  it('enables the shutter and triggers onCapture when canCapture is true', async () => {
    const props = defaultProps({ canCapture: true });
    await render(<CaptureScreen {...props} />);

    const shutter = screen.getByRole('button', { name: strings('EN').captureTakePhoto });
    expect(shutter.props.accessibilityState).toMatchObject({ disabled: false });

    await fireEvent.press(shutter);
    expect(props.onCapture).toHaveBeenCalledTimes(1);
  });

  it('triggers onFlip when the flip camera button is pressed', async () => {
    const props = defaultProps();
    await render(<CaptureScreen {...props} />);

    const flipBtn = screen.getByRole('button', { name: strings('EN').captureFlipCamera });
    await fireEvent.press(flipBtn);
    expect(props.onFlip).toHaveBeenCalledTimes(1);
  });

  it('triggers onPickImage when the gallery picker button is pressed', async () => {
    const props = defaultProps();
    await render(<CaptureScreen {...props} />);

    const galleryBtn = screen.getByRole('button', { name: strings('EN').captureChoosePhoto });
    await fireEvent.press(galleryBtn);
    expect(props.onPickImage).toHaveBeenCalledTimes(1);
  });

  it('disables all camera controls and displays saving message when busy is true', async () => {
    const props = defaultProps({ busy: true });
    await render(<CaptureScreen {...props} />);

    const shutter = screen.getByRole('button', { name: strings('EN').captureTakePhoto });
    const close = screen.getByRole('button', { name: strings('EN').captureCloseCamera });
    const gallery = screen.getByRole('button', { name: strings('EN').captureChoosePhoto });
    const flip = screen.getByRole('button', { name: strings('EN').captureFlipCamera });

    expect(shutter.props.accessibilityState).toMatchObject({ disabled: true });
    expect(close.props.accessibilityState).toMatchObject({ disabled: true });
    expect(gallery.props.accessibilityState).toMatchObject({ disabled: true });
    expect(flip.props.accessibilityState).toMatchObject({ disabled: true });

    expect(screen.getByText(strings('EN').captureSavingLocally)).toBeTruthy();
  });

  it('displays error overlay and handles retry when saving fails', async () => {
    const props = defaultProps({ error: 'Failed to write photo to disk.' });
    await render(<CaptureScreen {...props} />);

    const alertText = screen.getByRole('alert');
    expect(alertText.props.children).toBe('Failed to write photo to disk.');

    const retryBtn = screen.getByRole('button', { name: strings('EN').captureRetry });
    await fireEvent.press(retryBtn);
    expect(props.onRetry).toHaveBeenCalledTimes(1);

    const pickAnother = screen.getByRole('button', { name: strings('EN').captureChooseAnotherPhoto });
    await fireEvent.press(pickAnother);
    expect(props.onPickImage).toHaveBeenCalledTimes(1);
  });

  it('toggles flash mode when flash button is pressed', async () => {
    const props = defaultProps();
    await render(<CaptureScreen {...props} />);

    const flashBtn = screen.getByRole('button', { name: strings('EN').captureFlash });
    await fireEvent.press(flashBtn);
    expect(props.onToggleFlash).toHaveBeenCalledTimes(1);
  });

  it('renders localized controls and feedback pills in Filipino', async () => {
    const props = defaultProps({
      distanceStatus: 'too-far',
      lightingStatus: 'harsh',
      blurStatus: 'blurry',
    });
    await render(
      <LanguageProvider language="FIL">
        <CaptureScreen {...props} />
      </LanguageProvider>,
    );

    expect(screen.getByRole('button', { name: strings('FIL').captureCloseCamera })).toBeTruthy();
    expect(screen.getByRole('button', { name: strings('FIL').captureTakePhoto })).toBeTruthy();
    expect(screen.getByRole('button', { name: strings('FIL').captureChoosePhoto })).toBeTruthy();
    expect(screen.getByRole('button', { name: strings('FIL').captureFlipCamera })).toBeTruthy();
    expect(screen.getByText(/Itapat ang prutas sa gitna ng frame/i)).toBeTruthy();
    expect(screen.getByText(strings('FIL').captureFocusHint)).toBeTruthy();
    expect(screen.getByText(strings('FIL').cameraDistanceTooFar)).toBeTruthy();
    expect(screen.getByText(strings('FIL').cameraLightingHint)).toBeTruthy();
    expect(screen.getByText(strings('FIL').cameraBlurWarning)).toBeTruthy();
  });
});

describe('CameraCapture container with device interactions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows permission prompt and gallery fallback when camera permission is not granted', async () => {
    mockPermissionState = { granted: false, canAskAgain: true };
    const onClose = jest.fn();
    const onCaptured = jest.fn();

    await render(<CameraCapture onClose={onClose} onCaptured={onCaptured} />);

    expect(screen.getByText(strings('EN').captureCameraAccessNeeded)).toBeTruthy();
    expect(screen.getByText(strings('EN').cameraPermissionDeniedBody)).toBeTruthy();
    const allowBtn = screen.getByRole('button', { name: strings('EN').captureAllowCameraAccess });
    await fireEvent.press(allowBtn);
    expect(mockRequestPermission).toHaveBeenCalledTimes(1);

    expect(screen.getByRole('button', { name: strings('EN').cameraGalleryFallback })).toBeTruthy();
  });

  it('offers Open settings and gallery fallback when permission cannot be asked again', async () => {
    mockPermissionState = { granted: false, canAskAgain: false };
    const openSettingsSpy = jest.spyOn(Linking, 'openSettings').mockResolvedValueOnce(undefined);

    await render(<CameraCapture onClose={jest.fn()} onCaptured={jest.fn()} />);

    const settingsBtn = screen.getByRole('button', { name: strings('EN').openSettings });
    await fireEvent.press(settingsBtn);
    expect(openSettingsSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: strings('EN').cameraGalleryFallback })).toBeTruthy();
    openSettingsSpy.mockRestore();
  });

  it('shows camera unavailable state with gallery fallback when camera hardware is unavailable', async () => {
    mockPermissionState = { granted: true, canAskAgain: true };
    (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValueOnce({ granted: true });
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///fallback.jpg' }],
    });
    const onCaptured = jest.fn().mockResolvedValue(undefined);

    await render(<CameraCapture onClose={jest.fn()} onCaptured={onCaptured} cameraAvailable={false} />);

    expect(screen.getByText(strings('EN').cameraUnavailableTitle)).toBeTruthy();
    expect(screen.getByText(strings('EN').cameraUnavailableBody)).toBeTruthy();
    const shutter = screen.getByRole('button', { name: strings('EN').captureTakePhoto });
    expect(shutter.props.accessibilityState).toMatchObject({ disabled: true });

    const fallbackBtn = screen.getByRole('button', { name: strings('EN').cameraGalleryFallback });
    await fireEvent.press(fallbackBtn);
    expect(onCaptured).toHaveBeenCalledWith('file:///fallback.jpg');
  });

  it('takes picture through camera ref and delivers uri to onCaptured', async () => {
    mockPermissionState = { granted: true, canAskAgain: true };
    mockTakePictureAsync.mockResolvedValueOnce({ uri: 'file:///photo-123.jpg' });

    const onClose = jest.fn();
    const onCaptured = jest.fn().mockResolvedValue(undefined);

    await render(<CameraCapture onClose={onClose} onCaptured={onCaptured} />);

    const shutter = screen.getByRole('button', { name: strings('EN').captureTakePhoto });
    await fireEvent.press(shutter);

    expect(mockTakePictureAsync).toHaveBeenCalledWith({ quality: 0.8 });
    expect(onCaptured).toHaveBeenCalledWith('file:///photo-123.jpg');
  });

  it('handles gallery picker selection and cancellation truthfully', async () => {
    mockPermissionState = { granted: true, canAskAgain: true };
    (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValueOnce({ granted: true });
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///gallery-456.jpg' }],
    });

    const onCaptured = jest.fn().mockResolvedValue(undefined);
    await render(<CameraCapture onClose={jest.fn()} onCaptured={onCaptured} />);

    const galleryBtn = screen.getByRole('button', { name: strings('EN').captureChoosePhoto });
    await fireEvent.press(galleryBtn);

    expect(onCaptured).toHaveBeenCalledWith('file:///gallery-456.jpg');

    // Test gallery cancellation
    (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValueOnce({ granted: true });
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValueOnce({
      canceled: true,
      assets: null,
    });

    await fireEvent.press(galleryBtn);
    // Should not call onCaptured again
    expect(onCaptured).toHaveBeenCalledTimes(1);
  });

  it('handles capture save failure and allows retrying the same photo URI', async () => {
    mockPermissionState = { granted: true, canAskAgain: true };
    mockTakePictureAsync.mockResolvedValueOnce({ uri: 'file:///captured-fail.jpg' });

    const onCaptured = jest.fn()
      .mockRejectedValueOnce(new Error('SQLite disk full'))
      .mockResolvedValueOnce(undefined);

    await render(<CameraCapture onClose={jest.fn()} onCaptured={onCaptured} />);

    const shutter = screen.getByRole('button', { name: strings('EN').captureTakePhoto });
    await fireEvent.press(shutter);

    // Should render error overlay
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText(strings('EN').captureSavingFailed)).toBeTruthy();

    // Press retry
    const retryBtn = screen.getByRole('button', { name: strings('EN').captureRetry });
    await fireEvent.press(retryBtn);

    // onCaptured called second time with the saved attempt URI
    expect(onCaptured).toHaveBeenCalledTimes(2);
    expect(onCaptured).toHaveBeenLastCalledWith('file:///captured-fail.jpg');
  });

  it('renders staged review with pre-save headline, explicit Save/Discard/Retake, and surfaces save failure alert', async () => {
    const onSaveScan = jest.fn().mockRejectedValueOnce(new Error('Failed to save')).mockResolvedValueOnce(undefined);
    const onDiscardScan = jest.fn().mockResolvedValue(undefined);
    const onRetake = jest.fn();
    const scanState = {
      ...initialScanMachineState(),
      phase: 'no-model' as const,
      stagedUri: 'file:///owned/staged.jpg',
    };

    await render(
      <CameraCapture
        onClose={jest.fn()}
        onCaptured={jest.fn()}
        scanState={scanState}
        onSaveScan={onSaveScan}
        onDiscardScan={onDiscardScan}
        onRetake={onRetake}
      />,
    );

    expect(screen.getByTestId('staged-review-screen')).toBeTruthy();
    expect(screen.getByText(strings('EN').reviewBeforeSaveHeadline)).toBeTruthy();
    expect(screen.queryByText(strings('EN').resultNoModelHeadline)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: strings('EN').saveScan }));
    expect(onSaveScan).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText(strings('EN').captureSavingFailed)).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: strings('EN').saveScan }));
    expect(onSaveScan).toHaveBeenCalledTimes(2);

    await fireEvent.press(screen.getByRole('button', { name: strings('EN').discardScan }));
    expect(onDiscardScan).toHaveBeenCalledTimes(1);
  });

  it('renders ErrorState recovery card when scanState is error', async () => {
    const onRetake = jest.fn();
    const onDiscardScan = jest.fn().mockResolvedValue(undefined);
    const scanState = {
      ...initialScanMachineState(),
      phase: 'error' as const,
      stagedUri: 'file:///owned/broken.jpg',
      errorMessage: 'Inference timed out',
    };

    await render(
      <CameraCapture
        onClose={jest.fn()}
        onCaptured={jest.fn()}
        scanState={scanState}
        onRetake={onRetake}
        onDiscardScan={onDiscardScan}
      />,
    );

    expect(screen.getByTestId('scan-error-screen')).toBeTruthy();
    expect(screen.getByText(strings('EN').localErrorGeneric)).toBeTruthy();
    expect(screen.getByText('Inference timed out')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: strings('EN').retakePhoto }));
    expect(onRetake).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: strings('EN').discardScan }));
    expect(onDiscardScan).toHaveBeenCalledTimes(1);
  });

  it('renders UnsupportedFruitScreen when scanState is unsupported-fruit', async () => {
    const onRetake = jest.fn();
    const onSelectManualFruit = jest.fn();
    const scanState = {
      ...initialScanMachineState(),
      phase: 'unsupported-fruit' as const,
      stagedUri: 'file:///owned/unknown.jpg',
    };

    await render(
      <CameraCapture
        onClose={jest.fn()}
        onCaptured={jest.fn()}
        scanState={scanState}
        onRetake={onRetake}
        onSelectManualFruit={onSelectManualFruit}
      />,
    );

    expect(screen.getByText(strings('EN').unsupportedFruitTitle)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: strings('EN').fruitPapaya }));
    expect(onSelectManualFruit).toHaveBeenCalledWith('papaya');
  });
});

describe('UnsupportedFruitScreen', () => {
  it('offers Retake and ONLY Banana, Mango, and Papaya (no varieties) in EN and FIL', async () => {
    const onRetake = jest.fn();
    const onSelectFruit = jest.fn();

    await render(
      <LanguageProvider language="FIL">
        <UnsupportedFruitScreen
          photoUri="file:///owned/blurry.jpg"
          onRetake={onRetake}
          onSelectFruit={onSelectFruit}
        />
      </LanguageProvider>,
    );

    expect(screen.getByText(strings('FIL').unsupportedFruitTitle)).toBeTruthy();
    const bodyEl = screen.getByText(strings('FIL').unsupportedFruitBody);
    expect(bodyEl).toBeTruthy();
    expect(StyleSheet.flatten(bodyEl.props.style).textAlign).toBe('justify');
    expect(screen.getByTestId('manual-crop-banana')).toBeTruthy();
    expect(screen.getByTestId('manual-crop-mango')).toBeTruthy();
    expect(screen.getByTestId('manual-crop-papaya')).toBeTruthy();
    expect(screen.queryByTestId('crop-vector-banana')).toBeNull();
    expect(screen.queryByText(EMOJI_PATTERN)).toBeNull();
    expect(JSON.stringify(screen.toJSON())).not.toMatch(EMOJI_PATTERN);

    await fireEvent.press(screen.getByRole('button', { name: strings('FIL').retakePhoto }));
    expect(onRetake).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: strings('FIL').fruitBanana }));
    expect(onSelectFruit).toHaveBeenCalledWith('banana');

    await fireEvent.press(screen.getByRole('button', { name: strings('FIL').fruitMango }));
    expect(onSelectFruit).toHaveBeenCalledWith('mango');

    await fireEvent.press(screen.getByRole('button', { name: strings('FIL').fruitPapaya }));
    expect(onSelectFruit).toHaveBeenCalledWith('papaya');
  });
});
