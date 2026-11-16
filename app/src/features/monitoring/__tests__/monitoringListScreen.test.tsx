import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { MonitoringListScreen, type MonitoringListScreenProps } from '../MonitoringListScreen';
import type { MonitoringListRow } from '../useMonitoringList';
import { LanguageProvider, strings } from '../../../ui';

const EMOJI_PATTERN = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

const row: MonitoringListRow = {
  id: 'session-a',
  sourceScanId: 'scan-a',
  source: {
    id: 'scan-a',
    title: 'Plot A Mango',
    emoji: '',
    status: 'undetermined',
    detail: 'No disease model',
    timeLabel: 'Oct 1, 2026',
    fruitKey: 'mango',
    fruitNameEn: 'Mango',
    fruitNameFil: 'Mangga',
    createdAtIso: '2026-10-01T00:00:00Z',
  },
  checkpoints: [
    {
      id: 'cp5',
      dayNumber: 5,
      scheduledDate: Date.UTC(2026, 9, 5),
      completedDate: Date.UTC(2026, 9, 7),
      observation: null,
      note: 'Checked leaves',
      photoUri: 'file:///day5.jpg',
    },
    {
      id: 'cp10',
      dayNumber: 10,
      scheduledDate: Date.UTC(2026, 9, 10),
      completedDate: null,
      observation: null,
      note: null,
      photoUri: null,
    },
  ],
};

const completeRow: MonitoringListRow = {
  ...row,
  id: 'session-b',
  sourceScanId: 'scan-b',
  source: {
    ...row.source,
    id: 'scan-b',
    title: 'Plot B Banana',
    fruitKey: 'banana',
    fruitNameEn: 'Banana',
    fruitNameFil: 'Saging',
  },
  checkpoints: row.checkpoints.map((cp) => ({
    ...cp,
    completedDate: Date.UTC(2026, 9, 12),
    photoUri: `file:///day${cp.dayNumber}.jpg`,
  })),
};

const props = (overrides: Partial<MonitoringListScreenProps> = {}): MonitoringListScreenProps => ({
  rows: [],
  loading: false,
  error: false,
  onRetry: jest.fn(),
  onOpen: jest.fn(),
  onScan: jest.fn(),
  onCreateSession: jest.fn(),
  onDeleteSession: jest.fn(),
  ...overrides,
});

describe('MonitoringListScreen', () => {
  it('renders honest empty state with zero hardcoded prototype sessions when rows is empty', async () => {
    const p = props();
    await render(<MonitoringListScreen {...p} />);

    expect(screen.getByText(strings('EN').monitoringListEmpty)).toBeTruthy();
    expect(screen.queryByText(/MON-042/i)).toBeNull();
    expect(screen.queryByText(/Mangga Carabao #042/i)).toBeNull();
    expect(screen.queryByText(/Saging Lakatan Puno #12/i)).toBeNull();
    expect(screen.queryByText(/Sigatoka/i)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: strings('EN').monitoringListNewPhoto }));
    expect(p.onScan).toHaveBeenCalledTimes(1);
  });

  it('shows loading and read failure with retry without displaying an empty claim', async () => {
    const p = props({ loading: true });
    const { rerender } = await render(<MonitoringListScreen {...p} />);
    expect(screen.getByText(strings('EN').monitoringListLoading)).toBeTruthy();
    expect(screen.queryByText(strings('EN').monitoringListEmpty)).toBeNull();

    await rerender(<MonitoringListScreen {...p} loading={false} error />);
    expect(screen.getByText(strings('EN').monitoringListError)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: strings('EN').retry }));
    expect(p.onRetry).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(strings('EN').monitoringListEmpty)).toBeNull();
  });

  it('derives checkpoint count and progress percentage strictly from recorded timestamps', async () => {
    const p = props({ rows: [row, completeRow] });
    await render(<MonitoringListScreen {...p} />);

    expect(screen.getByText('Plot A Mango')).toBeTruthy();
    expect(screen.getByTestId('crop-vector-mango')).toBeTruthy();
    expect(screen.getByTestId('crop-vector-banana')).toBeTruthy();
    expect(EMOJI_PATTERN.test(JSON.stringify(screen.toJSON()))).toBe(false);
    expect(screen.getByText('2 / 3 (67%)')).toBeTruthy();
    expect(screen.getByText('Plot B Banana')).toBeTruthy();
    expect(screen.getByText('3 / 3 (100%)')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: strings('EN').monitoringListOpen('Plot A Mango') }));
    expect(p.onOpen).toHaveBeenCalledWith('scan-a');
  });

  it('filters active vs completed sessions cleanly in EN and FIL without code-switching', async () => {
    const p = props({ rows: [row, completeRow] });
    const { rerender } = await render(
      <LanguageProvider language="EN">
        <MonitoringListScreen {...p} />
      </LanguageProvider>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Completed' }));
    expect(screen.queryByText('Plot A Mango')).toBeNull();
    expect(screen.getByText('Plot B Banana')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Active' }));
    expect(screen.getByText('Plot A Mango')).toBeTruthy();
    expect(screen.queryByText('Plot B Banana')).toBeNull();

    await rerender(
      <LanguageProvider language="FIL">
        <MonitoringListScreen {...p} />
      </LanguageProvider>,
    );
    expect(screen.getByText(strings('FIL').monitoringListTitle)).toBeTruthy();
    expect(screen.queryByText(/Lahat \(All\)/i)).toBeNull();
    expect(screen.getByRole('button', { name: 'Lahat' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Aktibo' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tapos na' })).toBeTruthy();
  });

  it('supports creating a new monitoring session with banana/mango/papaya only and required label', async () => {
    const onCreateSession = jest.fn();
    await render(<MonitoringListScreen {...props({ onCreateSession })} />);

    await fireEvent.press(screen.getByRole('button', { name: 'New monitoring session' }));

    expect(screen.getByRole('button', { name: 'Banana' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mango' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Papaya' })).toBeTruthy();
    expect(screen.queryByText(/Lakatan|Carabao|Solo/i)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Start Day 1 baseline scan' }));
    expect(onCreateSession).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Papaya' }));
    await fireEvent.changeText(screen.getByLabelText('Tree or plot label'), 'North Plot #4');
    await fireEvent.press(screen.getByRole('button', { name: 'Start Day 1 baseline scan' }));

    expect(onCreateSession).toHaveBeenCalledWith({
      crop: 'papaya',
      label: 'North Plot #4',
    });
  });

  it('guards session deletion with an accessible in-app Dialog instead of Alert.alert', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    const onDeleteSession = jest.fn();
    await render(<MonitoringListScreen {...props({ rows: [row], onDeleteSession })} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Delete session: Plot A Mango' }));
    expect(alertSpy).not.toHaveBeenCalled();
    expect(screen.getByTestId('confirm-dialog')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: strings('EN').cancel }));
    expect(onDeleteSession).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Delete session: Plot A Mango' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Delete session' }));
    expect(onDeleteSession).toHaveBeenCalledWith('session-a');

    alertSpy.mockRestore();
  });

  it('keeps existing rows usable while refreshing', async () => {
    await render(<MonitoringListScreen {...props({ rows: [row], loading: true })} />);
    expect(screen.getByText(strings('EN').monitoringListLoading)).toBeTruthy();
    expect(screen.getByText('Plot A Mango')).toBeTruthy();
  });

  it('reports 0 / 3 (0%) when all checkpoint timestamps are missing and localizes fruitNameFil in FIL', async () => {
    const missingTimestampsRow: MonitoringListRow = {
      ...row,
      id: 'session-no-dates',
      sourceScanId: 'scan-no-dates',
      source: {
        ...row.source,
        id: 'scan-no-dates',
        title: 'Mango',
        fruitNameEn: 'Mango',
        fruitNameFil: 'Mangga',
        createdAtIso: '',
      },
      checkpoints: row.checkpoints.map((cp) => ({ ...cp, completedDate: null })),
    };

    const { rerender } = await render(
      <LanguageProvider language="EN">
        <MonitoringListScreen {...props({ rows: [missingTimestampsRow] })} />
      </LanguageProvider>,
    );
    expect(screen.getByText('0 / 3 (0%)')).toBeTruthy();

    await rerender(
      <LanguageProvider language="FIL">
        <MonitoringListScreen {...props({ rows: [missingTimestampsRow] })} />
      </LanguageProvider>,
    );
    expect(screen.getByText('Mangga')).toBeTruthy();
  });
});
