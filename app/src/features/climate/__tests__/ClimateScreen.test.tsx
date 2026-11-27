import React from 'react';
import renderer, { act, type ReactTestRenderer } from 'react-test-renderer';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ClimateScreen } from '../ClimateScreen';
import { LanguageProvider } from '../../../ui';
import * as preview from '../../../preview/previewContent';
import { textOf } from '../../../testing/interaction';
import type { Suitability } from '../../viewModels';

const fetchedAt = Date.UTC(2026, 8, 20);

function renderClimate(language: 'EN' | 'FIL', suitability: Suitability): ReactTestRenderer {
  let tree!: ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <LanguageProvider language={language}>
        <ClimateScreen
          climate={preview.CLIMATE}
          normals={preview.NORMALS}
          suitability={suitability}
          fruits={preview.FRUITS}
          selectedFruitKey="banana"
          status="ready"
          currentStatus="ready"
          error={null}
          hasLocation
          onRetry={() => undefined}
          onSelectFruit={() => undefined}
          onChangeLocation={() => undefined}
        />
      </LanguageProvider>,
    );
  });
  return tree;
}

it('renders ClimateScreen with 3-metric grid, Open-Meteo attribution, and 12-month chart', async () => {
  await render(
    <ClimateScreen
      locationName="Davao City, Region XI"
      suitabilityHeadline="Mango: Potentially suitable"
      seasonLabel="Sample"
      rationale="Temperature supports floral bud development"
      humidity="78%"
      rainfall="1.4 mm"
      elevation="32 m"
      normals={preview.NORMALS}
      onChangeLocation={jest.fn()}
      onBackHome={jest.fn()}
    />
  );
  expect(screen.getAllByText(/Climate & Suitability/i).length).toBeGreaterThanOrEqual(1);
  expect(screen.getByText(/Mango: Potentially suitable/i)).toBeTruthy();
  expect(screen.getByText(/Monthly rainfall mean/i)).toBeTruthy();
  expect(screen.getAllByText(/Data: Open-Meteo/i).length).toBeGreaterThanOrEqual(1);
  expect(screen.getByText('78%')).toBeTruthy();
  expect(screen.getByText('1.4 mm')).toBeTruthy();
  expect(screen.getByText('32 m')).toBeTruthy();
  expect(screen.getByText('Humidity')).toBeTruthy();
  expect(screen.getByText('Rainfall')).toBeTruthy();
  expect(screen.getByText('Elevation')).toBeTruthy();
  expect(screen.getByText('View as table')).toBeTruthy();
});

it('triggers onChangeLocation and onBackHome callbacks', async () => {
  const onChangeLocation = jest.fn();
  const onBackHome = jest.fn();
  await render(
    <ClimateScreen
      locationName="Davao City, Region XI"
      suitabilityHeadline="Mango: Potentially suitable"
      onChangeLocation={onChangeLocation}
      onBackHome={onBackHome}
    />
  );
  await fireEvent.press(screen.getByRole('button', { name: /Change location/i }));
  expect(onChangeLocation).toHaveBeenCalledTimes(1);

  await fireEvent.press(screen.getAllByRole('button', { name: /Go back/i })[0]);
  expect(onBackHome).toHaveBeenCalledTimes(1);
});

test.each(['EN', 'FIL'] as const)(
  'Climate renders truthful attribution, provisional disclosure, and cached freshness in %s',
  language => {
    const suitability: Suitability = {
      ...preview.SUITABILITY,
      provisional: true,
      missingFields: ['elevation'],
      evidenceFetchedAt: fetchedAt,
      evidenceSource: 'Open-Meteo Best Match (reanalysis)',
      evidencePeriod: { fromYear: 2023, toYear: 2024 },
      evidenceCached: true,
      evidenceStatus: 'cached',
    };
    const tree = renderClimate(language, suitability);
    const text = textOf(tree.root);

    expect(text).toContain(language === 'FIL' ? 'Panahon & Kaangkupan' : 'Climate & Suitability');
    expect(text).toContain('Open-Meteo');
    expect(text).toContain(language === 'FIL' ? 'Halimbawa' : 'Sample');
    expect(text).toContain(
      language === 'FIL'
        ? 'Karaniwang ulan bawat buwan'
        : 'Monthly rainfall mean',
    );
    expect(text).toContain(
      language === 'FIL'
        ? 'Pansamantala lamang ang pagiging angkop'
        : 'Provisional suitability only',
    );
    expect(text).toContain('Cached');
  },
);

it('renders No location set empty state honestly when hasLocation is false', async () => {
  const onChangeLocation = jest.fn();
  await render(
    <ClimateScreen
      climate={null}
      normals={null}
      suitability={null}
      hasLocation={false}
      onChangeLocation={onChangeLocation}
      onBackHome={jest.fn()}
    />,
  );
  expect(screen.getByText('No location set')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Choose a location' }));
  expect(onChangeLocation).toHaveBeenCalledTimes(1);
});
