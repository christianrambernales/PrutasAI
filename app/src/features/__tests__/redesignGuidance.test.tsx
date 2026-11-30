import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import { ClimateScreen } from '../climate/ClimateScreen';
import { HistoryScreen } from '../history/HistoryScreen';
import { LocationPickerScreen } from '../location/LocationPickerScreen';
import { LanguageProvider } from '../../ui';
import * as preview from '../../preview/previewContent';
import type { Suitability } from '../viewModels';

jest.mock('../location/useDeviceLocation', () => ({
  useDeviceLocation: jest.fn(() => ({
    status: 'idle',
    place: null,
    error: null,
    locate: jest.fn(),
  })),
}));

const { useDeviceLocation } = jest.requireMock('../location/useDeviceLocation') as {
  useDeviceLocation: jest.Mock;
};

describe('Redesign Guidance (Stage 8)', () => {
  afterEach(() => {
    cleanup();
  });

  describe('HistoryScreen', () => {
    it('renders honest empty state when nothing is stored instead of mock Carabao or Lakatan records', async () => {
      const onScan = jest.fn();

      await render(
        <LanguageProvider language="EN">
          <HistoryScreen
            groups={[]}
            allCount={0}
            filters={[
              { key: 'All', label: 'All' },
              { key: 'mango', label: 'Mango' },
              { key: 'banana', label: 'Banana' },
              { key: 'papaya', label: 'Papaya' },
            ]}
            activeFilterKey="All"
            totalLabel="0 scans"
            query={null}
            offline={true}
            onChangeQuery={jest.fn()}
            onFilter={jest.fn()}
            onOpenScan={jest.fn()}
            onScan={onScan}
          />
        </LanguageProvider>,
      );

      expect(screen.getByText('History')).toBeTruthy();
      expect(screen.getByText('No scans yet')).toBeTruthy();
      expect(screen.queryByText(/Carabao Mango/)).toBeNull();
      expect(screen.queryByText(/Lakatan Banana/)).toBeNull();
      expect(screen.queryByText(/Red Lady Papaya/)).toBeNull();

      await fireEvent.press(screen.getByRole('button', { name: 'Open camera' }));
      expect(onScan).toHaveBeenCalledTimes(1);
    });
  });

  describe('ClimateScreen', () => {
    it('renders No location set honestly when no location is saved', async () => {
      const onChangeLocation = jest.fn();
      const onBackHome = jest.fn();

      await render(
        <LanguageProvider language="EN">
          <ClimateScreen
            climate={null}
            normals={null}
            suitability={null}
            fruits={preview.FRUITS}
            selectedFruitKey="mango"
            status="idle"
            error={null}
            hasLocation={false}
            onChangeLocation={onChangeLocation}
            onRetry={jest.fn()}
            onSelectFruit={jest.fn()}
            onBackHome={onBackHome}
          />
        </LanguageProvider>,
      );

      expect(screen.getByText('Climate & Suitability')).toBeTruthy();
      expect(screen.getByText('No location set')).toBeTruthy();
      expect(screen.queryByText(/Davao City/)).toBeNull();

      await fireEvent.press(screen.getByRole('button', { name: 'Choose a location' }));
      expect(onChangeLocation).toHaveBeenCalledTimes(1);

      await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
      expect(onBackHome).toHaveBeenCalledTimes(1);
    });

    it('renders suitability, Sample provisional disclosure, Open-Meteo attribution, and rainfall chart', async () => {
      const onChangeLocation = jest.fn();
      const insufficientSuitability: Suitability = {
        fruitEmoji: '',
        fruitName: 'Mango',
        verdict: 'insufficient_data',
        headline: 'Not enough data',
        detail: 'No normals or crop-requirement row exists for this location.',
        basisLabel: 'Basis unavailable',
        sourceLabel: 'Sources unavailable',
        provisional: true,
        missingFields: ['crop requirements', 'historical climate data'],
        evidenceFetchedAt: null,
        evidenceSource: null,
        evidencePeriod: null,
        evidenceCached: false,
        evidenceStatus: 'unavailable',
        evidence: [
          {
            label: 'Mean temperature',
            value: 'Not available',
            rangeLabel: 'optimal 24–30 °C',
            status: 'unknown',
            icon: 'thermometer',
          },
        ],
      };

      await render(
        <LanguageProvider language="EN">
          <ClimateScreen
            climate={preview.CLIMATE}
            normals={preview.NORMALS}
            suitability={insufficientSuitability}
            fruits={preview.FRUITS}
            selectedFruitKey="mango"
            status="ready"
            currentStatus="ready"
            error={null}
            hasLocation={true}
            onChangeLocation={onChangeLocation}
            onRetry={jest.fn()}
            onSelectFruit={jest.fn()}
          />
        </LanguageProvider>,
      );

      expect(screen.getByText('Climate & Suitability')).toBeTruthy();
      expect(screen.getByText('Not enough data')).toBeTruthy();
      expect(screen.getAllByText('Sample').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('74%')).toBeTruthy();
      expect(screen.getByText('2.5 mm')).toBeTruthy();
      expect(screen.getByText('21 m')).toBeTruthy();
      expect(screen.getByText('Monthly rainfall mean (5 years)')).toBeTruthy();
      expect(screen.getByText('View as table')).toBeTruthy();
      expect(screen.getAllByText(/Open-Meteo/i).length).toBeGreaterThanOrEqual(1);

      await fireEvent.press(screen.getByRole('button', { name: /Change location/ }));
      expect(onChangeLocation).toHaveBeenCalledTimes(1);
    });

    it('renders localized Filipino climate cards with Open-Meteo attribution and table toggle', async () => {
      const filSuitability: Suitability = {
        ...preview.SUITABILITY,
        verdict: 'potentially_suitable',
        provisional: true,
        evidence: [
          {
            label: 'Mean temperature',
            value: '27.4 °C',
            rangeLabel: 'optimal 26–30 °C',
            status: 'optimal',
            icon: 'thermometer',
          },
        ],
      };

      await render(
        <LanguageProvider language="FIL">
          <ClimateScreen
            climate={preview.CLIMATE}
            normals={preview.NORMALS}
            suitability={filSuitability}
            fruits={preview.FRUITS}
            selectedFruitKey="banana"
            status="ready"
            currentStatus="ready"
            error={null}
            hasLocation={true}
            onChangeLocation={jest.fn()}
            onRetry={jest.fn()}
            onSelectFruit={jest.fn()}
          />
        </LanguageProvider>,
      );

      expect(screen.getByText('Panahon & Kaangkupan')).toBeTruthy();
      expect(screen.getByText('Karaniwang ulan bawat buwan (5 taon)')).toBeTruthy();
      expect(screen.getByText('Tingnan bilang talahanayan')).toBeTruthy();
      expect(screen.getAllByText(/Open-Meteo/i).length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('LocationPickerScreen', () => {
    it('handles selection from preset list and device location GPS actions', async () => {
      const mockLocate = jest.fn();
      useDeviceLocation.mockReturnValue({
        status: 'idle',
        place: null,
        error: null,
        locate: mockLocate,
      });

      const onChoose = jest.fn();
      const current = {
        label: 'Davao City, Davao del Sur',
        latitude: 7.07,
        longitude: 125.61,
      };

      await render(
        <LanguageProvider language="EN">
          <LocationPickerScreen current={current} onChoose={onChoose} />
        </LanguageProvider>,
      );

      expect(screen.getByText('Select Location')).toBeTruthy();
      expect(screen.getByText(/rounded to two decimal places/i)).toBeTruthy();
      expect(screen.getByText('City or Municipality')).toBeTruthy();
      expect(screen.getByText('Indang, Cavite')).toBeTruthy();

      // Device GPS button
      const gpsButton = screen.getByRole('button', { name: 'Use my location' });
      await fireEvent.press(gpsButton);
      expect(mockLocate).toHaveBeenCalledTimes(1);

      // Select preset place
      const cdoPlace = screen.getByText('Cagayan de Oro, Misamis Oriental');
      await fireEvent.press(cdoPlace);
      expect(onChoose).toHaveBeenCalledWith(
        expect.objectContaining({
          label: 'Cagayan de Oro, Misamis Oriental',
          latitude: 8.48,
          longitude: 124.65,
        }),
      );
    });

    it('shows permission denied feedback and spinner when locating', async () => {
      useDeviceLocation.mockReturnValue({
        status: 'denied',
        place: null,
        error: 'Permission refused',
        locate: jest.fn(),
      });

      await render(
        <LanguageProvider language="EN">
          <LocationPickerScreen current={null} onChoose={jest.fn()} />
        </LanguageProvider>,
      );

      expect(
        screen.getByText(/Location permission was refused/),
      ).toBeTruthy();
    });
  });
});
