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
import {
  insertConversation,
  listTrashedConversations,
  softDeleteConversation,
} from '../core/db/repositories/conversations';
import { seededDb } from '../core/db/testing/scanFixtures';
import type { PhotoStore } from '../core/files/photoStore';
import { purgeTrash } from '../core/sync/purgeTrash';
import { fontAssets } from '../ui/fontAssets';
import { tabItems } from '../navigation/render/tabs';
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
import { AccountScreen } from '../features/account/AccountScreen';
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
import { LocationPickerScreen } from '../features/location/LocationPickerScreen';
import { ModelStatusView } from '../features/modelStatus/ModelStatusView';
import { MonitoringListScreen } from '../features/monitoring/MonitoringListScreen';
import { MonitoringScreen } from '../features/monitoring/MonitoringScreen';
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
        emoji: '',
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
        emoji: '',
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

  // 12. 360dp narrow viewport width rendering + restored Home / Monitoring / History / Trash / VarietyInfo / Privacy / About
  describe('Test 12: 360dp narrow viewport rendering & restored f29cb2a visual system + preserved features', () => {
    const EMOJI_RX = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

    it('enforces zero emojis across app/src/ui, features, and navigation, 5-weight PlusJakartaSans fonts, monochrome crop/camera vectors, and justified copy', async () => {
      for (const dir of ['ui', 'features', 'navigation']) {
        const files = collectSourceFiles(path.resolve(__dirname, '..', dir));
        for (const file of files) {
          const raw = fs.readFileSync(file, 'utf8');
          expect(EMOJI_RX.test(raw)).toBe(false);
        }
      }

      expect(Object.keys(fontAssets)).toEqual([
        'PlusJakartaSans-Regular',
        'PlusJakartaSans-Medium',
        'PlusJakartaSans-SemiBold',
        'PlusJakartaSans-Bold',
        'PlusJakartaSans-ExtraBold',
      ]);
      expect(tabItems(strings('EN')).map(item => item.key)).toEqual([
        'home',
        'monitoring',
        'chat',
        'account',
      ]);

      await render(
        <LanguageProvider language="EN">
          <CaptureScreen
            onClose={noop}
            onCapture={noop}
            onPickGallery={noop}
            onFlipCamera={noop}
            onToggleFlash={noop}
            flashMode="off"
          />
        </LanguageProvider>,
      );
      expect(screen.getByTestId('camera-flash-button')).toBeTruthy();
      expect(screen.getByTestId('camera-gallery-button')).toBeTruthy();
      expect(screen.getByTestId('camera-flip-button')).toBeTruthy();
      expect(EMOJI_RX.test(JSON.stringify(screen.toJSON()))).toBe(false);
    });

    it('renders HomeScreen, MonitoringListScreen, HistoryScreen, TrashScreen, VarietyInfoScreen, PrivacyScreen, ModelStatusView, and MonitoringScreen cleanly at 360dp width', async () => {
      // AppViewport constrains web width cleanly
      await render(
        <AppViewport>
          <Text>Mobile layout</Text>
        </AppViewport>,
      );
      expect(screen.getByTestId('app-viewport')).toBeTruthy();

      // Restored Home + Monitoring + History layout at 360dp
      const onViewAll = jest.fn();
      const onOpenHistory = jest.fn();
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
              onViewAllScans={onViewAll}
            />
            <MonitoringListScreen
              rows={[]}
              onOpen={noop}
              onOpenHistory={onOpenHistory}
            />
            <HistoryScreen
              groups={[]}
              filters={[]}
              activeFilterKey="All"
              totalLabel="0 scans"
              query={null}
              onChangeQuery={noop}
              onFilter={noop}
              onOpenScan={noop}
              onBackHome={noop}
            />
          </View>
        </LanguageProvider>,
      );
      const homeEl = screen.getByTestId('home-screen');
      expect(homeEl).toBeTruthy();
      expect(screen.getByTestId('home-green-top-cell')).toBeTruthy();
      expect(within(homeEl).getAllByTestId('crop-vector-mango').length).toBeGreaterThanOrEqual(1);
      expect(within(homeEl).getAllByTestId('crop-vector-banana').length).toBeGreaterThanOrEqual(1);
      expect(within(homeEl).getAllByTestId('crop-vector-papaya').length).toBeGreaterThanOrEqual(1);
      expect(StyleSheet.flatten(screen.getByText(strings('EN').scanBlurb).props.style).textAlign).toBe('justify');
      expect(screen.getByTestId('history-screen')).toBeTruthy();
      expect(screen.getAllByText('No monitoring sessions yet').length).toBeGreaterThanOrEqual(1);
      await fireEvent.press(screen.getByRole('button', { name: strings('EN').viewAll }));
      expect(onViewAll).toHaveBeenCalledTimes(1);
      await fireEvent.press(screen.getByRole('button', { name: strings('EN').tabHistory }));
      expect(onOpenHistory).toHaveBeenCalledTimes(1);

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
                  emoji: '',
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
      expect(EMOJI_RX.test(JSON.stringify(screen.toJSON()))).toBe(false);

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

      // PrivacyScreen (5 cards) & plain-language About (ModelStatusView) without developer jargon
      await render(
        <LanguageProvider language="EN">
          <View style={{ width: 360 }}>
            <PrivacyScreen onBack={noop} />
            <ModelStatusView language="EN" models={[]} onBack={noop} />
          </View>
        </LanguageProvider>,
      );
      expect(screen.getByTestId('privacy-screen')).toBeTruthy();
      expect(screen.getByText(strings('EN').privacyPhotosOnDeviceTitle)).toBeTruthy();
      expect(screen.getByText(strings('EN').privacyLocationCoarseTitle)).toBeTruthy();
      expect(screen.getByText(strings('EN').privacyAccountSyncTitle)).toBeTruthy();
      expect(screen.getByText(strings('EN').privacyAssistantOnlineTitle)).toBeTruthy();
      expect(screen.getByText(strings('EN').titleTrash)).toBeTruthy();
      expect(screen.getByText(strings('EN').trashRetentionNotice)).toBeTruthy();
      expect(
        StyleSheet.flatten(screen.getByText(strings('EN').privacyPhotosOnDeviceBody).props.style).textAlign,
      ).toBe('justify');
      expect(screen.getByText(/Gemini/i)).toBeTruthy();
      expect(screen.getByText(/require an internet connection/i)).toBeTruthy();
      expect(screen.getByTestId('about-screen')).toBeTruthy();
      const aboutPrivacyJson = JSON.stringify(screen.toJSON());
      for (const jargon of ['SQLite', 'YOLOv11', 'YOLO', 'Record ID', 'Geo-tag', 'weights']) {
        expect(aboutPrivacyJson).not.toMatch(new RegExp(`\\b${jargon}\\b`, 'i'));
      }

      // MonitoringScreen at 360dp
      await render(
        <LanguageProvider language="EN">
          <View style={{ width: 360 }}>
            <MonitoringScreen
              session={{
                id: 'm1',
                emoji: '',
                title: 'Mango Orchard A',
                overallTrend: 'unavailable',
                checkpoints: [],
              }}
              onBack={noop}
            />
          </View>
        </LanguageProvider>,
      );
      expect(screen.getByText('Mango Orchard A')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Save observation' })).toBeTruthy();
    });
  });

  // 13. Monitoring lifecycle, Trash + account-scoped purge, Climate table/picker, and Chat/Account integration
  describe('Test 13: Preserved feature contracts (Monitoring, Trash, Climate, Chat, Account)', () => {
    it('supports Monitoring {crop, label} creation, 1/3 progress, Day 5/10 comparison, Day 10 restart, and delete Dialog', async () => {
      const onCreateSession = jest.fn();
      const onDeleteSession = jest.fn();
      const onStartNewCycle = jest.fn();
      const baseTime = Date.UTC(2026, 8, 15);
      const day5Time = Date.UTC(2026, 8, 19);
      const day10Time = Date.UTC(2026, 8, 24);

      await render(
        <LanguageProvider language="EN">
          <MonitoringListScreen
            rows={[
              {
                id: 'sess-1',
                sourceScanId: 'scan-1',
                source: {
                  id: 'scan-1',
                  title: 'North Mango Plot',
                  emoji: '',
                  status: 'undetermined',
                  detail: 'No disease model',
                  timeLabel: 'Sep 15',
                  fruitKey: 'mango',
                  fruitNameEn: 'Mango',
                  fruitNameFil: 'Mangga',
                  createdAtIso: '2026-09-15T00:00:00.000Z',
                },
                checkpoints: [
                  { id: 'cp5', dayNumber: 5, scheduledDate: day5Time, completedDate: null, observation: null, note: null, photoUri: null },
                  { id: 'cp10', dayNumber: 10, scheduledDate: day10Time, completedDate: null, observation: null, note: null, photoUri: null },
                ],
              },
            ]}
            onOpen={noop}
            onCreateSession={onCreateSession}
            onDeleteSession={onDeleteSession}
          />
        </LanguageProvider>,
      );

      expect(screen.getByText('1 / 3 (33%)')).toBeTruthy();

      await fireEvent.press(screen.getByRole('button', { name: strings('EN').monitoringNewSession }));
      await fireEvent.press(screen.getByRole('button', { name: 'Papaya' }));
      await fireEvent.changeText(screen.getByLabelText(strings('EN').monitoringSessionNameLabel), 'South Orchard');
      await fireEvent.press(screen.getByRole('button', { name: strings('EN').monitoringStartDay1Scan }));
      expect(onCreateSession).toHaveBeenCalledWith({ crop: 'papaya', label: 'South Orchard' });

      await fireEvent.press(screen.getByRole('button', { name: strings('EN').monitoringDeleteSessionLabel('North Mango Plot') }));
      expect(screen.getByTestId('confirm-dialog')).toBeTruthy();
      await fireEvent.press(screen.getByRole('button', { name: strings('EN').monitoringDeleteSession }));
      expect(onDeleteSession).toHaveBeenCalledWith('sess-1');

      const asyncVoid = async () => undefined;
      const asyncBool = async () => true;
      const makeMonitoringCtrl = (checkpoints: Array<{
        id: string;
        dayNumber: 1 | 5 | 10;
        status: 'completed' | 'completed_late' | 'due';
        scheduledDate: number;
        completedDate: number | null;
        missingFields: never[];
        observation: null;
        note: null;
        photoUri: string | null;
      }>) => ({
        view: {
          id: 'sess-1',
          title: 'North Mango Plot',
          emoji: '',
          overallTrend: 'unavailable' as const,
          checkpoints,
        },
        loading: false,
        error: false,
        saving: false,
        draft: null,
        discardConfirmationVisible: false,
        hasUnsavedChanges: false,
        reload: asyncVoid,
        beginCheckpoint: noop,
        setObservation: noop,
        setNote: noop,
        acceptStagedPhoto: asyncVoid,
        removeStagedPhoto: asyncBool,
        save: asyncBool,
        requestBack: asyncBool,
        cancelDiscard: noop,
        discard: asyncBool,
      });

      const completedCheckpoints = [
        { id: 'cp1', dayNumber: 1 as const, status: 'completed' as const, scheduledDate: baseTime, completedDate: baseTime, missingFields: [], observation: null, note: null, photoUri: 'file:///d1.jpg' },
        { id: 'cp5', dayNumber: 5 as const, status: 'completed' as const, scheduledDate: day5Time, completedDate: day5Time, missingFields: [], observation: null, note: null, photoUri: 'file:///d5.jpg' },
        { id: 'cp10', dayNumber: 10 as const, status: 'completed' as const, scheduledDate: day10Time, completedDate: day10Time, missingFields: [], observation: null, note: null, photoUri: 'file:///d10.jpg' },
      ];

      const monitoringRender = await render(
        <LanguageProvider language="EN">
          <MonitoringScreen
            controller={makeMonitoringCtrl(completedCheckpoints)}
            baselineLesionPercent={30}
            latestLesionPercent={18}
            onStartNewCycle={onStartNewCycle}
          />
        </LanguageProvider>,
      );

      expect(screen.getByText('3 / 3 (100%)')).toBeTruthy();
      expect(screen.getByText(strings('EN').monitoringBaselineLabel)).toBeTruthy();
      expect(screen.getByText(strings('EN').monitoringLatestComparison)).toBeTruthy();
      expect(screen.getByText(strings('EN').monitoringTrendImproving)).toBeTruthy();

      await monitoringRender.rerender(
        <LanguageProvider language="EN">
          <MonitoringScreen
            controller={makeMonitoringCtrl(completedCheckpoints)}
            baselineLesionPercent={22}
            latestLesionPercent={30}
            onStartNewCycle={onStartNewCycle}
          />
        </LanguageProvider>,
      );

      expect(screen.getByText(strings('EN').monitoringTrendWorsening)).toBeTruthy();
      await fireEvent.press(screen.getByRole('button', { name: strings('EN').monitoringRestartCycle }));
      expect(onStartNewCycle).toHaveBeenCalledTimes(1);
    });

    it('supports History soft-delete undo Snackbar, Trash Delete Forever Dialog, and account-scoped purgeTrash', async () => {
      const onDeleteScan = jest.fn();
      const onUndoDeleteScan = jest.fn();
      const mangoScan: ScanSummary = {
        id: 'scan-trash-m1',
        fruitKey: 'mango',
        fruitNameEn: 'Mango',
        emoji: '',
        title: 'Mango',
        status: 'undetermined',
        detail: 'No disease model',
        timeLabel: 'Today',
      };

      await render(
        <LanguageProvider language="EN">
          <HistoryScreen
            groups={[{ label: 'Today', scans: [mangoScan] }]}
            filters={[{ key: 'All', label: 'All · 1' }]}
            activeFilterKey="All"
            totalLabel="1 scan"
            query=""
            onChangeQuery={noop}
            onFilter={noop}
            onOpenScan={noop}
            onDeleteScan={onDeleteScan}
            onUndoDeleteScan={onUndoDeleteScan}
          />
        </LanguageProvider>,
      );

      await fireEvent.press(screen.getByRole('button', { name: 'Delete Mango' }));
      expect(screen.getByTestId('history-delete-dialog')).toBeTruthy();
      await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));
      expect(onDeleteScan).toHaveBeenCalledWith('scan-trash-m1');
      expect(screen.getByTestId('history-undo-snackbar')).toBeTruthy();
      await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
      expect(onUndoDeleteScan).toHaveBeenCalledWith('scan-trash-m1');

      const onDeleteScanForever = jest.fn(async () => undefined);
      await render(
        <LanguageProvider language="EN">
          <TrashScreen
            scans={[{ ...mangoScan, deletedAt: '2026-10-05T00:00:00.000Z' }]}
            onRestore={noop}
            onRestoreScan={noop}
            onDeleteScanForever={onDeleteScanForever}
            now={() => new Date('2026-10-06T00:00:00.000Z')}
          />
        </LanguageProvider>,
      );

      await fireEvent.press(screen.getByRole('button', { name: `${strings('EN').deleteForever} Mango` }));
      expect(screen.getByTestId('trash-delete-dialog')).toBeTruthy();
      await fireEvent.press(screen.getByRole('button', { name: strings('EN').deleteForever }));
      expect(onDeleteScanForever).toHaveBeenCalledWith(['scan-trash-m1']);

      // Account-scoped purgeTrash only purges expired rows in the target account scope
      const db = seededDb();
      const oldIso = '2026-09-01T00:00:00.000Z';
      insertConversation(db, {
        uuid: 'conv-a',
        title: 'Account A Chat',
        deviceId: 'dev-1',
        createdAt: oldIso,
        updatedAt: oldIso,
        accountId: 'acct-a',
      });
      insertConversation(db, {
        uuid: 'conv-b',
        title: 'Account B Chat',
        deviceId: 'dev-1',
        createdAt: oldIso,
        updatedAt: oldIso,
        accountId: 'acct-b',
      });
      softDeleteConversation(db, 'conv-a', oldIso, { activeAccountId: 'acct-a' });
      softDeleteConversation(db, 'conv-b', oldIso, { activeAccountId: 'acct-b' });

      const result = await purgeTrash({
        db,
        now: () => new Date('2026-10-01T00:00:00.000Z'),
        deleteRemote: jest.fn(async () => undefined),
        deleteRemoteScan: jest.fn(async () => undefined),
        photoStore: new InMemoryPhotoStore(),
        scope: { activeAccountId: 'acct-a' },
      });
      expect(result.purged).toBe(1);
      expect(listTrashedConversations(db, { activeAccountId: 'acct-a' })).toHaveLength(0);
      expect(listTrashedConversations(db, { activeAccountId: 'acct-b' })).toHaveLength(1);
    });

    it('supports Climate table toggle, searchable LocationPickerScreen, Chat online/PII/citations, and AccountScreen aiAssistant toggle', async () => {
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

      await fireEvent.press(screen.getByRole('button', { name: strings('EN').viewAsTable }));
      expect(screen.getByText(strings('EN').tableHeaderMonth)).toBeTruthy();
      expect(screen.getByText(strings('EN').tableHeaderRainfall)).toBeTruthy();

      await render(
        <LanguageProvider language="EN">
          <LocationPickerScreen onChoose={noop} />
        </LanguageProvider>,
      );
      await fireEvent.changeText(screen.getByLabelText(strings('EN').searchAnyTown), 'Silang');
      expect(screen.getByText('Silang, Cavite')).toBeTruthy();
      expect(screen.queryByText('Davao City, Davao del Sur')).toBeNull();

      await render(
        <LanguageProvider language="EN">
          <ChatScreen
            messages={[
              {
                id: 'm1',
                role: 'assistant',
                kind: 'grounded',
                text: 'Remove infected fruit and keep canopy dry.',
                verdict: {
                  fruitEmoji: '',
                  fruitName: 'Mango',
                  verdict: 'potentially_suitable',
                  headline: 'Anthracnose Care',
                  detail: 'Sanitation and dry canopy.',
                  evidence: [],
                  basisLabel: 'Curated local guide',
                  sourceLabel: 'BPI Mango Production Guide',
                },
              },
            ]}
            suggestions={[]}
            curatedWording={false}
            draft=""
            onChangeDraft={noop}
            onSend={noop}
            onSuggestion={noop}
          />
        </LanguageProvider>,
      );
      expect(screen.getByText(strings('EN').chatModeOnline)).toBeTruthy();
      expect(screen.getByText(strings('EN').chatPrivacyWarning)).toBeTruthy();
      expect(screen.getByText(strings('EN').chatDecisionSupportBanner)).toBeTruthy();
      expect(screen.getAllByText(/BPI Mango Production Guide/).length).toBeGreaterThanOrEqual(1);

      const onToggleAiAssistant = jest.fn();
      await render(
        <LanguageProvider language="EN">
          <AccountScreen
            aiAssistant={false}
            onToggleAiAssistant={onToggleAiAssistant}
          />
        </LanguageProvider>,
      );
      await fireEvent.press(screen.getByRole('switch', { name: strings('EN').aiAssistant }));
      expect(onToggleAiAssistant).toHaveBeenCalledTimes(1);
    });
  });
});
