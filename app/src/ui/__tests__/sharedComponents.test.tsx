// app/src/ui/__tests__/sharedComponents.test.tsx
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import {
  LanguageProvider,
  Header,
  BottomNav,
  Card,
  IconButton,
  Badge,
  Tabs,
  SegmentedControl,
  FormField,
  ErrorSummary,
  Toast,
  Snackbar,
  Dialog,
  EmptyState,
  ErrorState,
  LoadingState,
  CropIllustration,
  FruitChip,
  SeverityBadge,
  SeverityScale,
  HeatmapOverlay,
  RainfallChartWithTable,
  COLORS,
} from '../index';

describe('Shared accessible components (Deliverable 4)', () => {
  it('renders Header at 56dp height with 48x48dp back and action targets', async () => {
    const onBack = jest.fn();
    const onAction = jest.fn();
    await render(
      <LanguageProvider language="EN">
        <Header
          title="Scan Result"
          onBack={onBack}
          action="info"
          actionLabel="More info"
          onAction={onAction}
        />
      </LanguageProvider>,
    );
    const header = screen.getByTestId('header');
    expect(StyleSheet.flatten(header.props.style).minHeight).toBe(56);
    expect(screen.getByRole('header').props.children).toBe('Scan Result');

    const backBtn = screen.getByLabelText('Go back');
    expect(StyleSheet.flatten(backBtn.props.style)).toMatchObject({ minWidth: 48, minHeight: 48 });
    await fireEvent.press(backBtn);
    expect(onBack).toHaveBeenCalledTimes(1);

    const actionBtn = screen.getByLabelText('More info');
    expect(StyleSheet.flatten(actionBtn.props.style)).toMatchObject({ minWidth: 48, minHeight: 48 });
    await fireEvent.press(actionBtn);
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('renders default 5-destination BottomNav with localized EN and FIL labels', async () => {
    const onSelect = jest.fn();
    const onScan = jest.fn();
    const { rerender } = await render(
      <LanguageProvider language="EN">
        <BottomNav active="monitoring" onSelect={onSelect} onScan={onScan} />
      </LanguageProvider>,
    );
    expect(screen.getByRole('tab', { name: 'Home' })).toBeTruthy();
    const monitoringTab = screen.getByRole('tab', { name: 'Monitoring' });
    expect(monitoringTab.props.accessibilityState.selected).toBe(true);
    expect(screen.getByRole('button', { name: 'Scan a fruit' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Assistant' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Account, Settings' })).toBeTruthy();

    await fireEvent.press(monitoringTab);
    expect(onSelect).toHaveBeenCalledWith('monitoring');

    await rerender(
      <LanguageProvider language="FIL">
        <BottomNav active="account" onSelect={onSelect} onScan={onScan} />
      </LanguageProvider>,
    );
    expect(screen.getByRole('tab', { name: 'Pagsubaybay' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Akawnt, Mga Setting' }).props.accessibilityState.selected).toBe(true);
  });

  it('renders flat Card, IconButton, Badge, Tabs, and SegmentedControl with 48dp targets', async () => {
    const onIconPress = jest.fn();
    const onTabChange = jest.fn();
    const onSegChange = jest.fn();
    await render(
      <LanguageProvider language="EN">
        <Card testID="flat-card">
          <IconButton icon="refresh" accessibilityLabel="Refresh data" onPress={onIconPress} />
          <Badge label="Verified" variant="healthy" />
          <Tabs
            items={[
              { key: 'history', label: 'Scan History' },
              { key: 'monitoring', label: 'Monitoring' },
            ]}
            activeKey="history"
            onChange={onTabChange}
          />
          <SegmentedControl
            options={[
              { value: 'en', label: 'EN' },
              { value: 'fil', label: 'FIL' },
            ]}
            value="en"
            onChange={onSegChange}
          />
        </Card>
      </LanguageProvider>,
    );

    const cardStyle = StyleSheet.flatten(screen.getByTestId('flat-card').props.style);
    expect(cardStyle.elevation).toBe(1);
    expect(cardStyle.borderColor).toBe(COLORS.leafBorder);

    const iconBtn = screen.getByRole('button', { name: 'Refresh data' });
    expect(StyleSheet.flatten(iconBtn.props.style)).toMatchObject({ minWidth: 48, minHeight: 48 });
    await fireEvent.press(iconBtn);
    expect(onIconPress).toHaveBeenCalledTimes(1);

    expect(screen.getByText('Verified')).toBeTruthy();

    await fireEvent.press(screen.getByRole('tab', { name: 'Monitoring' }));
    expect(onTabChange).toHaveBeenCalledWith('monitoring');

    const filOption = screen.getByRole('button', { name: 'FIL' });
    expect(StyleSheet.flatten(filOption.props.style)).toMatchObject({ minWidth: 48, minHeight: 48 });
    await fireEvent.press(filOption);
    expect(onSegChange).toHaveBeenCalledWith('fil');
  });

  it('renders deterministic vector CropIllustration primitives without emojis', async () => {
    await render(
      <>
        <CropIllustration crop="banana" size={40} decorative={false} accessibilityLabel="Banana illustration" />
        <CropIllustration crop="mango" size={40} decorative={false} accessibilityLabel="Mango illustration" />
        <CropIllustration crop="papaya" size={40} decorative={false} accessibilityLabel="Papaya illustration" />
        <CropIllustration crop="other" size={40} />
      </>,
    );
    expect(screen.getByTestId('crop-illustration-banana')).toBeTruthy();
    expect(screen.getByTestId('crop-illustration-mango')).toBeTruthy();
    expect(screen.getByTestId('crop-illustration-papaya')).toBeTruthy();
    expect(screen.getByTestId('crop-illustration-unknown')).toBeTruthy();
    expect(screen.queryByText(/[🍌🥭🍈🌱]/)).toBeNull();
  });

  it('preserves controlled input value when toggling password visibility in FormField and shows ErrorSummary', async () => {
    function ControlledPasswordHarness() {
      const [pw, setPw] = useState('secret123');
      return (
        <LanguageProvider language="EN">
          <ErrorSummary errors={[{ field: 'password', message: 'Password is too short' }]} />
          <FormField
            testID="password-input"
            label="Password"
            value={pw}
            onChangeText={setPw}
            secureTextEntry
            error="Password is too short"
          />
        </LanguageProvider>
      );
    }

    await render(<ControlledPasswordHarness />);
    expect(screen.getByRole('alert')).toBeTruthy();
    const input = screen.getByTestId('password-input');
    expect(input.props.secureTextEntry).toBe(true);
    expect(input.props.value).toBe('secret123');
    expect(input.props.accessibilityHint).toContain('Password is too short');
    expect(StyleSheet.flatten(input.props.style)).toMatchObject({ fontSize: 16, minHeight: 48 });

    const toggle = screen.getByRole('button', { name: 'Show password' });
    expect(StyleSheet.flatten(toggle.props.style)).toMatchObject({ minWidth: 48, minHeight: 48 });
    await fireEvent.press(toggle);

    expect(screen.getByTestId('password-input').props.secureTextEntry).toBe(false);
    expect(screen.getByTestId('password-input').props.value).toBe('secret123');
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeTruthy();
  });

  it('focuses ErrorSummary on error appearance and focusNonce without stealing focus on unrelated re-renders', async () => {
    const focusSpy = jest.fn();
    const viewProto = (View as unknown as { prototype?: { focus?: () => void } }).prototype;
    expect(viewProto).toBeDefined();
    const prevFocus = viewProto!.focus;
    viewProto!.focus = focusSpy;

    const renderWith = (errors: Array<{ field: string; message: string }>, focusNonce = 0) => (
      <LanguageProvider language="EN">
        <ErrorSummary errors={errors} focusNonce={focusNonce} />
      </LanguageProvider>
    );

    try {
      const { rerender } = await render(
        renderWith([{ field: 'password', message: 'Password is too short' }], 0),
      );
      expect(focusSpy).toHaveBeenCalledTimes(1);

      // Fresh array literal with identical errors must NOT re-focus (e.g. parent typing re-render)
      await rerender(
        renderWith([{ field: 'password', message: 'Password is too short' }], 0),
      );
      expect(focusSpy).toHaveBeenCalledTimes(1);

      // Explicit submit bump (focusNonce) or changed error message MUST re-focus
      await rerender(
        renderWith([{ field: 'password', message: 'Password is too short' }], 1),
      );
      expect(focusSpy).toHaveBeenCalledTimes(2);

      await rerender(
        renderWith([{ field: 'email', message: 'Email is required' }], 1),
      );
      expect(focusSpy).toHaveBeenCalledTimes(3);
    } finally {
      if (prevFocus === undefined) {
        delete viewProto!.focus;
      } else {
        viewProto!.focus = prevFocus;
      }
    }
  });

  it('renders Toast, Snackbar with Undo, and modal Dialog for destructive confirmation', async () => {
    const onUndo = jest.fn();
    const onDismissToast = jest.fn();
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    await render(
      <LanguageProvider language="EN">
        <Toast visible message="Saved locally" tone="success" onDismiss={onDismissToast} />
        <Snackbar visible message="Moved to Trash." actionLabel="Undo" onAction={onUndo} />
        <Dialog
          visible
          title="Delete permanently?"
          body="This cannot be undone."
          confirmLabel="Delete"
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      </LanguageProvider>,
    );

    const toast = screen.getByTestId('toast');
    expect(toast.props.accessibilityLiveRegion).toBe('polite');
    await fireEvent.press(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismissToast).toHaveBeenCalledTimes(1);

    const snackbar = screen.getByTestId('snackbar');
    expect(snackbar.props.accessibilityLiveRegion).toBe('polite');
    await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
    expect(onUndo).toHaveBeenCalledTimes(1);

    const dialog = screen.getByTestId('confirm-dialog');
    expect(dialog.props.accessibilityViewIsModal).toBe(true);
    expect(StyleSheet.flatten(screen.getByText('This cannot be undone.').props.style).textAlign).toBe('justify');
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('renders accessible EmptyState, ErrorState, and LoadingState cards', async () => {
    const onAction = jest.fn();
    const onRetry = jest.fn();
    await render(
      <LanguageProvider language="EN">
        <EmptyState title="No scans yet" description="Scan a fruit to start." actionLabel="Open camera" onAction={onAction} />
        <ErrorState title="Unable to load" description="Local records remain safe." onRetry={onRetry} />
        <LoadingState label="Loading records…" detail="Reading local database" />
      </LanguageProvider>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Open camera' }));
    expect(onAction).toHaveBeenCalledTimes(1);

    expect(screen.getByTestId('error-state').props.accessibilityRole).toBe('alert');
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    const loading = screen.getByTestId('loading-state');
    expect(loading.props.accessibilityRole).toBe('progressbar');
    expect(loading.props.accessibilityState).toMatchObject({ busy: true });

    expect(StyleSheet.flatten(screen.getByText('Scan a fruit to start.').props.style).textAlign).toBe('justify');
    expect(StyleSheet.flatten(screen.getByText('Local records remain safe.').props.style).textAlign).toBe('justify');
    expect(StyleSheet.flatten(screen.getByText('Reading local database').props.style).textAlign).toBe('justify');
  });

  it('renders FruitChip without percentage when confidence is null and allows changing crop', async () => {
    const onChangeCrop = jest.fn();
    const { rerender } = await render(
      <LanguageProvider language="EN">
        <FruitChip crop="mango" confidencePct={null} onChangeCrop={onChangeCrop} />
      </LanguageProvider>,
    );
    expect(screen.queryByText(/%/)).toBeNull();
    await fireEvent.press(screen.getByText(/Not right\? Change/i));
    await fireEvent.press(screen.getByText('Papaya'));
    expect(onChangeCrop).toHaveBeenCalledWith('papaya');

    await rerender(
      <LanguageProvider language="FIL">
        <FruitChip crop="banana" confidencePct={91.4} onChangeCrop={onChangeCrop} />
      </LanguageProvider>,
    );
    expect(screen.getByText('Saging')).toBeTruthy();
    expect(screen.getByText('91%')).toBeTruthy();
  });

  it('renders SeverityBadge with direct Mild <15%, Moderate 15-40%, Severe >40% legend', async () => {
    const { rerender } = await render(
      <LanguageProvider language="EN">
        <SeverityBadge severity="moderate" percent={28.5} />
      </LanguageProvider>,
    );
    expect(screen.getByText(/28\.5%/)).toBeTruthy();
    expect(screen.getByText(/Mild <15%/i)).toBeTruthy();
    expect(screen.getByText(/Moderate 15–40%/i)).toBeTruthy();
    expect(screen.getByText(/Severe >40%/i)).toBeTruthy();
    expect(screen.queryByText(/Insufficient data to verify thresholds/i)).toBeNull();

    await rerender(
      <LanguageProvider language="FIL">
        <SeverityBadge severity="severe" percent={120} />
        <SeverityScale percent={46.2} />
      </LanguageProvider>,
    );
    expect(screen.getByText('Malubha')).toBeTruthy();
    expect(screen.getByText(/100\.0%/)).toBeTruthy();
    expect(screen.getAllByText(/Banayad <15%/i).length).toBeGreaterThanOrEqual(2);
  });

  it('renders HeatmapOverlay with bounding box and 48dp Grad-CAM switch toggle', async () => {
    await render(
      <LanguageProvider language="EN">
        <HeatmapOverlay
          imageUri="file:///fruit.jpg"
          gradCamUri="file:///heatmap.png"
          bbox={{ x: 0.1, y: 0.2, width: 0.5, height: 0.4 }}
        />
      </LanguageProvider>,
    );
    expect(screen.getByTestId('heatmap-bbox')).toBeTruthy();
    expect(screen.queryByTestId('heatmap-layer')).toBeNull();

    const toggle = screen.getByRole('switch', { name: 'Toggle heatmap overlay' });
    expect(StyleSheet.flatten(toggle.props.style).minHeight).toBeGreaterThanOrEqual(48);
    expect(toggle.props.accessibilityState.checked).toBe(false);

    await fireEvent.press(toggle);
    expect(screen.getByTestId('heatmap-layer')).toBeTruthy();
    expect(screen.queryByTestId('heatmap-bbox')).toBeNull();
    expect(screen.getByRole('switch', { name: 'Toggle heatmap overlay' }).props.accessibilityState.checked).toBe(true);
  });

  it('renders multiple lesion bounding boxes when Grad-CAM is off and hides them when on', async () => {
    await render(
      <LanguageProvider language="EN">
        <HeatmapOverlay
          imageUri="file:///fruit.jpg"
          gradCamUri="file:///heatmap.png"
          boxes={[
            { x: 0.1, y: 0.2, width: 0.2, height: 0.2 },
            { x: 0.5, y: 0.4, width: 0.15, height: 0.15 },
          ]}
        />
      </LanguageProvider>,
    );
    expect(screen.getByTestId('heatmap-bbox')).toBeTruthy();
    expect(screen.getByTestId('heatmap-bbox-1')).toBeTruthy();

    await fireEvent.press(screen.getByRole('switch', { name: 'Toggle heatmap overlay' }));
    expect(screen.queryByTestId('heatmap-bbox')).toBeNull();
    expect(screen.queryByTestId('heatmap-bbox-1')).toBeNull();
  });

  it('toggles RainfallChartWithTable between chart and accessible table view and supports bar callouts', async () => {
    const values = [40, 35, 45, 60, 180, 250, 310, 290, 240, 190, 120, 70];
    await render(
      <LanguageProvider language="EN">
        <RainfallChartWithTable values={values} isSample />
      </LanguageProvider>,
    );
    expect(screen.getByText('Sample')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'January: 40 mm' }));
    expect(screen.getByTestId('rainfall-callout')).toBeTruthy();

    await fireEvent.press(screen.getByText(/View as table/i));
    expect(screen.getByText('January')).toBeTruthy();
    expect(screen.queryByText('40 mm')).toBeTruthy();

    await fireEvent.press(screen.getByText(/View as chart/i));
    expect(screen.queryByTestId('rainfall-table')).toBeNull();
  });
});
