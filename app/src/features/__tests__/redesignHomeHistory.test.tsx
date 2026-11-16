import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { HomeScreen, HomeScreenProps } from '../home/HomeScreen';
import { HistoryScreen } from '../history/HistoryScreen';
import { ScanRow } from '../components/ScanRow';
import { useHistoryFilters } from '../history/useHistoryFilters';
import { LanguageProvider, strings } from '../../ui';
import type { Language } from '../../ui';
import type { ScanSummary } from '../viewModels';

const EMOJI_PATTERN = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

const saved: ScanSummary = {
  id: 'real-local-record-9',
  emoji: '',
  title: 'Mango',
  status: 'undetermined',
  detail: 'No disease model',
  timeLabel: 'Oct 9',
  fruitKey: 'mango',
};

function homeProps(language: Language = 'EN'): HomeScreenProps {
  const t = strings(language);
  return {
    capabilityHeadline: t.modelStatusEmptyHeadline,
    capabilityDetail: t.modelInferenceUnverified,
    readyModelCount: 0,
    totalModelCount: 3,
    climate: {
      place: 'Davao City, Davao del Sur',
      coordsLabel: '7.07, 125.61 · rounded to 2 dp',
      freshness: 'live',
      freshnessLabel: 'Updated just now',
      temperatureC: 29,
      condition: 'Partly cloudy',
      feelsLikeLabel: 'Feels like 32°',
      humidityPct: 72,
      rainTodayMm: 0,
      elevationM: 22,
      fetchedAt: Date.now(),
    },
    recentScans: [],
    activeMonitoring: {
      id: 'mon-1',
      crop: 'mango',
      title: 'Mango Plot A',
      badgeLabel: 'Day 1',
      subtitle: 'In progress',
    },
    language,
    fruits: [{ key: 'mango', emoji: '', nameEn: 'Mango', nameFil: 'Mangga', varietyCount: 2 }],
    onSetLocation: jest.fn(),
    onToggleLanguage: jest.fn(),
    onScan: jest.fn(),
    onOpenFruit: jest.fn(),
    onOpenScan: jest.fn(),
    onOpenSettings: jest.fn(),
    onOpenClimate: jest.fn(),
    onViewAllScans: jest.fn(),
    onOpenChat: jest.fn(),
    onOpenMonitoring: jest.fn(),
  };
}

it('renders Home Screen without mock stats or variety names', async () => {
  await render(
    <HomeScreen
      capabilityHeadline="Offline Mode"
      capabilityDetail="No model"
      readyModelCount={0}
      totalModelCount={3}
      fruits={[
        { key: 'mango', name: 'Mango', emoji: '', diseaseCount: 2 },
        { key: 'banana', name: 'Banana', emoji: '', diseaseCount: 3 },
        { key: 'papaya', name: 'Papaya', emoji: '', diseaseCount: 1 },
      ]}
      recentScans={[]}
      onScan={jest.fn()}
      onOpenFruit={jest.fn()}
      onOpenScan={jest.fn()}
      onOpenSettings={jest.fn()}
      onOpenClimate={jest.fn()}
      onViewAllScans={jest.fn()}
    />
  );
  expect(screen.getByTestId('home-green-top-cell')).toBeTruthy();
  expect(screen.getByTestId('crop-vector-banana')).toBeTruthy();
  expect(screen.getByTestId('crop-vector-mango')).toBeTruthy();
  expect(screen.getByTestId('crop-vector-papaya')).toBeTruthy();
  expect(screen.getByText(/Scan a fruit/i)).toBeTruthy();
  expect(screen.getByText(/Recent scans/i)).toBeTruthy();
  expect(screen.getByText(/No scans yet/i)).toBeTruthy();
  expect(screen.getByText(/Climate & Suitability/i)).toBeTruthy();
  expect(screen.getByText(/Crop Encyclopedia/i)).toBeTruthy();
  expect(screen.queryByText(/varieties/i)).toBeNull();
  expect(screen.queryByText(/Carabao/i)).toBeNull();
  expect(screen.queryByText(/#042/)).toBeNull();
  expect(EMOJI_PATTERN.test(JSON.stringify(screen.toJSON()))).toBe(false);
  expect(StyleSheet.flatten(screen.getByText(strings('EN').scanBlurb).props.style).textAlign).toBe('justify');
});

describe.each<Language>(['EN', 'FIL'])('dashboard in %s', language => {
  it('renders localized header, primary action, and crop guidance', async () => {
    const t = strings(language);
    const props = homeProps(language);
    await render(
      <LanguageProvider language={language}>
        <HomeScreen {...props} />
      </LanguageProvider>
    );
    expect(screen.getByText(t.scanHeadline)).toBeTruthy();
    expect(screen.getByText(t.recentScans)).toBeTruthy();
    expect(screen.getByText(t.cropEncyclopediaTitle)).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: t.openCamera }));
    expect(props.onScan).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: t.prototypeGalleryAction }));
    expect(props.onScan).toHaveBeenCalledTimes(2);
  });

  it('keeps history, climate, monitoring, and fruit guidance destinations connected', async () => {
    const t = strings(language);
    const props = homeProps(language);
    await render(
      <LanguageProvider language={language}>
        <HomeScreen {...props} />
      </LanguageProvider>
    );

    await fireEvent.press(screen.getByRole('button', { name: t.viewAll }));
    expect(props.onViewAllScans).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: /Mango Plot A/i }));
    expect(props.onOpenMonitoring).toHaveBeenCalledTimes(1);

    await fireEvent.press(
      screen.getByRole('button', { name: new RegExp(`^${language === 'FIL' ? 'Mangga' : 'Mango'} \\(Mangifera indica\\)$`) })
    );
    expect(props.onOpenFruit).toHaveBeenCalledWith('mango');

    await fireEvent.press(
      screen.getByRole('button', { name: new RegExp(language === 'FIL' ? 'Saging' : 'Banana', 'i') })
    );
    expect(props.onOpenFruit).toHaveBeenCalledWith('banana');

    await fireEvent.press(screen.getByRole('button', { name: /Papaya/i }));
    expect(props.onOpenFruit).toHaveBeenCalledWith('papaya');

    await fireEvent.press(screen.getByRole('button', { name: /Davao City/i }));
    expect(props.onOpenClimate).toHaveBeenCalledTimes(1);
  });

  it('opens the selected real scan and localized crop identity', async () => {
    const secondScan: ScanSummary = {
      id: 'real-local-record-10',
      emoji: '',
      title: 'Banana',
      status: 'undetermined',
      detail: 'No disease model',
      timeLabel: 'Oct 8',
      fruitKey: 'banana',
    };
    const props = { ...homeProps(language), recentScans: [saved, secondScan] };
    await render(
      <LanguageProvider language={language}>
        <HomeScreen {...props} />
      </LanguageProvider>
    );
    await fireEvent.press(screen.getByRole('button', { name: /Oct 9/i }));
    expect(props.onOpenScan).toHaveBeenCalledWith(saved.id);
    await fireEvent.press(
      screen.getByRole('button', { name: new RegExp(`^${language === 'FIL' ? 'Mangga' : 'Mango'} \\(Mangifera indica\\)$`) })
    );
    expect(props.onOpenFruit).toHaveBeenCalledWith('mango');
  });

  it('renders honest empty state when recentScans is empty (never sample mock rows)', async () => {
    const t = strings(language);
    const props = { ...homeProps(language), recentScans: [] };
    await render(
      <LanguageProvider language={language}>
        <HomeScreen {...props} />
      </LanguageProvider>
    );
    expect(screen.getByText(t.noScansYet)).toBeTruthy();
    expect(screen.queryByText(/Anthracnose \(Moderate 28%\)/i)).toBeNull();
  });
});

it('does not display numeric conditions from an unavailable climate snapshot', async () => {
  const props = {
    ...homeProps(),
    climate: {
      place: 'Saved coarse location',
      coordsLabel: '14.6, 121.0',
      freshness: 'unavailable' as const,
      freshnessLabel: 'Unavailable',
      temperatureC: 29,
      condition: 'Sunny',
      feelsLikeLabel: '30°C',
      humidityPct: 80,
      rainTodayMm: 2,
      elevationM: 10,
    },
  };
  await render(<HomeScreen {...props} />);
  expect(screen.queryByText('29°C')).toBeNull();
  expect(screen.getByText(strings('EN').climateUnreachable)).toBeTruthy();
});

it('discloses a missing local photo without substituting an illustrated photo', async () => {
  await render(<ScanRow scan={{ ...saved, imageUri: 'file:///missing-local-image.jpg' }} />);
  await fireEvent(screen.getByTestId('scan-photo-real-local-record-9'), 'error');
  expect(screen.getByText('Local photo unavailable')).toBeTruthy();
});

it('keeps search, stable filters and record reopening connected to real groups', async () => {
  const onOpenScan = jest.fn();
  const mango = { ...saved, title: 'Mango', fruitNameEn: 'Mango', detail: 'Mango leaf check' };
  const banana = { ...saved, id: 'banana-real-3', title: 'Banana', fruitNameEn: 'Banana', detail: 'Banana bunch check', fruitKey: 'banana' };
  const groups = [{ label: 'Today', scans: [mango, banana] }];
  function Host() {
    const [query, setQuery] = useState<string | null>(null);
    const [filter, setFilter] = useState('All');
    const view = useHistoryFilters({
      scanGroups: groups,
      allScans: [mango, banana],
      historyQuery: query,
      historyFilter: filter,
      t: strings('EN'),
    });
    return (
      <HistoryScreen
        groups={view.visibleGroups}
        filters={view.filters}
        activeFilterKey={filter}
        totalLabel={`${view.visibleCount} scans`}
        query={query}
        onChangeQuery={setQuery}
        onFilter={setFilter}
        onOpenScan={onOpenScan}
      />
    );
  }
  await render(<Host />);
  await fireEvent.changeText(screen.getByLabelText(strings('EN').searchScans), 'Mango');
  expect(screen.queryByRole('button', { name: /Banana/ })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: /Mango/ }));
  expect(onOpenScan).toHaveBeenCalledWith(mango.id);
  await fireEvent.changeText(screen.getByLabelText(strings('EN').searchScans), '');
  await fireEvent.press(screen.getByRole('tab', { name: 'Banana · 1' }));
  expect(screen.queryByRole('button', { name: /Mango/ })).toBeNull();
  expect(screen.getByRole('button', { name: /Banana/ })).toBeTruthy();
});

it('keeps History errors actionable and retains already loaded records', async () => {
  const onRetry = jest.fn();
  await render(
    <HistoryScreen
      groups={[{ label: 'Today', scans: [saved] }]}
      filters={[{ key: 'All', label: 'All · 1' }]}
      activeFilterKey="All"
      totalLabel="1 scan"
      query=""
      onChangeQuery={jest.fn()}
      onFilter={jest.fn()}
      onOpenScan={jest.fn()}
      error="Internal details are not user copy"
      onRetry={onRetry}
    />
  );
  expect(screen.getByText(strings('EN').historyReadError)).toBeTruthy();
  expect(screen.queryByText('Internal details are not user copy')).toBeNull();
  expect(screen.getByRole('button', { name: /Oct 9/ })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: strings('EN').retry }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});

it('renders HistoryScreen with Header, search, filter chips, and real scan rows', async () => {
  const onOpenScan = jest.fn();
  const onBackHome = jest.fn();
  const mango = { ...saved, id: 'scan-m1', title: 'Mango', fruitKey: 'mango' };
  await render(
    <HistoryScreen
      groups={[{ label: 'Today', scans: [mango] }]}
      filters={[
        { key: 'All', label: 'All · 1' },
        { key: 'mango', label: 'Mangga' },
        { key: 'banana', label: 'Saging' },
        { key: 'papaya', label: 'Papaya' },
      ]}
      activeFilterKey="All"
      totalLabel="1 scan stored on device"
      query=""
      onChangeQuery={jest.fn()}
      onFilter={jest.fn()}
      onOpenScan={onOpenScan}
      onBackHome={onBackHome}
    />
  );

  expect(screen.getByText('History')).toBeTruthy();
  expect(screen.getByText('Today')).toBeTruthy();
  expect(screen.getByText('Mango')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
  expect(onBackHome).toHaveBeenCalledTimes(1);
});

it('renders ScanRow with monochrome CropCircleAvatar fallback and zero emojis', async () => {
  await render(<ScanRow scan={saved} onPress={jest.fn()} />);
  expect(screen.getByTestId('crop-vector-mango')).toBeTruthy();
  expect(EMOJI_PATTERN.test(JSON.stringify(screen.toJSON()))).toBe(false);
});

it('supports plain-text soft-delete Dialog and undo Snackbar on HistoryScreen without emojis', async () => {
  const onDeleteScan = jest.fn();
  const onUndoDeleteScan = jest.fn();
  const mango = { ...saved, id: 'scan-m1', title: 'Mango', fruitKey: 'mango' };
  await render(
    <HistoryScreen
      groups={[{ label: 'Today', scans: [mango] }]}
      filters={[{ key: 'All', label: 'All' }]}
      activeFilterKey="All"
      totalLabel="1 scan"
      query=""
      onChangeQuery={jest.fn()}
      onFilter={jest.fn()}
      onOpenScan={jest.fn()}
      onDeleteScan={onDeleteScan}
      onUndoDeleteScan={onUndoDeleteScan}
    />
  );
  expect(EMOJI_PATTERN.test(JSON.stringify(screen.toJSON()))).toBe(false);

  await fireEvent.press(screen.getByRole('button', { name: 'Delete Mango' }));
  expect(screen.getByTestId('history-delete-dialog')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));
  expect(onDeleteScan).toHaveBeenCalledWith('scan-m1');
  expect(screen.getByTestId('history-undo-snackbar')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
  expect(onUndoDeleteScan).toHaveBeenCalledWith('scan-m1');
});
