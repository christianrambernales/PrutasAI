import React from 'react';
import { Alert, StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { MonitoringScreen } from '../MonitoringScreen';
import type { MonitoringController } from '../useMonitoring';
import type { MonitoringView } from '../../viewModels';
import { LanguageProvider, strings } from '../../../ui';

const EMOJI_PATTERN = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

const BASE_TIME = Date.UTC(2026, 8, 15);
const DAY_5_TIME = Date.UTC(2026, 8, 19);
const DAY_10_TIME = Date.UTC(2026, 8, 24);

const mockView: MonitoringView = {
  id: 'session-123',
  title: 'Test Plot Mango',
  emoji: '',
  overallTrend: 'unavailable',
  checkpoints: [
    {
      id: 'cp-1',
      dayNumber: 1,
      status: 'completed',
      scheduledDate: BASE_TIME,
      completedDate: BASE_TIME,
      missingFields: [],
      observation: null,
      note: null,
      photoUri: 'file:///test1.jpg',
    },
    {
      id: 'cp-5',
      dayNumber: 5,
      status: 'completed_late',
      scheduledDate: DAY_5_TIME,
      completedDate: DAY_5_TIME + 24 * 60 * 60 * 1000,
      missingFields: [],
      observation: null,
      note: 'Leaves rinsed',
      photoUri: 'file:///test5.jpg',
    },
    {
      id: 'cp-10',
      dayNumber: 10,
      status: 'due',
      scheduledDate: DAY_10_TIME,
      completedDate: null,
      missingFields: [],
      observation: null,
      note: null,
      photoUri: null,
    },
  ],
};

const mockController = (overrides: Partial<MonitoringController> = {}): MonitoringController => ({
  view: mockView,
  loading: false,
  error: false,
  saving: false,
  draft: null,
  discardConfirmationVisible: false,
  hasUnsavedChanges: false,
  reload: jest.fn(),
  beginCheckpoint: jest.fn(),
  setObservation: jest.fn(),
  setNote: jest.fn(),
  acceptStagedPhoto: jest.fn(),
  removeStagedPhoto: jest.fn(),
  save: jest.fn(),
  requestBack: jest.fn(),
  cancelDiscard: jest.fn(),
  discard: jest.fn(),
  ...overrides,
});

describe('MonitoringScreen', () => {
  it('renders session isolation with no hardcoded sample data or SQLite jargon', async () => {
    await render(<MonitoringScreen controller={mockController({ view: null })} />);

    expect(screen.queryByText(/Mangga Carabao #042/i)).toBeNull();
    expect(screen.queryByText(/October 9, 2026/i)).toBeNull();
    expect(screen.queryByText(/SQLite/i)).toBeNull();
    expect(screen.getByText(strings('EN').monitoringListEmpty)).toBeTruthy();
  });

  it('renders Day 1, Day 5, Day 10 slots, derived progress 2/3 (67%), and auto-begins next pending checkpoint', async () => {
    const ctrl = mockController();
    await render(<MonitoringScreen controller={ctrl} expandedCheckpointDay={null} onOpenCheckpoint={jest.fn()} />);

    expect(ctrl.beginCheckpoint).toHaveBeenCalledWith(10);
    expect(screen.getByText('Test Plot Mango')).toBeTruthy();
    expect(screen.getByText('2 / 3 (67%)')).toBeTruthy();
    expect(screen.getByText('Day 1 (Baseline)')).toBeTruthy();
    expect(screen.getAllByText('Day 5').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Day 10').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(strings('EN').monitoringSaveObservation)).toBeTruthy();
    expect(screen.queryByText(/SQLite/i)).toBeNull();
    expect(screen.queryByText(/DAY 5 DUE TODAY/i)).toBeNull();
  });

  it('displays baseline vs latest comparison and system-computed trend without requiring manual severity judgment', async () => {
    const ctrl = mockController({
      draft: { dayNumber: 10, observation: null, note: '', stagedPhotoUri: 'file:///day10-new.jpg' },
    });
    const { rerender } = await render(
      <MonitoringScreen
        controller={ctrl}
        baselineLesionPercent={null}
        latestLesionPercent={null}
        onCapturePhoto={jest.fn()}
      />,
    );

    expect(screen.getByText(strings('EN').monitoringBaselineLabel)).toBeTruthy();
    expect(screen.getByText(strings('EN').monitoringLatestComparison)).toBeTruthy();
    expect(screen.getByText(strings('EN').monitoringTrendUndetermined)).toBeTruthy();

    // Save is enabled from staged photo alone (no manual severity choice required)
    const saveBtn = screen.getByRole('button', { name: strings('EN').monitoringSaveObservation });
    expect(saveBtn.props.accessibilityState.disabled).toBe(false);
    await fireEvent.press(saveBtn);
    expect(ctrl.save).toHaveBeenCalledTimes(1);

    await rerender(
      <MonitoringScreen
        controller={ctrl}
        baselineLesionPercent={30}
        latestLesionPercent={18}
        onCapturePhoto={jest.fn()}
      />,
    );
    expect(screen.getByText(strings('EN').monitoringTrendImproving)).toBeTruthy();

    await rerender(
      <MonitoringScreen
        controller={ctrl}
        baselineLesionPercent={20}
        latestLesionPercent={32}
        onCapturePhoto={jest.fn()}
      />,
    );
    expect(screen.getByText(strings('EN').monitoringTrendWorsening)).toBeTruthy();
  });

  it('auto-selects Day 5 when Day 5 is the first uncompleted checkpoint', async () => {
    const ctrl = mockController({
      view: {
        ...mockView,
        checkpoints: mockView.checkpoints.map((cp) =>
          cp.dayNumber === 5 ? { ...cp, status: 'due', completedDate: null, photoUri: null, note: null } : cp,
        ),
      },
    });
    await render(<MonitoringScreen controller={ctrl} />);
    expect(ctrl.beginCheckpoint).toHaveBeenCalledWith(5);
    expect(screen.getByText('1 / 3 (33%)')).toBeTruthy();
  });

  it('offers Start new monitoring cycle when Day 10 is completed and infection persists', async () => {
    const onStartNewCycle = jest.fn();
    const ctrl = mockController({
      view: {
        ...mockView,
        checkpoints: mockView.checkpoints.map((cp) =>
          cp.dayNumber === 10
            ? { ...cp, status: 'completed', completedDate: DAY_10_TIME, photoUri: 'file:///day10.jpg' }
            : cp,
        ),
      },
    });

    await render(
      <MonitoringScreen
        controller={ctrl}
        baselineLesionPercent={22}
        latestLesionPercent={30}
        onStartNewCycle={onStartNewCycle}
      />,
    );

    expect(screen.getByText('3 / 3 (100%)')).toBeTruthy();
    const restartBtn = screen.getByRole('button', { name: strings('EN').monitoringRestartCycle });
    await fireEvent.press(restartBtn);
    expect(onStartNewCycle).toHaveBeenCalledTimes(1);
  });

  it('uses an accessible in-app Dialog for dirty-draft Back confirmation and never Alert.alert', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    const ctrl = mockController({
      draft: { dayNumber: 10, observation: null, note: 'Field note', stagedPhotoUri: null },
      discardConfirmationVisible: true,
    });
    await render(<MonitoringScreen controller={ctrl} />);

    expect(alertSpy).not.toHaveBeenCalled();
    expect(screen.getByTestId('confirm-dialog')).toBeTruthy();
    expect(screen.getByText(strings('EN').monitoringDiscardDraftTitle)).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: strings('EN').monitoringKeepEditing }));
    expect(ctrl.cancelDiscard).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: strings('EN').monitoringDiscardDraft }));
    expect(ctrl.discard).toHaveBeenCalledTimes(1);
    alertSpy.mockRestore();
  });

  it('invokes dirty-draft protection on localized Header Back button in EN and FIL', async () => {
    const ctrl = mockController({
      draft: { dayNumber: 10, observation: null, note: 'Field note', stagedPhotoUri: null },
    });
    const { rerender } = await render(
      <LanguageProvider language="EN">
        <MonitoringScreen controller={ctrl} />
      </LanguageProvider>,
    );

    await fireEvent.press(screen.getByRole('button', { name: strings('EN').goBack }));
    expect(ctrl.requestBack).toHaveBeenCalledTimes(1);

    await rerender(
      <LanguageProvider language="FIL">
        <MonitoringScreen controller={ctrl} />
      </LanguageProvider>,
    );
    expect(screen.getByRole('button', { name: strings('FIL').goBack })).toBeTruthy();
  });

  it('shows saved checkpoint notes and observations on timeline slots and expands via onOpenCheckpoint', async () => {
    const onOpenCheckpoint = jest.fn();
    const ctrl = mockController({
      view: {
        ...mockView,
        checkpoints: mockView.checkpoints.map((cp) =>
          cp.dayNumber === 5 ? { ...cp, observation: 'better', note: 'Canopy pruned' } : cp,
        ),
      },
    });
    await render(
      <MonitoringScreen
        controller={ctrl}
        expandedCheckpointDay={5}
        onOpenCheckpoint={onOpenCheckpoint}
      />,
    );

    expect(screen.getByText(`${strings('EN').monitoringObservationLabel}: ${strings('EN').observationBetter}`)).toBeTruthy();
    const noteNode = screen.getByText('Canopy pruned');
    expect(noteNode).toBeTruthy();
    expect(StyleSheet.flatten(noteNode.props.style).textAlign).toBe('justify');
    expect(EMOJI_PATTERN.test(JSON.stringify(screen.toJSON()))).toBe(false);
    await fireEvent.press(screen.getByRole('button', { name: 'Day 5' }));
    expect(onOpenCheckpoint).toHaveBeenCalledWith(5);
  });

  it('does not auto-open edit form or cycle restart when Day 10 is completed with photo/note only and undetermined trend', async () => {
    const ctrl = mockController({
      view: {
        ...mockView,
        checkpoints: mockView.checkpoints.map((cp) =>
          cp.dayNumber === 10
            ? { ...cp, status: 'completed', completedDate: DAY_10_TIME, observation: null, photoUri: 'file:///day10.jpg' }
            : cp,
        ),
      },
    });
    await render(
      <MonitoringScreen
        controller={ctrl}
        baselineLesionPercent={null}
        latestLesionPercent={null}
        onStartNewCycle={jest.fn()}
      />,
    );

    expect(ctrl.beginCheckpoint).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: strings('EN').monitoringRestartCycle })).toBeNull();
    expect(screen.queryByRole('button', { name: strings('EN').monitoringSaveObservation })).toBeNull();
  });

  it('announces save errors and disables retry and save actions while saving', async () => {
    const ctrl = mockController({
      error: true,
      saving: true,
      draft: { dayNumber: 10, observation: null, note: 'Updated', stagedPhotoUri: null },
    });
    await render(<MonitoringScreen controller={ctrl} />);

    expect(screen.getByRole('alert')).toHaveTextContent(strings('EN').localErrorGeneric);
    expect(screen.getByRole('button', { name: strings('EN').captureRetry }).props.accessibilityState.disabled).toBe(true);
    expect(screen.getByRole('button', { name: strings('EN').monitoringSaveObservation }).props.accessibilityState.disabled).toBe(true);
  });

  it.each(['EN', 'FIL'] as const)('localizes labels cleanly in %s', async (language) => {
    const t = strings(language);
    const ctrl = mockController();
    await render(
      <LanguageProvider language={language}>
        <MonitoringScreen controller={ctrl} onCapturePhoto={jest.fn()} />
      </LanguageProvider>,
    );

    expect(screen.getByText(t.monitoringBaselineLabel)).toBeTruthy();
    expect(screen.getByText(t.monitoringLatestComparison)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.monitoringSaveObservation })).toBeTruthy();
  });
});
