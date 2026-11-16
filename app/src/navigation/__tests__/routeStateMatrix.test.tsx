import React from 'react';
import renderer, { act, ReactTestRenderer } from 'react-test-renderer';
import { TabKey, Route } from '../navState';
import { TabBody } from '../render/tabs';
import { RouteBody } from '../render/routes';
import { makeShell } from '../../testing/shellFixture';
import { textOf, findPressable } from '../../testing/interaction';

type ExhaustiveTabKey = Record<TabKey, true>;
const LIVE_TABS: ExhaustiveTabKey = {
  home: true,
  monitoring: true,
  chat: true,
  account: true,
};

type ExhaustiveRouteName = Record<Route['name'], true>;
const LIVE_ROUTES: ExhaustiveRouteName = {
  capture: true,
  captureResult: true,
  result: true,
  varietyInfo: true,
  monitoring: true,
  settings: true,
  privacy: true,
  modelStatus: true,
  locationPicker: true,
  account: true,
  signup: true,
  trash: true,
  resetPassword: true,
  history: true,
  climate: true,
  login: true,
  forgotPassword: true,
};

test('Exhaustive tab matrix', () => {
  expect(Object.keys(LIVE_TABS)).toHaveLength(4);
});

test('Exhaustive route matrix', () => {
  expect(Object.keys(LIVE_ROUTES)).toHaveLength(17);
});

describe('Climate route states', () => {
  function renderClimate(customize: (shell: ReturnType<typeof makeShell>) => void) {
    let tree!: ReactTestRenderer;
    const shell = makeShell();
    customize(shell);
    act(() => {
      tree = renderer.create(<RouteBody shell={shell} route={{ name: 'climate' }} />);
    });
    return { tree, text: textOf(tree.root), shell };
  }

  test('no-location state shows No location set with Choose a location action', () => {
    const { text, tree, shell } = renderClimate(s => {
      s.app.savedLocation = null;
      s.nav.push = jest.fn();
    });
    expect(text).toContain('Climate & Suitability');
    expect(text).toContain('No location set');
    expect(text).not.toContain('Davao City, Region XI');
    
    act(() => {
      findPressable(tree, 'Choose a location').props.onPress();
    });
    expect(shell.nav.push).toHaveBeenCalledWith({ name: 'locationPicker' });
  });

  test('loading state without prior data', () => {
    const { text } = renderClimate(s => {
      s.app.savedLocation = { latitude: 14.5, longitude: 121, label: 'Manila' };
      s.climate.climate.status = 'loading';
      s.climate.snapshot = null;
      s.climate.normals = null;
    });
    expect(text).toContain('Fetching weather');
    // Ensure we don't invent a positive verdict during loading
    expect(text).not.toContain('Suitable');
  });

  test('current-data unavailable with sanitized error and retry action', () => {
    const { text, tree, shell } = renderClimate(s => {
      s.app.savedLocation = { latitude: 14.5, longitude: 121, label: 'Manila' };
      s.climate.climate.status = 'error';
      s.climate.climate.error = 'Provider error 500 at https://private.example/token';
      s.climate.snapshot = null;
      s.climate.climate.refresh = jest.fn();
    });
    expect(text).toContain('Climate data unavailable');
    expect(text).toContain('Provider error 500');
    expect(text).not.toContain('private.example');
    
    act(() => {
      findPressable(tree, 'Try again').props.onPress();
    });
    expect(shell.climate.climate.refresh).toHaveBeenCalled();
  });

  test('cached/offline evidence is shown when available and status is error', () => {
    const { text } = renderClimate(s => {
      s.app.savedLocation = { latitude: 14.5, longitude: 121, label: 'Manila' };
      s.climate.climate.status = 'error';
      s.climate.snapshot = {
        temperatureC: 30,
        condition: 'Clear',
        feelsLikeLabel: 'Feels like 32',
        humidityPct: 60,
        rainTodayMm: 0,
        elevationM: 10,
        place: 'Manila',
        coordsLabel: '14.5, 121.0',
        freshnessLabel: '2 h ago',
        freshness: 'stale',
      };
    });
    expect(text).toContain('Climate data unavailable');
    expect(text).toContain('30°C');
    expect(text).toContain('2 h ago');
  });
});

describe('VarietyInfo route states', () => {
  function renderVarietyInfo(
    fruitKey: string,
    customize: (shell: ReturnType<typeof makeShell>) => void,
  ) {
    let tree!: ReactTestRenderer;
    const shell = makeShell();
    customize(shell);
    act(() => {
      tree = renderer.create(<RouteBody shell={shell} route={{ name: 'varietyInfo', fruitKey }} />);
    });
    return { tree, text: textOf(tree.root), shell };
  }

  test('unknown/missing compiled content with safe Back action', () => {
    const { text, tree, shell } = renderVarietyInfo('missing', s => {
      s.data.fruits = [];
      s.nav.back = jest.fn();
    });
    expect(text).toContain('Unknown fruit');
    
    act(() => {
      findPressable(tree, 'Go back').props.onPress();
    });
    expect(shell.nav.back).toHaveBeenCalled();
  });

  test('known crop route wires selectedCrop, onSelectCrop, onScanCrop, and back', () => {
    const { text, tree, shell } = renderVarietyInfo('papaya', s => {
      s.data.fruits = [
        { key: 'papaya', emoji: '🍈', nameEn: 'Papaya', nameFil: 'Papaya', varietyCount: 2 },
      ];
      s.nav.replace = jest.fn();
      s.nav.push = jest.fn();
      s.nav.back = jest.fn();
    });
    expect(text).toContain('Papaya');
    expect(text).toContain('Growing conditions');
    expect(text).not.toContain('Red Lady');

    act(() => {
      findPressable(tree, 'Banana').props.onPress();
      findPressable(tree, 'Scan a fruit').props.onPress();
      findPressable(tree, 'Go back').props.onPress();
    });
    expect(shell.nav.replace).toHaveBeenCalledWith({ name: 'varietyInfo', fruitKey: 'banana' });
    expect(shell.nav.push).toHaveBeenCalledWith({ name: 'capture' });
    expect(shell.nav.back).toHaveBeenCalled();
  });
});
