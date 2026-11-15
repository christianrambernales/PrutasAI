import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as fs from 'fs';
import * as path from 'path';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';

import {
  CROP_DISEASE_MATRIX,
  DISEASE_METADATA,
  FRUIT_CONFIDENCE_THRESHOLD,
  SUPPORTED_CROPS,
  getTemplateForClass,
  isValidClassForCrop,
  type DiseaseClassKey,
} from '../core/config/cropMatrix';
import { countScans } from '../core/db/repositories/scans';
import { seededDb } from '../core/db/testing/scanFixtures';
import type { PhotoStore } from '../core/files/photoStore';
import {
  AppViewport,
  Badge,
  BottomNav,
  Button,
  COLORS,
  ErrorSummary,
  FONTS,
  FormField,
  FruitChip,
  Header,
  IconButton,
  LanguageProvider,
  SEVERITY_TOKENS,
  SegmentedControl,
  SeverityBadge,
  TEXT,
  Tabs,
  Toggle,
  contrastRatio,
  strings,
  type Language,
} from '../ui';
import { STRING_REVIEW_STATUS } from '../ui/i18n/strings';
import {
  EmailConfirmationScreen,
} from '../features/account/EmailConfirmationScreen';
import { ForgotPasswordScreen } from '../features/account/ForgotPasswordScreen';
import { LoginScreen } from '../features/account/LoginScreen';
import { SignUpScreen } from '../features/account/SignUpScreen';
import { CameraCapture } from '../features/capture/CameraCapture';
import { CaptureScreen } from '../features/capture/CaptureScreen';
import { UnsupportedFruitScreen } from '../features/capture/UnsupportedFruitScreen';
import {
  initialScanMachineState,
  transitionScanState,
} from '../features/capture/scanStateMachine';
import { useCaptureRoute, type CaptureRoute } from '../features/capture/useCaptureRoute';
import { ChatScreen } from '../features/chat/ChatScreen';
import { ClimateScreen } from '../features/climate/ClimateScreen';
import { HistoryScreen } from '../features/history/HistoryScreen';
import { matchesFilter, useHistoryFilters } from '../features/history/useHistoryFilters';
import { HomeScreen } from '../features/home/HomeScreen';
import { ModelStatusView } from '../features/modelStatus/ModelStatusView';
import { MonitoringListScreen } from '../features/monitoring/MonitoringListScreen';
import { MonitoringScreen } from '../features/monitoring/MonitoringScreen';
import { RecordsScreen } from '../features/records/RecordsScreen';
import { CaptureResultScreen } from '../features/result/CaptureResultScreen';
import { ResultScreen } from '../features/result/ResultScreen';
import { PrivacyScreen } from '../features/settings/PrivacyScreen';
import { TrashScreen } from '../features/trash/TrashScreen';
import { VarietyInfoScreen } from '../features/varietyInfo/VarietyInfoScreen';
import type { ScanGroup, ScanSummary } from '../features/viewModels';

const noop = () => {};

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'testing' || entry.name === 'node_modules') {
        continue;
      }
      results.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

class InMemoryPhotoStore implements PhotoStore {
  public owned = new Set<string>();
  copyToOwned = jest.fn(async (uri: string) => {
    const ownedUri = `file:///owned/${uri.split('/').pop()}`;
    this.owned.add(ownedUri);
    return ownedUri;
  });
  deleteOwned = jest.fn(async (uri: string) => {
    this.owned.delete(uri);
  });
  cleanupOrphans = jest.fn(async () => 0);
}

describe('Section 10 Acceptance Suite (Tests 1-12)', () => {
  // 1. No-model honesty across Capture / Result / CaptureResult
  describe('Test 1: No-model honesty & explicit Save vs Discard', () => {
    it('renders zero fabricated percentages, varieties, fake IDs, coordinates, or [Demo Test] on CaptureResultScreen and ResultScreen', async () => {
      await render(
        <LanguageProvider language="EN">
          <CaptureResultScreen
            photoUri="file:///fruit.jpg"
            onSave={jest.fn()}
            onDiscard={jest.fn()}
            onRetake={jest.fn()}
            onBrowseKnowledge={jest.fn()}
            onStartMonitoring={jest.fn()}
          />
        </LanguageProvider>,
      );

      const serializedCapture = JSON.stringify(screen.toJSON());
      for (const forbidden of ['96%', 'Carabao', 'SCAN-2026-0043', '14.17', '[Demo Test]']) {
        expect(serializedCapture).not.toContain(forbidden);
      }
      expect(screen.getByTestId('no-model-card')).toBeTruthy();

      await render(
        <LanguageProvider language="EN">
          <ResultScreen
            cropKey={null}
            diseaseKey={null}
            onStartMonitoring={jest.fn()}
            onBrowseKnowledge={jest.fn()}
          />
        </LanguageProvider>,
      );
      const serializedResult = JSON.stringify(screen.toJSON());
      for (const forbidden of ['96%', 'Carabao', 'SCAN-2026-0043', '14.17', '[Demo Test]']) {
        expect(serializedResult).not.toContain(forbidden);
      }
      expect(screen.getByTestId('result-no-model-screen')).toBeTruthy();
    });

    it('stages photo on capture with 0 DB rows, discards cleanly with 0 DB rows, and inserts 1 row only on Save', async () => {
      const db = seededDb();
      const photoStore = new InMemoryPhotoStore();
      const replace = jest.fn();
      let routeRef!: CaptureRoute;

      function CaptureHarness() {
        routeRef = useCaptureRoute({
          db,
          photoStore,
          savedLocation: null,
          bumpData: jest.fn(),
          replace,
          notify: jest.fn(),
          canRunInference: false,
        });
        return (
          <LanguageProvider language="EN">
            <CameraCapture
              onClose={jest.fn()}
              onCaptured={routeRef.onCaptured}
              scanState={routeRef.scanState}
              onSaveScan={async () => {
                await routeRef.saveScan();
              }}
              onDiscardScan={routeRef.discardScan}
              onSelectManualFruit={routeRef.selectManualFruit}
              onRetake={routeRef.retake}
            />
          </LanguageProvider>
        );
      }

      await render(<CaptureHarness />);

      await act(async () => {
        await routeRef.onCaptured('file:///camera-shot.jpg');
      });

      expect(countScans(db)).toBe(0);
      expect(routeRef.scanState.phase).toBe('no-model');
      expect(screen.getByTestId('staged-review-screen')).toBeTruthy();
      expect(screen.getByTestId('save-scan-button')).toBeTruthy();
      expect(screen.getByTestId('discard-scan-button')).toBeTruthy();

      await fireEvent.press(screen.getByTestId('discard-scan-button'));
      expect(countScans(db)).toBe(0);
      expect(photoStore.deleteOwned).toHaveBeenCalledWith('file:///owned/camera-shot.jpg');

      await act(async () => {
        await routeRef.onCaptured('file:///camera-shot-2.jpg');
      });
      expect(countScans(db)).toBe(0);
      await fireEvent.press(screen.getByTestId('save-scan-button'));
      expect(countScans(db)).toBe(1);
    });
  });

  // 2. Table 3.3.6 CROP_DISEASE_MATRIX & template routing
  describe('Test 2: Table 3.3.6 matrix & template routing', () => {
    it('enforces exact Table 3.3.6 classes and routes disease, awareness, healthy, and invalid pairs', async () => {
      expect(CROP_DISEASE_MATRIX).toEqual({
        mango: ['anthracnose', 'scab', 'fruit_rot', 'stem_end_rot', 'healthy'],
        banana: ['anthracnose', 'fruit_rot', 'healthy'],
        papaya: ['anthracnose', 'black_spot', 'ring_spot', 'healthy'],
      });

      expect(isValidClassForCrop('banana', 'sigatoka')).toBe(false);
      expect(isValidClassForCrop('banana', 'ring_spot')).toBe(false);
      expect(isValidClassForCrop('banana', 'scab')).toBe(false);
      expect(isValidClassForCrop('papaya', 'fruit_rot')).toBe(false);
      expect(isValidClassForCrop('mango', 'black_spot')).toBe(false);

      // Disease template
      await render(
        <LanguageProvider language="EN">
          <ResultScreen
            cropKey="papaya"
            diseaseKey="black_spot"
            severity="mild"
            lesionPercent={12.0}
            photoUri="file:///papaya.jpg"
            isOnline
            onStartMonitoring={noop}
          />
        </LanguageProvider>,
      );
      expect(screen.getByTestId('result-disease-screen')).toBeTruthy();
      expect(screen.getByTestId('severity-badge')).toBeTruthy();
      expect(screen.getByTestId('heatmap-overlay')).toBeTruthy();

      // Awareness template: NO severity, NO treatment, NO Grad-CAM
      await render(
        <LanguageProvider language="EN">
          <ResultScreen
            cropKey="mango"
            diseaseKey="stem_end_rot"
            photoUri="file:///mango.jpg"
            onStartMonitoring={noop}
          />
        </LanguageProvider>,
      );
      expect(screen.getByTestId('result-awareness-screen')).toBeTruthy();
      expect(screen.queryByTestId('severity-badge')).toBeNull();
      expect(screen.queryByTestId('heatmap-overlay')).toBeNull();
      expect(screen.queryByText(/Care & Treatment/i)).toBeNull();

      // Healthy template
      await render(
        <LanguageProvider language="EN">
          <ResultScreen cropKey="banana" diseaseKey="healthy" onStartMonitoring={noop} />
        </LanguageProvider>,
      );
      expect(screen.getByTestId('result-healthy-screen')).toBeTruthy();
      expect(screen.queryByTestId('severity-badge')).toBeNull();

      // Invalid crop+disease pair rejected by UI
      await render(
        <LanguageProvider language="EN">
          <ResultScreen cropKey="banana" diseaseKey="scab" onRetake={noop} />
        </LanguageProvider>,
      );
      expect(screen.getByTestId('result-unsupported-screen')).toBeTruthy();
      expect(screen.getByTestId('result-unsupported-card')).toBeTruthy();

      // Exhaustive matrix routing check
      for (const crop of SUPPORTED_CROPS) {
        for (const cls of Object.keys(DISEASE_METADATA) as DiseaseClassKey[]) {
          const expected = CROP_DISEASE_MATRIX[crop].includes(cls)
            ? DISEASE_METADATA[cls].template
            : null;
          expect(getTemplateForClass(crop, cls)).toBe(expected);
        }
      }
    });
  });

  // 3. Unsupported fruit flow at 0.85 threshold & distance gating
  describe('Test 3: Unsupported fruit flow (0.85 threshold) & distance gating', () => {
    it('routes below 0.85 confidence or unsupported crop to unsupported-fruit with banana/mango/papaya only', async () => {
      expect(FRUIT_CONFIDENCE_THRESHOLD).toBe(0.85);

      const detecting = {
        ...initialScanMachineState(),
        phase: 'detecting' as const,
        stagedUri: 'file:///fruit.jpg',
      };

      const lowConf = transitionScanState(detecting, {
        type: 'DETECTION_COMPLETE',
        fruit: 'mango',
        fruitConfidence: 0.84,
        confidenceThreshold: FRUIT_CONFIDENCE_THRESHOLD,
        diseaseClass: 'anthracnose',
      });
      expect(lowConf.phase).toBe('unsupported-fruit');

      const unknownCrop = transitionScanState(detecting, {
        type: 'DETECTION_COMPLETE',
        fruit: 'orange',
        fruitConfidence: 0.99,
        confidenceThreshold: FRUIT_CONFIDENCE_THRESHOLD,
      });
      expect(unknownCrop.phase).toBe('unsupported-fruit');

      const accepted = transitionScanState(detecting, {
        type: 'DETECTION_COMPLETE',
        fruit: 'mango',
        fruitConfidence: 0.85,
        confidenceThreshold: FRUIT_CONFIDENCE_THRESHOLD,
        diseaseClass: 'anthracnose',
      });
      expect(accepted.phase).toBe('result-disease');

      const onRetake = jest.fn();
      const onSelectFruit = jest.fn();
      await render(
        <LanguageProvider language="EN">
          <UnsupportedFruitScreen
            photoUri="file:///fruit.jpg"
            onRetake={onRetake}
            onSelectFruit={onSelectFruit}
          />
        </LanguageProvider>,
      );

      expect(screen.getByTestId('unsupported-retake-button')).toBeTruthy();
      expect(screen.getByTestId('manual-crop-banana')).toBeTruthy();
      expect(screen.getByTestId('manual-crop-mango')).toBeTruthy();
      expect(screen.getByTestId('manual-crop-papaya')).toBeTruthy();
      const serialized = JSON.stringify(screen.toJSON());
      for (const variety of ['Carabao', 'Lakatan', 'Saba', 'Red Lady', 'Solo']) {
        expect(serialized).not.toContain(variety);
      }

      await fireEvent.press(screen.getByTestId('manual-crop-papaya'));
      expect(onSelectFruit).toHaveBeenCalledWith('papaya');
    });

    it('disables shutter capture when distanceStatus is too-close or too-far and enables at optimal', async () => {
      const onCapture = jest.fn();
      const { rerender } = await render(
        <LanguageProvider language="EN">
          <CaptureScreen
            onClose={noop}
            onCapture={onCapture}
            distanceStatus="too-close"
          />
        </LanguageProvider>,
      );

      const shutterTooClose = screen.getByRole('button', { name: 'Take photo' });
      expect(shutterTooClose.props.accessibilityState?.disabled).toBe(true);
      await fireEvent.press(shutterTooClose);
      expect(onCapture).not.toHaveBeenCalled();

      await rerender(
        <LanguageProvider language="EN">
          <CaptureScreen
            onClose={noop}
            onCapture={onCapture}
            distanceStatus="too-far"
          />
        </LanguageProvider>,
      );
      const shutterTooFar = screen.getByRole('button', { name: 'Take photo' });
      expect(shutterTooFar.props.accessibilityState?.disabled).toBe(true);

      await rerender(
        <LanguageProvider language="EN">
          <CaptureScreen
            onClose={noop}
            onCapture={onCapture}
            distanceStatus="optimal"
          />
        </LanguageProvider>,
      );
      const shutterOptimal = screen.getByRole('button', { name: 'Take photo' });
      expect(shutterOptimal.props.accessibilityState?.disabled).toBe(false);
      await fireEvent.press(shutterOptimal);
      expect(onCapture).toHaveBeenCalledTimes(1);
    });
  });

  // 4. WCAG AA contrast verification
  describe('Test 4: WCAG AA contrast verification', () => {
    it('meets >= 4.5:1 text contrast and >= 3.0:1 UI/focus contrast across palette and badges', async () => {
      const textPairs: Array<[string, string, string]> = [
        ['primary text on surface', COLORS.text, COLORS.surface],
        ['secondary text on surface', COLORS.textSecondary, COLORS.surface],
        ['light text on surface', COLORS.textLight, COLORS.surface],
        ['primary text on background', COLORS.text, COLORS.background],
        ['secondary text on background', COLORS.textSecondary, COLORS.background],
        ['surface text on primary', COLORS.surface, COLORS.primary],
        ['surface text on accent', COLORS.surface, COLORS.accent],
        ['surface text on error', COLORS.surface, COLORS.error],
        ['warning text on warning surface', COLORS.warningText, COLORS.warningSurface],
        ['info text on info surface', COLORS.info, COLORS.infoSurface],
      ];

      for (const [_name, fg, bg] of textPairs) {
        expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
      }

      for (const level of Object.keys(SEVERITY_TOKENS) as Array<keyof typeof SEVERITY_TOKENS>) {
        const token = SEVERITY_TOKENS[level];
        expect(contrastRatio(token.fg, token.bg)).toBeGreaterThanOrEqual(4.5);
      }

      // Non-text UI borders & focus ring >= 3.0:1
      expect(contrastRatio(COLORS.focus, COLORS.surface)).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(COLORS.focus, COLORS.background)).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(COLORS.borderStrong, COLORS.surface)).toBeGreaterThanOrEqual(3.0);

      // Rendered Badge variants never pair white text on pale backgrounds
      await render(
        <>
          <Badge label="Mild" variant="mild" testID="b-mild" />
          <Badge label="Moderate" variant="moderate" testID="b-mod" />
          <Badge label="Severe" variant="severe" testID="b-sev" />
          <Badge label="Healthy" variant="healthy" testID="b-hea" />
          <Badge label="Awareness" variant="awareness" testID="b-awa" />
          <Badge label="Sample" variant="sample" testID="b-sam" />
        </>,
      );

      const badgeLabels: Record<string, string> = {
        'b-mild': 'Mild',
        'b-mod': 'Moderate',
        'b-sev': 'Severe',
        'b-hea': 'Healthy',
        'b-awa': 'Awareness',
        'b-sam': 'Sample',
      };
      for (const [id, text] of Object.entries(badgeLabels)) {
        const badge = screen.getByTestId(id);
        const pillStyle = StyleSheet.flatten(badge.props.style);
        const labelNode = within(badge).getByText(text);
        const labelStyle = StyleSheet.flatten(labelNode.props.style);
        expect(labelStyle.color).not.toBe('#FFFFFF');
        expect(labelStyle.color).not.toBe('#ffffff');
        expect(contrastRatio(String(labelStyle.color), String(pillStyle.backgroundColor))).toBeGreaterThanOrEqual(4.5);
      }
    });
  });

  // 5. >= 48x48dp touch targets across primary controls
  describe('Test 5: >= 48x48dp touch targets across primary controls', () => {
    it('enforces >= 48dp touch targets on Button, IconButton, FruitChip, SegmentedControl, BottomNav, ChatScreen, HistoryScreen, and UnsupportedFruitScreen', async () => {
      await render(
        <LanguageProvider language="EN">
          <View>
            <Button label="Save scan" onPress={noop} testID="btn-primary" />
            <IconButton icon="refresh" accessibilityLabel="Refresh" onPress={noop} testID="icon-btn" />
            <FruitChip crop="mango" confidencePct={null} onChangeCrop={noop} />
            <SegmentedControl
              options={[
                { value: 'history', label: 'History' },
                { value: 'monitoring', label: 'Monitoring' },
              ]}
              value="history"
              onChange={noop}
            />
            <BottomNav active="home" onSelect={noop} onScan={noop} />
          </View>
        </LanguageProvider>,
      );

      const btnStyle = StyleSheet.flatten(screen.getByTestId('btn-primary').props.style);
      expect(btnStyle.minHeight).toBeGreaterThanOrEqual(48);

      const iconBtnStyle = StyleSheet.flatten(screen.getByTestId('icon-btn').props.style);
      expect(iconBtnStyle.minWidth).toBeGreaterThanOrEqual(48);
      expect(iconBtnStyle.minHeight).toBeGreaterThanOrEqual(48);

      const changeCropBtn = screen.getByRole('button', { name: 'Not right? Change' });
      const changeCropStyle = StyleSheet.flatten(changeCropBtn.props.style);
      expect(changeCropStyle.minWidth).toBeGreaterThanOrEqual(48);
      expect(changeCropStyle.minHeight).toBeGreaterThanOrEqual(48);

      const segBtn = screen.getByRole('button', { name: 'Monitoring' });
      const segStyle = StyleSheet.flatten(segBtn.props.style);
      expect(segStyle.minWidth).toBeGreaterThanOrEqual(48);
      expect(segStyle.minHeight).toBeGreaterThanOrEqual(48);

      for (const tab of screen.getAllByRole('tab')) {
        const tabStyle = StyleSheet.flatten(tab.props.style);
        expect(tabStyle.minHeight).toBeGreaterThanOrEqual(48);
      }
      const centerScan = screen.getByRole('button', { name: 'Scan a fruit' });
      expect(StyleSheet.flatten(centerScan.props.style).minHeight).toBeGreaterThanOrEqual(48);

      await render(
        <LanguageProvider language="EN">
          <ChatScreen
            messages={[]}
            suggestions={['How to prevent anthracnose?']}
            curatedWording
            draft="Mango question"
            onChangeDraft={noop}
            onSend={noop}
            onSuggestion={noop}
          />
        </LanguageProvider>,
      );
      const sendStyle = StyleSheet.flatten(screen.getByRole('button', { name: 'Send' }).props.style);
      expect(sendStyle.minWidth).toBeGreaterThanOrEqual(48);
      expect(sendStyle.minHeight).toBeGreaterThanOrEqual(48);

      await render(
        <LanguageProvider language="EN">
          <HistoryScreen
            groups={[]}
            filters={[]}
            activeFilterKey="All"
            totalLabel="0 scans"
            query=""
            onChangeQuery={noop}
            onFilter={noop}
            onOpenScan={noop}
          />
        </LanguageProvider>,
      );
      for (const chip of screen.getAllByRole('tab')) {
        expect(StyleSheet.flatten(chip.props.style).minHeight).toBeGreaterThanOrEqual(48);
      }

      await render(
        <LanguageProvider language="EN">
          <UnsupportedFruitScreen onRetake={noop} onSelectFruit={noop} />
        </LanguageProvider>,
      );
      const retakeStyle = StyleSheet.flatten(screen.getByTestId('unsupported-retake-button').props.style);
      expect(retakeStyle.minHeight).toBeGreaterThanOrEqual(48);
      for (const crop of SUPPORTED_CROPS) {
        const cropStyle = StyleSheet.flatten(screen.getByTestId(`manual-crop-${crop}`).props.style);
        expect(cropStyle.minWidth).toBeGreaterThanOrEqual(48);
        expect(cropStyle.minHeight).toBeGreaterThanOrEqual(48);
      }
    });
  });

  // 6. Accessibility roles & labels + zero Alert.alert / window.alert
  describe('Test 6: Accessibility roles, non-color indicators, and zero Alert.alert/window.alert', () => {
    it('sets header, button, tab, alert, search, and switch roles with Icon + color + text indicators and zero native alerts', async () => {
      await render(
        <LanguageProvider language="EN">
          <View>
            <Header title="Records" onBack={noop} />
            <Button label="Save" onPress={noop} />
            <Tabs
              items={[
                { key: 'a', label: 'Tab A' },
                { key: 'b', label: 'Tab B' },
              ]}
              activeKey="a"
              onChange={noop}
            />
            <ErrorSummary errors={['Invalid email']} />
            <Toggle on accessibilityLabel="Location access" onPress={noop} />
            <SeverityBadge severity="severe" percent={48.0} />
          </View>
        </LanguageProvider>,
      );

      expect(screen.getByRole('header').props.children).toBe('Records');
      expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy();
      expect(screen.getByRole('tab', { name: 'Tab A' }).props.accessibilityState.selected).toBe(true);
      expect(screen.getByRole('alert')).toBeTruthy();
      const sw = screen.getByRole('switch', { name: 'Location access' });
      expect(sw.props.accessibilityState.checked).toBe(true);
      expect(screen.getByText('Severe')).toBeTruthy();
      expect(screen.getByText(/48\.0%/)).toBeTruthy();

      await render(
        <LanguageProvider language="EN">
          <HistoryScreen
            groups={[]}
            filters={[]}
            activeFilterKey="All"
            totalLabel="0 scans"
            query=""
            onChangeQuery={noop}
            onFilter={noop}
            onOpenScan={noop}
          />
        </LanguageProvider>,
      );
      expect(screen.getByRole('search')).toBeTruthy();

      // Static source check: zero Alert.alert or window.alert calls in app/src/
      const srcFiles = collectSourceFiles(path.resolve(__dirname, '..'));
      for (const file of srcFiles) {
        const raw = fs.readFileSync(file, 'utf8');
        // Strip single-line and block comments before checking executable calls
        const codeOnly = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
        expect(codeOnly).not.toMatch(/\bAlert\.alert\s*\(/);
        expect(codeOnly).not.toMatch(/\bwindow\.alert\s*\(/);
      }
    });
  });

  // 7. Keyboard focus indicators
  describe('Test 7: Keyboard focus indicators (COLORS.focus)', () => {
    it('applies and clears COLORS.focus border on focus/blur across interactive UI controls', async () => {
      await render(
        <LanguageProvider language="EN">
          <View>
            <Button label="Continue" onPress={noop} testID="focus-btn" />
            <IconButton icon="info" accessibilityLabel="Details" onPress={noop} testID="focus-icon" />
            <SegmentedControl options={['One', 'Two']} value="One" onChange={noop} />
            <Toggle on={false} accessibilityLabel="Switch" onPress={noop} />
            <FormField label="Email" value="" onChangeText={noop} testID="focus-input" />
            <FruitChip crop="mango" confidencePct={null} onChangeCrop={noop} />
            <Tabs
              items={[
                { key: 'a', label: 'Tab A' },
                { key: 'b', label: 'Tab B' },
              ]}
              activeKey="a"
              onChange={noop}
            />
          </View>
        </LanguageProvider>,
      );

      const btn = screen.getByTestId('focus-btn');
      await fireEvent(btn, 'focus');
      expect(StyleSheet.flatten(btn.props.style).borderColor).toBe(COLORS.focus);
      await fireEvent(btn, 'blur');
      expect(StyleSheet.flatten(btn.props.style).borderColor).not.toBe(COLORS.focus);

      const iconBtn = screen.getByTestId('focus-icon');
      await fireEvent(iconBtn, 'focus');
      expect(StyleSheet.flatten(iconBtn.props.style).borderColor).toBe(COLORS.focus);
      await fireEvent(iconBtn, 'blur');
      expect(StyleSheet.flatten(iconBtn.props.style).borderColor).not.toBe(COLORS.focus);

      const segOption = screen.getByRole('button', { name: 'Two' });
      await fireEvent(segOption, 'focus');
      expect(StyleSheet.flatten(segOption.props.style).borderColor).toBe(COLORS.focus);
      await fireEvent(segOption, 'blur');
      expect(StyleSheet.flatten(segOption.props.style).borderColor).not.toBe(COLORS.focus);

      const sw = screen.getByRole('switch', { name: 'Switch' });
      await fireEvent(sw, 'focus');
      expect(StyleSheet.flatten(sw.props.style).borderColor).toBe(COLORS.focus);
      await fireEvent(sw, 'blur');
      expect(StyleSheet.flatten(sw.props.style).borderColor).not.toBe(COLORS.focus);

      const formInput = screen.getByTestId('focus-input');
      await fireEvent(formInput, 'focus');
      expect(StyleSheet.flatten(formInput.parent?.props.style).borderColor).toBe(COLORS.focus);
      await fireEvent(formInput, 'blur');
      expect(StyleSheet.flatten(formInput.parent?.props.style).borderColor).not.toBe(COLORS.focus);

      const changeCropBtn = screen.getByRole('button', { name: 'Not right? Change' });
      await fireEvent(changeCropBtn, 'focus');
      expect(StyleSheet.flatten(changeCropBtn.props.style).borderColor).toBe(COLORS.focus);
      await fireEvent(changeCropBtn, 'blur');
      expect(StyleSheet.flatten(changeCropBtn.props.style).borderColor).not.toBe(COLORS.focus);

      const tabB = screen.getByRole('tab', { name: 'Tab B' });
      await fireEvent(tabB, 'focus');
      expect(StyleSheet.flatten(tabB.props.style).borderColor).toBe(COLORS.focus);
      await fireEvent(tabB, 'blur');
      expect(StyleSheet.flatten(tabB.props.style).borderColor).not.toBe(COLORS.focus);
    });
  });

  // 8. EN/FIL language parity on rendered screens & dictionary
  describe('Test 8: EN/FIL language parity & zero em-dash / code-switching', () => {
    it('maintains complete EN/FIL parity without em-dashes or code-switching and supports localized Header & History filter', async () => {
      const en = strings('EN');
      const fil = strings('FIL');

      for (const [key, val] of Object.entries(en)) {
        expect(STRING_REVIEW_STATUS[key as keyof typeof en]).toBeDefined();
        if (typeof val === 'string') {
          expect(val).not.toContain('\u2014');
        }
      }
      for (const val of Object.values(fil)) {
        if (typeof val === 'string') {
          expect(val).not.toContain('\u2014');
          expect(val).not.toMatch(/\((Recent Activity|Start Monitoring|Sample Scenario|Moderate|Tentative Indication)\)/i);
        }
      }

      // Header uses localized goBack
      const { rerender } = await render(
        <LanguageProvider language="EN">
          <Header title="About PrutasAI" onBack={noop} />
        </LanguageProvider>,
      );
      expect(screen.getByLabelText(en.goBack)).toBeTruthy();

      await rerender(
        <LanguageProvider language="FIL">
          <Header title="Tungkol sa PrutasAI" onBack={noop} />
        </LanguageProvider>,
      );
      expect(screen.getByLabelText(fil.goBack)).toBeTruthy();

      // History crop filter works identically in EN and FIL
      const mangoScan: ScanSummary = {
        id: 'scan-mango',
        fruitKey: 'mango',
        fruitNameEn: 'Mango',
        fruitNameFil: 'Mangga',
        emoji: '🥭',
        title: 'Mangga',
        status: 'undetermined',
        detail: 'No model',
        timeLabel: 'Today',
      };
      const bananaScan: ScanSummary = {
        id: 'scan-banana',
        fruitKey: 'banana',
        fruitNameEn: 'Banana',
        fruitNameFil: 'Saging',
        emoji: '🍌',
        title: 'Saging',
        status: 'healthy',
        detail: 'Healthy',
        timeLabel: 'Today',
      };

      expect(matchesFilter(mangoScan, 'Mango')).toBe(true);
      expect(matchesFilter(bananaScan, 'Mango')).toBe(false);
      expect(matchesFilter(bananaScan, 'Banana')).toBe(true);

      function FilterParityHarness({ lang }: { lang: Language }) {
        const [activeKey, setActiveKey] = useState('All');
        const dict = strings(lang);
        const groups: ScanGroup[] = [{ label: dict.historyGroupToday, scans: [mangoScan, bananaScan] }];
        const { filters, visibleGroups } = useHistoryFilters({
          scanGroups: groups,
          allScans: [mangoScan, bananaScan],
          historyFilter: activeKey,
          historyQuery: null,
          t: dict,
        });
        return (
          <LanguageProvider language={lang}>
            <HistoryScreen
              groups={visibleGroups}
              filters={filters}
              activeFilterKey={activeKey}
              totalLabel=""
              query={null}
              onChangeQuery={noop}
              onFilter={setActiveKey}
              onOpenScan={noop}
            />
          </LanguageProvider>
        );
      }

      const historyRender = await render(<FilterParityHarness lang="EN" />);
      await fireEvent.press(screen.getByRole('tab', { name: /Banana/i }));
      expect(screen.getByText('Banana')).toBeTruthy();
      expect(screen.queryByText('Mango')).toBeNull();

      await historyRender.rerender(<FilterParityHarness lang="FIL" />);
      await fireEvent.press(screen.getByRole('tab', { name: /Mangga/i }));
      expect(screen.getByText('Mangga')).toBeTruthy();
      expect(screen.queryByText('Saging')).toBeNull();
    });
  });

  // 9. Input retention across password visibility and language toggles
  describe('Test 9: Input retention across password visibility & language toggles', () => {
    it('retains typed values on LoginScreen, SignUpScreen (without role picker), ForgotPasswordScreen, and EmailConfirmationScreen', async () => {
      const { rerender } = await render(
        <LanguageProvider language="EN">
          <LoginScreen
            busy={false}
            error={null}
            onSignIn={noop}
            onForgotPassword={noop}
            onCreateAccount={noop}
            onContinueOffline={noop}
          />
        </LanguageProvider>,
      );

      await fireEvent.changeText(screen.getByTestId('login-email-input'), 'farmer@cavite.ph');
      await fireEvent.changeText(screen.getByTestId('login-password-input'), 'harvest-pass-1');

      await fireEvent.press(screen.getByRole('button', { name: 'Show password' }));
      expect(screen.getByTestId('login-password-input').props.secureTextEntry).toBe(false);
      expect(screen.getByTestId('login-password-input').props.value).toBe('harvest-pass-1');

      await rerender(
        <LanguageProvider language="FIL">
          <LoginScreen
            busy={false}
            error={null}
            onSignIn={noop}
            onForgotPassword={noop}
            onCreateAccount={noop}
            onContinueOffline={noop}
          />
        </LanguageProvider>,
      );
      expect(screen.getByTestId('login-email-input').props.value).toBe('farmer@cavite.ph');
      expect(screen.getByTestId('login-password-input').props.value).toBe('harvest-pass-1');

      // SignUpScreen: no role selection + retains all fields across toggles
      const signUpTree = await render(
        <LanguageProvider language="EN">
          <SignUpScreen
            busy={false}
            error={null}
            onSignUp={noop}
            onGoToSignIn={noop}
          />
        </LanguageProvider>,
      );
      const signUpText = JSON.stringify(screen.toJSON());
      expect(signUpText).not.toMatch(/select role|agriculturist|choose your role/i);

      await fireEvent.changeText(screen.getByTestId('signup-email-input'), 'new@cavite.ph');
      await fireEvent.changeText(screen.getByTestId('signup-password-input'), 'strong-pass-8');
      await fireEvent.changeText(screen.getByTestId('signup-confirm-password-input'), 'strong-pass-8');

      await fireEvent.press(screen.getAllByRole('button', { name: 'Show password' })[0]);
      await signUpTree.rerender(
        <LanguageProvider language="FIL">
          <SignUpScreen
            busy={false}
            error={null}
            onSignUp={noop}
            onGoToSignIn={noop}
          />
        </LanguageProvider>,
      );
      expect(screen.getByTestId('signup-email-input').props.value).toBe('new@cavite.ph');
      expect(screen.getByTestId('signup-password-input').props.value).toBe('strong-pass-8');
      expect(screen.getByTestId('signup-confirm-password-input').props.value).toBe('strong-pass-8');

      // ForgotPasswordScreen: non-enumerating wording + retains email across language toggle
      const forgotTree = await render(
        <LanguageProvider language="EN">
          <ForgotPasswordScreen
            busy={false}
            error={null}
            message={strings('EN').resetEmailSent}
            onSubmit={noop}
            onBack={noop}
          />
        </LanguageProvider>,
      );
      expect(screen.getAllByText(/If an account exists/i).length).toBeGreaterThanOrEqual(1);
      const emailField = screen.getByLabelText('Email');
      await fireEvent.changeText(emailField, 'reset@cavite.ph');
      await forgotTree.rerender(
        <LanguageProvider language="FIL">
          <ForgotPasswordScreen
            busy={false}
            error={null}
            message={strings('FIL').resetEmailSent}
            onSubmit={noop}
            onBack={noop}
          />
        </LanguageProvider>,
      );
      expect(screen.getByLabelText('Email').props.value).toBe('reset@cavite.ph');
      expect(screen.getAllByText(/Kung may akawnt/i).length).toBeGreaterThanOrEqual(1);

      // EmailConfirmationScreen
      await render(
        <LanguageProvider language="EN">
          <EmailConfirmationScreen
            email="new@cavite.ph"
            busy={false}
            error={null}
            message={null}
            onResend={noop}
            onContinueOffline={noop}
            onBackToSignIn={noop}
          />
        </LanguageProvider>,
      );
      expect(screen.getByText('new@cavite.ph')).toBeTruthy();
    });
  });

  // 10. Offline / airplane mode fallbacks
  describe('Test 10: Offline / airplane mode fallbacks', () => {
    it('shows offline mode badge in ChatScreen, Updated cached timestamp on ClimateScreen, and offline spray-timing notice on ResultScreen', async () => {
      await render(
        <LanguageProvider language="EN">
          <ChatScreen
            messages={[]}
            suggestions={[]}
            curatedWording
            draft=""
            onChangeDraft={noop}
            onSend={noop}
            onSuggestion={noop}
          />
        </LanguageProvider>,
      );
      expect(screen.getByTestId('chat-mode-badge')).toBeTruthy();
      expect(screen.getByText('Offline: stored remedies')).toBeTruthy();

      await render(
        <LanguageProvider language="EN">
          <ClimateScreen
            climate={{
              place: 'Silang, Cavite',
              coordsLabel: '14.23, 120.97',
              freshness: 'cached',
              freshnessLabel: 'Cached',
              temperatureC: 28,
              condition: 'Partly cloudy',
              feelsLikeLabel: 'Feels like 30°C',
              humidityPct: 78,
              rainTodayMm: 4,
              elevationM: 310,
              fetchedAt: Date.UTC(2026, 9, 10, 6, 30),
            }}
            normals={{
              monthlyRainMm: [40, 30, 40, 60, 160, 240, 310, 290, 250, 180, 120, 70],
              annualRainMm: 1790,
              meanTemperatureC: 27.5,
              fetchedLabel: 'Oct 10',
            }}
            status="ready"
            hasLocation
            selectedFruitKey="mango"
            onSelectFruit={noop}
            onChangeLocation={noop}
          />
        </LanguageProvider>,
      );
      expect(screen.getByText(/Updated /i)).toBeTruthy();
      expect(screen.getAllByText(/Open-Meteo/i).length).toBeGreaterThanOrEqual(1);

      await render(
        <LanguageProvider language="EN">
          <ResultScreen
            cropKey="mango"
            diseaseKey="anthracnose"
            severity="moderate"
            lesionPercent={22.4}
            isOnline={false}
            onStartMonitoring={noop}
          />
        </LanguageProvider>,
      );
      expect(screen.getByTestId('offline-timing-notice')).toBeTruthy();
      expect(screen.getByText(/needs internet/i)).toBeTruthy();
    });
  });

  // 11. 200% font scale behavior
  describe('Test 11: 200% font scale behavior', () => {
    it('forbids allowFontScaling={false} across app/src and wraps Header and primary controls without single-line truncation', async () => {
      const srcFiles = collectSourceFiles(path.resolve(__dirname, '..'));
      for (const file of srcFiles) {
        const raw = fs.readFileSync(file, 'utf8');
        expect(raw).not.toMatch(/allowFontScaling=\{false\}/);
      }

      // Typography floors from Section 6.4
      expect(FONTS.sizes.body).toBeGreaterThanOrEqual(16);
      expect(FONTS.sizes.secondary).toBeGreaterThanOrEqual(14);
      expect(FONTS.sizes.badge).toBeGreaterThanOrEqual(12);
      expect(TEXT.body.fontSize).toBe(16);

      await render(
        <LanguageProvider language="FIL">
          <View style={{ width: 360 }}>
            <Header title="Pagsubaybay sa Paggaling ng Prutas" onBack={noop} />
            <Button
              label="Simulan ang Pagsubaybay sa Araw 1 hanggang 10"
              onPress={noop}
              fullWidth
              testID="scale-btn"
            />
            <SeverityBadge severity="moderate" percent={28.5} />
          </View>
        </LanguageProvider>,
      );

      const headerTitle = screen.getByRole('header');
      expect(headerTitle.props.allowFontScaling).not.toBe(false);
      expect(headerTitle.props.numberOfLines).toBeUndefined();

      const btnText = within(screen.getByTestId('scale-btn')).getByText('Simulan ang Pagsubaybay sa Araw 1 hanggang 10');
      expect(btnText.props.allowFontScaling).not.toBe(false);
      expect(btnText.props.numberOfLines).toBeUndefined();
    });
  });

  // 12. 360dp narrow viewport width rendering + Records / Trash / VarietyInfo / Privacy / About
  describe('Test 12: 360dp narrow viewport rendering & redesigned feature screens', () => {
    it('renders RecordsScreen, TrashScreen, VarietyInfoScreen, PrivacyScreen, ModelStatusView, HomeScreen, MonitoringListScreen, and MonitoringScreen cleanly at 360dp width', async () => {
      // AppViewport constrains web width cleanly
      await render(
        <AppViewport>
          <Text>Mobile layout</Text>
        </AppViewport>,
      );
      expect(screen.getByTestId('app-viewport')).toBeTruthy();

      // RecordsScreen segmented History / Monitoring
      await render(
        <LanguageProvider language="EN">
          <View style={{ width: 360 }}>
            <RecordsScreen
              historyProps={{
                groups: [],
                filters: [],
                activeFilterKey: 'All',
                totalLabel: '0 scans',
                query: null,
                onChangeQuery: noop,
                onFilter: noop,
                onOpenScan: noop,
              }}
              monitoringProps={{
                rows: [],
                onOpen: noop,
              }}
            />
          </View>
        </LanguageProvider>,
      );
      expect(screen.getByTestId('records-screen')).toBeTruthy();
      expect(screen.getByTestId('history-screen')).toBeTruthy();
      await fireEvent.press(screen.getByRole('button', { name: 'Monitoring' }));
      expect(screen.getByText('No monitoring sessions yet')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'New monitoring session' })).toBeTruthy();

      // TrashScreen shared 15-day scan + chat retention
      await render(
        <LanguageProvider language="EN">
          <View style={{ width: 360 }}>
            <TrashScreen
              scans={[
                {
                  id: 's1',
                  fruitKey: 'mango',
                  fruitNameEn: 'Mango',
                  emoji: '🥭',
                  title: 'Mango',
                  status: 'undetermined',
                  detail: 'No model',
                  timeLabel: 'Today',
                  deletedAt: new Date().toISOString(),
                },
              ]}
              conversations={[
                {
                  uuid: 'c1',
                  title: 'Anthracnose help',
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                  deletedAt: new Date().toISOString(),
                },
              ]}
              onRestore={noop}
              onRestoreScan={noop}
            />
          </View>
        </LanguageProvider>,
      );
      expect(screen.getByText('Mango')).toBeTruthy();
      expect(screen.getByText('Anthracnose help')).toBeTruthy();
      expect(screen.getAllByText(/15 days left/i).length).toBeGreaterThanOrEqual(2);

      // VarietyInfoScreen without varieties
      await render(
        <LanguageProvider language="EN">
          <View style={{ width: 360 }}>
            <VarietyInfoScreen selectedCrop="mango" onSelectCrop={noop} onBack={noop} />
          </View>
        </LanguageProvider>,
      );
      expect(screen.getByTestId('crop-encyclopedia-screen')).toBeTruthy();
      const encyclopediaJson = JSON.stringify(screen.toJSON());
      for (const variety of ['Carabao', 'Pico', 'Lakatan', 'Saba', 'Red Lady', 'Solo']) {
        expect(encyclopediaJson).not.toContain(variety);
      }

      // PrivacyScreen & plain-language About (ModelStatusView) without developer jargon
      await render(
        <LanguageProvider language="EN">
          <View style={{ width: 360 }}>
            <PrivacyScreen onBack={noop} />
            <ModelStatusView language="EN" models={[]} onBack={noop} />
          </View>
        </LanguageProvider>,
      );
      expect(screen.getByTestId('privacy-screen')).toBeTruthy();
      expect(screen.getByText(/Gemini/i)).toBeTruthy();
      expect(screen.getByText(/require an internet connection/i)).toBeTruthy();
      expect(screen.getByTestId('about-screen')).toBeTruthy();
      const aboutPrivacyJson = JSON.stringify(screen.toJSON());
      for (const jargon of ['SQLite', 'YOLOv11', 'YOLO', 'Record ID', 'Geo-tag', 'weights']) {
        expect(aboutPrivacyJson).not.toMatch(new RegExp(`\\b${jargon}\\b`, 'i'));
      }

      // HomeScreen & MonitoringScreen smoke at 360dp
      await render(
        <LanguageProvider language="EN">
          <View style={{ width: 360 }}>
            <HomeScreen
              fruits={[]}
              climate={null}
              recentScans={[]}
              language="EN"
              onToggleLanguage={noop}
              onSetLocation={noop}
              onScan={noop}
              onOpenFruit={noop}
              onOpenScan={noop}
              onOpenSettings={noop}
              onOpenClimate={noop}
              onViewAllScans={noop}
            />
            <MonitoringListScreen rows={[]} onOpen={noop} />
            <MonitoringScreen
              session={{
                id: 'm1',
                emoji: '🥭',
                title: 'Mango Orchard A',
                overallTrend: 'unavailable',
                checkpoints: [],
              }}
              onBack={noop}
            />
          </View>
        </LanguageProvider>,
      );
      expect(screen.getByTestId('home-screen')).toBeTruthy();
      expect(screen.getAllByText('No monitoring sessions yet').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Mango Orchard A')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Save observation' })).toBeTruthy();
    });
  });
});
