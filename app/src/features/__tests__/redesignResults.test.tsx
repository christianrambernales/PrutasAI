import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { LanguageProvider } from '../../ui';
import { CaptureResultScreen } from '../result/CaptureResultScreen';
import { ResultScreen } from '../result/ResultScreen';

const EMOJI_PATTERN = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

async function renderWithLang(
  ui: React.ReactElement,
  language: 'EN' | 'FIL' = 'EN',
) {
  await render(<LanguageProvider language={language}>{ui}</LanguageProvider>);
}

function collectText(): string {
  return JSON.stringify(screen.toJSON());
}

describe('Task 6: CaptureResultScreen honest no-model state', () => {
  it('renders honest no-model state without prototype mock data or jargon (EN)', async () => {
    const onSelectFruit = jest.fn();
    const onSave = jest.fn();
    const onDiscard = jest.fn();
    const onBrowseKnowledge = jest.fn();
    const onStartMonitoring = jest.fn();
    const onRetake = jest.fn();

    await renderWithLang(
      <CaptureResultScreen
        photoUri="file:///local-photo.jpg"
        selectedFruit="mango"
        onSelectFruit={onSelectFruit}
        onSave={onSave}
        onDiscard={onDiscard}
        onBrowseKnowledge={onBrowseKnowledge}
        onStartMonitoring={onStartMonitoring}
        onRetake={onRetake}
        onOpenDemoResult={jest.fn()}
      />,
    );

    const serialized = collectText();
    expect(screen.getByTestId('capture-result-top-cell')).toBeTruthy();
    expect(serialized).not.toMatch(/96%/);
    expect(serialized).not.toMatch(/Carabao/i);
    expect(serialized).not.toMatch(/SCAN-2026-0043/);
    expect(serialized).not.toMatch(/14\.17/);
    expect(serialized).not.toContain('[Demo Test]');
    expect(serialized).not.toContain('Early Stage');
    expect(serialized).not.toContain('SQLite');
    expect(serialized).not.toContain('Record ID');
    expect(serialized).not.toContain('Geo-tag');
    expect(serialized).not.toContain('Severity');
    expect(serialized).not.toContain('Confidence');
    expect(serialized).not.toMatch(EMOJI_PATTERN);
    expect(screen.queryByText(EMOJI_PATTERN)).toBeNull();

    const noModelBody = screen.getByText(/No detection model is installed in this release/i);
    expect(noModelBody).toBeTruthy();
    expect(StyleSheet.flatten(noModelBody.props.style).textAlign).toBe('justify');
    expect(screen.getByText('Mango')).toBeTruthy();

    await fireEvent.press(screen.getByText('Save scan'));
    expect(onSave).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByText('Discard'));
    expect(onDiscard).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByText('Retake'));
    expect(onRetake).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByText('Browse Crop Knowledge'));
    expect(onBrowseKnowledge).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByText('Start observation monitoring'));
    expect(onStartMonitoring).toHaveBeenCalledTimes(1);
  });

  it('allows manual fruit selection via FruitChip inline switcher', async () => {
    const onSelectFruit = jest.fn();
    await renderWithLang(
      <CaptureResultScreen
        photoUri="file:///local-photo.jpg"
        selectedFruit="mango"
        onSelectFruit={onSelectFruit}
      />,
    );

    await fireEvent.press(screen.getByText('Not right? Change'));
    await fireEvent.press(screen.getByText('Banana'));
    expect(onSelectFruit).toHaveBeenCalledWith('banana');
  });

  it('renders localized Filipino copy without code-switching or prototype strings', async () => {
    await renderWithLang(
      <CaptureResultScreen
        photoUri="file:///local-photo.jpg"
        savedScanId="scan-123"
        selectedFruit="papaya"
        onSave={jest.fn()}
        onDiscard={jest.fn()}
        onBrowseKnowledge={jest.fn()}
        onStartMonitoring={jest.fn()}
        onRetake={jest.fn()}
      />,
      'FIL',
    );

    const serialized = collectText();
    expect(serialized).not.toContain('[Demo Test]');
    expect(serialized).not.toContain('SQLite');
    expect(serialized).not.toContain('96%');
    expect(screen.getByText(/Walang naka-install na modelo/i)).toBeTruthy();
    expect(screen.getByText('Papaya')).toBeTruthy();
    expect(screen.getByText('I-save ang scan')).toBeTruthy();
    expect(screen.getByText('Itapon')).toBeTruthy();
    expect(screen.getByText('Kumuha ulit')).toBeTruthy();
    expect(screen.getByText('Tingnan ang Gabay sa Pananim')).toBeTruthy();
    expect(screen.getByText('Simulan ang pagmamasid')).toBeTruthy();
  });

  it('renders photo review view cleanly and handles missing photoUri honestly', async () => {
    const onBackToSummary = jest.fn();
    await renderWithLang(
      <CaptureResultScreen
        photoUri="file:///local-photo.jpg"
        view="photo"
        onBackToSummary={onBackToSummary}
      />,
    );

    expect(screen.getByText('Your photo stays on this device.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Back to summary'));
    expect(onBackToSummary).toHaveBeenCalledTimes(1);

    await renderWithLang(
      <CaptureResultScreen
        photoUri=""
        view="photo"
        onBackToSummary={onBackToSummary}
      />,
    );
    expect(
      screen.getByText('The photo for this scan is on the phone that took it.'),
    ).toBeTruthy();
  });

  it('renders localized Sample badge only when isSample is passed in __DEV__ and never renders [Demo Test]', async () => {
    await renderWithLang(
      <CaptureResultScreen photoUri="file:///local-photo.jpg" isSample />,
    );
    expect(screen.getByText('Sample')).toBeTruthy();
    expect(screen.queryByText(/\[Demo Test\]/)).toBeNull();
  });
});

describe('Task 6: ResultScreen three templates & safety/honesty gates', () => {
  it('renders Disease template with Grad-CAM toggle, severity legend, offline timing notice, draft badge, and safety warning', async () => {
    const onStartMonitoring = jest.fn();
    const onAskAssistant = jest.fn();

    await renderWithLang(
      <ResultScreen
        cropKey="mango"
        diseaseKey="anthracnose"
        severity="moderate"
        lesionPercent={28.5}
        gradCamUri="file:///gradcam.png"
        photoUri="file:///mango.jpg"
        isOnline={false}
        expertReviewStatus="pending"
        onStartMonitoring={onStartMonitoring}
        onAskAssistant={onAskAssistant}
      />,
    );

    const serialized = collectText();
    expect(serialized).not.toContain('96%');
    expect(serialized).not.toContain('Carabao');
    expect(serialized).not.toContain('SCAN-2026-0043');
    expect(serialized).not.toContain('14.17');
    expect(serialized).not.toContain('[Demo Test]');
    expect(serialized).not.toContain('Early Stage');
    expect(serialized).not.toContain('BPI Technical Notes');
    expect(serialized).not.toMatch(EMOJI_PATTERN);
    expect(screen.queryByText(EMOJI_PATTERN)).toBeNull();
    expect(screen.getByTestId('result-hero')).toBeTruthy();

    expect(screen.getByText('Mango')).toBeTruthy();
    expect(screen.getByText(/Anthracnose/i)).toBeTruthy();
    expect(screen.getByText(/28\.5%/)).toBeTruthy();
    expect(screen.getByText(/Lesion Area/i)).toBeTruthy();
    expect(screen.getByText('Moderate')).toBeTruthy();
    expect(screen.getByText('Mild <15%')).toBeTruthy();
    expect(screen.getByText('Moderate 15–40%')).toBeTruthy();
    expect(screen.getByText('Severe >40%')).toBeTruthy();
    expect(screen.getByText(/Grad-CAM/i)).toBeTruthy();
    expect(screen.getByText('Cause')).toBeTruthy();
    expect(screen.getByText('Prevention')).toBeTruthy();
    expect(screen.getByText('Care & Treatment')).toBeTruthy();
    expect(screen.getByText('Timing')).toBeTruthy();
    const timingNotice = screen.getByText(/needs internet/i);
    expect(timingNotice).toBeTruthy();
    expect(StyleSheet.flatten(timingNotice.props.style).textAlign).toBe('justify');
    const safetyNotice = screen.getByText(
      /Decision support only\. Ask a local agricultural officer or extension worker before using chemical treatments\./i,
    );
    expect(safetyNotice).toBeTruthy();
    expect(StyleSheet.flatten(safetyNotice.props.style).textAlign).toBe('justify');
    expect(screen.getByText('Draft · Pending expert review')).toBeTruthy();

    const toggle = screen.getByRole('switch');
    expect(toggle.props.accessibilityState?.checked).toBe(false);
    await fireEvent.press(toggle);
    expect(screen.getByRole('switch').props.accessibilityState?.checked).toBe(true);
    expect(screen.getByTestId('heatmap-layer')).toBeTruthy();

    await fireEvent.press(screen.getByText('Start observation monitoring'));
    expect(onStartMonitoring).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByText('Ask Assistant About this Result'));
    expect(onAskAssistant).toHaveBeenCalledTimes(1);
  });

  it('omits offline timing warning when isOnline is true', async () => {
    await renderWithLang(
      <ResultScreen
        cropKey="mango"
        diseaseKey="anthracnose"
        severity="mild"
        lesionPercent={12}
        isOnline
        onStartMonitoring={jest.fn()}
      />,
    );

    expect(screen.getByText('Mild')).toBeTruthy();
    expect(screen.queryByText(/needs internet/i)).toBeNull();
  });

  it('renders Awareness template without severity, lesion %, Grad-CAM, or chemical treatment', async () => {
    await renderWithLang(
      <ResultScreen
        cropKey="mango"
        diseaseKey="fruit_rot"
        severity="severe"
        lesionPercent={48}
        gradCamUri="file:///should-not-show.png"
        onStartMonitoring={jest.fn()}
      />,
    );

    expect(screen.getByText('Mango')).toBeTruthy();
    expect(screen.getByText(/Fruit Rot/i)).toBeTruthy();
    expect(screen.getByText(/Awareness only/i)).toBeTruthy();
    expect(screen.getByText('Cause')).toBeTruthy();
    expect(screen.getByText('Orchard hygiene & prevention')).toBeTruthy();
    expect(screen.getByText(/extension worker/i)).toBeTruthy();

    expect(screen.queryByText(/Lesion Area/i)).toBeNull();
    expect(screen.queryByText(/Grad-CAM/i)).toBeNull();
    expect(screen.queryByText(/Mild|Moderate|Severe/i)).toBeNull();
    expect(screen.queryByText(/48%/)).toBeNull();
    expect(screen.queryByText('Care & Treatment')).toBeNull();
  });

  it('renders Healthy template with preventive care and monitoring action only', async () => {
    const onStartMonitoring = jest.fn();
    await renderWithLang(
      <ResultScreen
        cropKey="banana"
        diseaseKey="healthy"
        onStartMonitoring={onStartMonitoring}
      />,
    );

    expect(screen.getByText('Banana')).toBeTruthy();
    expect(screen.getByText('No visible disease detected')).toBeTruthy();
    expect(screen.getByText('Prevention')).toBeTruthy();
    expect(screen.queryByText(/Lesion Area/i)).toBeNull();
    expect(screen.queryByText(/Grad-CAM/i)).toBeNull();
    expect(screen.queryByText('Care & Treatment')).toBeNull();

    await fireEvent.press(screen.getByText('Start observation monitoring'));
    expect(onStartMonitoring).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid crop+disease matrix pairs per Table 3.3.6 and stays honest when no model data is given', async () => {
    await renderWithLang(
      <ResultScreen
        cropKey="banana"
        diseaseKey="scab"
        severity="moderate"
        lesionPercent={22}
        onStartMonitoring={jest.fn()}
      />,
    );
    expect(screen.getByText('Result unavailable for this crop')).toBeTruthy();
    expect(screen.queryByText(/Lesion Area/i)).toBeNull();
    expect(screen.queryByText('Care & Treatment')).toBeNull();

    await renderWithLang(
      <ResultScreen onStartMonitoring={jest.fn()} onAskAssistant={jest.fn()} />,
    );
    const serialized = collectText();
    expect(serialized).not.toContain('96%');
    expect(serialized).not.toContain('Carabao');
    expect(serialized).not.toContain('[Demo Test]');
    expect(screen.getByText(/No detection model is installed/i)).toBeTruthy();
  });

  it('supports Filipino localization across Disease, Awareness, and Healthy templates', async () => {
    await renderWithLang(
      <ResultScreen
        cropKey="mango"
        diseaseKey="anthracnose"
        severity="moderate"
        lesionPercent={28.5}
        isOnline={false}
        expertReviewStatus="pending"
        isSample
        onStartMonitoring={jest.fn()}
      />,
      'FIL',
    );
    expect(screen.getByText('Mangga')).toBeTruthy();
    expect(screen.getByText(/Antraknos/i)).toBeTruthy();
    expect(screen.getByText('Katamtaman')).toBeTruthy();
    expect(screen.getByText(/Apektadong Bahagi/i)).toBeTruthy();
    expect(screen.getByText(/Kailangan ng internet para sa gabay sa panahon/i)).toBeTruthy();
    expect(screen.getByText('Draft · Sinusuri ng eksperto')).toBeTruthy();
    expect(screen.getByText('Halimbawa')).toBeTruthy();

    await renderWithLang(
      <ResultScreen cropKey="mango" diseaseKey="stem_end_rot" onStartMonitoring={jest.fn()} />,
      'FIL',
    );
    expect(screen.getByText(/Pagkabulok sa Tangkay/i)).toBeTruthy();
    expect(screen.getByText(/Kaalaman lamang/i)).toBeTruthy();
    expect(screen.queryByText(/Apektadong Bahagi/i)).toBeNull();

    await renderWithLang(
      <ResultScreen cropKey="banana" diseaseKey="healthy" onStartMonitoring={jest.fn()} />,
      'FIL',
    );
    expect(screen.getByText('Saging')).toBeTruthy();
    expect(screen.getByText('Walang nakitang palatandaan ng sakit')).toBeTruthy();
  });

  it('defaults to Draft pending badge when remedy.verified is false and no review prop is passed', async () => {
    await renderWithLang(
      <ResultScreen
        cropKey="mango"
        diseaseKey="anthracnose"
        severity="mild"
        lesionPercent={12}
        remedy={{
          prevention: 'Prune crowded branches.',
          treatment: 'Remove affected leaves.',
          verified: false,
        }}
        onStartMonitoring={jest.fn()}
      />,
    );
    expect(screen.getByText('Draft · Pending expert review')).toBeTruthy();
  });
});
