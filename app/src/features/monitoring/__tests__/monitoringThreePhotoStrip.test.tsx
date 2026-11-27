import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { LanguageProvider } from '../../../ui';
import { MonitoringScreen } from '../MonitoringScreen';
import type { MonitoringView } from '../../viewModels';

describe('MonitoringScreen Day 1 / Day 5 / Day 10 three-photo display', () => {
  const baseSession: MonitoringView = {
    id: 'mon-1',
    emoji: '',
    title: 'South Orchard Lot B',
    overallTrend: 'unavailable',
    checkpoints: [
      {
        id: 'cp-1',
        dayNumber: 1,
        scheduledDate: 1700000000000,
        completedDate: 1700000000000,
        status: 'completed',
        missingFields: [],
        observation: null,
        note: 'Baseline',
        photoUri: 'file:///day1.jpg',
      },
      {
        id: 'cp-5',
        dayNumber: 5,
        scheduledDate: 1700345600000,
        completedDate: 1700345600000,
        status: 'completed',
        missingFields: [],
        observation: 'better',
        note: 'Recovering',
        photoUri: 'file:///day5.jpg',
      },
      {
        id: 'cp-10',
        dayNumber: 10,
        scheduledDate: 1700777600000,
        completedDate: null,
        status: 'due',
        missingFields: ['photo_missing', 'observation_needed'],
        observation: null,
        note: null,
        photoUri: null,
      },
    ],
  };

  it('displays Day 1, Day 5, and Day 10 slots and shows No photo recorded yet for unrecorded Day 10 instead of duplicating Day 5', async () => {
    await render(
      <LanguageProvider language="EN">
        <MonitoringScreen session={baseSession} />
      </LanguageProvider>,
    );

    expect(screen.getByLabelText('Day 1 Baseline')).toBeTruthy();
    expect(screen.getByLabelText('Day 5')).toBeTruthy();
    expect(screen.queryByLabelText('Day 10')).toBeNull();
    expect(screen.getAllByText('Day 10').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('No photo recorded yet')).toBeTruthy();
  });

  it('renders all three photos when Day 1, Day 5, and Day 10 each have a photoUri', async () => {
    const fullSession: MonitoringView = {
      ...baseSession,
      checkpoints: baseSession.checkpoints.map(cp =>
        cp.dayNumber === 10
          ? { ...cp, completedDate: 1700777600000, status: 'completed', photoUri: 'file:///day10.jpg' }
          : cp,
      ),
    };
    await render(
      <LanguageProvider language="EN">
        <MonitoringScreen session={fullSession} />
      </LanguageProvider>,
    );

    expect(screen.getByLabelText('Day 1 Baseline')).toBeTruthy();
    expect(screen.getByLabelText('Day 5')).toBeTruthy();
    expect(screen.getByLabelText('Day 10')).toBeTruthy();
    expect(screen.queryByText('No photo recorded yet')).toBeNull();
  });
});
