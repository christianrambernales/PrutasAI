import React from 'react';
import renderer, { act, ReactTestRenderer } from 'react-test-renderer';
import { TabBar, TabBody, tabItems } from '../render/tabs';
import type { TabKey } from '../navState';
import { HomeScreen } from '../../features/home/HomeScreen';
import { MonitoringListScreen } from '../../features/monitoring/MonitoringListScreen';
import { findPressable, textOf } from '../../testing/interaction';
import { makeShell } from '../../testing/shellFixture';
import { RouteBar, RouteBody, routeTitle } from '../render/routes';
import { activeNavKey } from '../AppNavigator';
import { strings } from '../../ui/i18n/strings';
import { insertScan } from '../../core/db/repositories/scans';

function renderRoute(route: Parameters<typeof RouteBody>[0]['route']) {
  let tree!: ReactTestRenderer;
  act(() => { tree = renderer.create(<RouteBody shell={makeShell()} route={route} />); });
  return textOf(tree.root);
}

function render(tab: TabKey) {
  let tree!: ReactTestRenderer;
  act(() => { tree = renderer.create(<TabBody shell={makeShell()} tab={tab} />); });
  return textOf(tree.root);
}

test.each(['EN', 'FIL'] as const)('bottom tabs use the approved order and translated labels in %s', language => {
  const t = strings(language);
  expect(tabItems(t).map(item => item.key)).toEqual(['home', 'monitoring', 'chat', 'account']);
  expect(tabItems(t).map(item => item.label)).toEqual([t.tabHome, t.tabMonitoring, t.tabAssistant, t.tabAccount]);
});

test('Home opens History and Climate as detail destinations', () => {
  const shell = makeShell();
  let tree!: ReactTestRenderer;
  act(() => { tree = renderer.create(<TabBody shell={shell} tab="home" />); });
  const home = tree.root.findAll(node => node.type === HomeScreen)[0];
  act(() => { home.props.onOpenClimate(); home.props.onViewAllScans(); });
  expect(shell.nav.push).toHaveBeenNthCalledWith(1, { name: 'climate' });
  expect(shell.nav.push).toHaveBeenNthCalledWith(2, { name: 'history' });
});

test('Monitoring tab passes source scan ID, baseline capture target, delete, and history navigation', async () => {
  const monitoringRepo = require('../../core/db/repositories/monitoring');
  const spy = jest.spyOn(monitoringRepo, 'deleteMonitoringSession').mockResolvedValueOnce(true);
  const shell = makeShell();
  let tree!: ReactTestRenderer;
  act(() => { tree = renderer.create(<TabBody shell={shell} tab="monitoring" />); });
  const list = tree.root.findAll(node => node.type === MonitoringListScreen)[0];
  act(() => {
    list.props.onOpen('source-scan');
    list.props.onCreateSession({ crop: 'mango', label: 'Plot A' });
    list.props.onOpenHistory();
  });
  await act(async () => {
    list.props.onDeleteSession('session-1');
    await Promise.resolve();
  });
  expect(shell.nav.push).toHaveBeenNthCalledWith(1, { name: 'monitoring', sessionId: 'source-scan' });
  expect(shell.nav.push).toHaveBeenNthCalledWith(2, {
    name: 'capture',
    target: { type: 'baseline', crop: 'mango', label: 'Plot A' },
  });
  expect(shell.nav.push).toHaveBeenNthCalledWith(3, { name: 'history' });
  expect(spy).toHaveBeenCalledWith(shell.data.db, 'session-1', shell.data.accountScope);
  expect(shell.data.bumpData).toHaveBeenCalled();
  expect(shell.monitoringList.reload).toHaveBeenCalled();
  spy.mockRestore();
});
test('account, login, and forgotPassword render their dedicated real auth forms', () => {
  expect(renderRoute({ name: 'account' })).toContain('Log In');
  expect(renderRoute({ name: 'login' })).toContain('Log In');
  expect(renderRoute({ name: 'forgotPassword' })).toContain('Reset password');
});

test('the home tab renders without mounting the navigator', () => {
  expect(render('home')).toContain('Crop Encyclopedia');
});

test('the history route renders the empty state when nothing is stored', () => {
  expect(renderRoute({ name: 'history' })).toContain('No scans yet');
});

test('the chat tab renders the decision-support banner without mode badge', () => {
  const output = render('chat');
  expect(output).not.toContain('Offline: stored remedies');
  expect(output).toContain('Decision support only');
});

test('the chat tab passes localized in-scope EN and FIL suggestions without variety prompts', () => {
  const { LanguageProvider } = require('../../ui');
  for (const lang of ['EN', 'FIL'] as const) {
    const t = strings(lang);
    let tree!: ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <LanguageProvider language={lang}>
          <TabBody shell={makeShell({ t })} tab="chat" />
        </LanguageProvider>,
      );
    });
    const output = textOf(tree.root);
    expect(output).toContain(t.chatSuggestion1);
    expect(output).toContain(t.chatSuggestion2);
    expect(output).toContain(t.chatSuggestion3);
    expect(output).not.toContain('Anong mga uri ng saging?');
  }
});

test('a route title names the fruit for a variety-info route', () => {
  const t = strings('EN');
  const fruits = [{
    key: 'mango', nameEn: 'Mango', nameFil: 'Mangga', emoji: '🥭',
    varietyCount: 3, scanCount: 0,
  }];
  expect(routeTitle({ name: 'varietyInfo', fruitKey: 'mango' }, t, fruits as never))
    .toContain('Mango');
  expect(routeTitle({ name: 'varietyInfo', fruitKey: 'mango' }, strings('FIL'), fruits as never, 'FIL'))
    .toBe('Mangga');
});

test('the settings route renders without mounting the navigator', () => {
  expect(renderRoute({ name: 'settings' })).toContain('AI assistant');
});

test('the trash route renders its empty state', () => {
  expect(renderRoute({ name: 'trash' })).toContain('Trash is empty');
});

test('Home screen renders prominent real actions without mock Carabao or #042', () => {
  const tree = render('home');
  expect(tree).toContain('Open camera');
  expect(tree).toContain('View all');
  expect(tree).toContain('Choose a location');
  expect(tree).toContain('Mango');
  expect(tree).not.toContain('Carabao');
  expect(tree).not.toContain('#042');
});

test('onOpenChat routes to the blank chat tab', () => {
  let tree!: ReactTestRenderer;
  const shell = makeShell();
  shell.nav.selectTab = jest.fn();
  act(() => { tree = renderer.create(<TabBody shell={shell} tab="home" />); });
  
  const home = tree.root.findAll(node => node.type === HomeScreen)[0];
  act(() => { home.props.onOpenChat?.(); });
  expect(shell.nav.selectTab).toHaveBeenCalledWith('chat');
});

test('onOpenMonitoring routes to the monitoring tab when a monitoring session exists', () => {
  let tree!: ReactTestRenderer;
  const shell = makeShell();
  shell.nav.selectTab = jest.fn();
  shell.monitoringList.rows = [
    {
      id: 'm1',
      sourceScanId: 'scan-1',
      source: { id: 'scan-1', emoji: '🥭', title: 'Mango Plot A', status: 'healthy', detail: 'Active', timeLabel: 'Now', fruitKey: 'mango' },
      checkpoints: [
        {
          id: 'cp-1',
          dayNumber: 1,
          scheduledDate: 0,
          completedDate: 0,
          observation: null,
          note: null,
          photoUri: null,
        },
      ],
    },
  ];
  
  act(() => { tree = renderer.create(<TabBody shell={shell} tab="home" />); });
  
  act(() => { findPressable(tree, 'Mango Plot A').props.onPress(); });
  expect(shell.nav.selectTab).toHaveBeenCalledWith('monitoring');
});

test('home renders empty recent scans state when no scans exist', () => {
  let tree!: ReactTestRenderer;
  const shell = makeShell();
  shell.data.allScans = [];
  
  act(() => { tree = renderer.create(<TabBody shell={shell} tab="home" />); });
  
  expect(textOf(tree.root)).toContain('No scans yet');
});

test('fresh truthful result adapters browse crop knowledge and start monitoring', () => {
  let tree!: ReactTestRenderer;
  const shell = makeShell();
  shell.nav.push = jest.fn();
  shell.nav.replace = jest.fn();
  act(() => {
    tree = renderer.create(
      <RouteBody shell={shell} route={{ name: 'captureResult', scanId: 'scan-1', photoUri: 'file:///owned/photo.jpg', view: 'summary' }} />,
    );
  });

  act(() => {
    findPressable(tree, 'Browse Crop Knowledge').props.onPress();
    findPressable(tree, 'Start observation monitoring').props.onPress();
  });
  expect(shell.nav.push).toHaveBeenCalledWith({
    name: 'varietyInfo', fruitKey: 'mango',
  });
  expect(shell.nav.replace).toHaveBeenCalledWith({
    name: 'monitoring', sessionId: 'scan-1',
  });
});

test('photo-review Back restores the result summary for the same stable scan', () => {
  let tree!: ReactTestRenderer;
  const shell = makeShell();
  shell.nav.replace = jest.fn();
  act(() => {
    tree = renderer.create(
      <RouteBody shell={shell} route={{ name: 'captureResult', scanId: 'scan-1', photoUri: 'file:///owned/photo.jpg', view: 'photo' }} />,
    );
  });

  act(() => {
    findPressable(tree, 'Back to summary').props.onPress();
  });
  expect(shell.nav.replace).toHaveBeenCalledWith({
    name: 'captureResult', scanId: 'scan-1', photoUri: 'file:///owned/photo.jpg', view: 'summary',
  });
});

test('stored scan guidance uses the known fruit and monitoring routes directly to the scan session', () => {
  let tree!: ReactTestRenderer;
  const shell = makeShell();
  shell.nav.push = jest.fn();
  shell.nav.replace = jest.fn();
  insertScan(shell.data.db, {
    uuid: 'scan-1', imageUri: 'file:///owned/mango.jpg', createdAt: '2026-09-22T09:15:00.000Z',
    fruitKey: 'mango', fruitConf: null, varietyKey: null, varietyConf: null,
    bboxJson: null, manifestVersion: null, lat: null, lon: null, isOwnedPhoto: true,
  });
  act(() => {
    tree = renderer.create(<RouteBody shell={shell} route={{ name: 'result', scanId: 'scan-1' }} />);
  });

  act(() => {
    findPressable(tree, 'Browse Crop Knowledge').props.onPress();
  });
  expect(shell.nav.push).toHaveBeenCalledWith({ name: 'varietyInfo', fruitKey: 'mango' });

  act(() => {
    findPressable(tree, 'Start observation monitoring').props.onPress();
  });
  expect(shell.nav.replace).toHaveBeenCalledWith({ name: 'monitoring', sessionId: 'scan-1' });
});

test('captureResult route wires Retake and never renders [Demo Test]', () => {
  const shell = makeShell();
  shell.nav.push = jest.fn();
  shell.nav.replace = jest.fn();
  let tree!: ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <RouteBody
        shell={shell}
        route={{ name: 'captureResult', scanId: 'scan-1', photoUri: 'file:///owned/photo.jpg', view: 'summary' }}
      />,
    );
  });

  const allText = JSON.stringify(tree.toJSON());
  expect(allText).not.toContain('[Demo Test]');

  act(() => {
    findPressable(tree, 'Retake').props.onPress();
  });

  expect(shell.nav.replace).toHaveBeenCalledWith({ name: 'capture' });
});

test('result route with demo-sample renders honest no-model ResultScreen and routes Start Monitoring to monitoring tab', () => {
  const shell = makeShell();
  let tree!: ReactTestRenderer;
  act(() => { tree = renderer.create(<RouteBody shell={shell} route={{ name: 'result', scanId: 'demo-sample' }} />); });
  const text = textOf(tree.root);
  expect(text).toContain('Photo saved. Automated detection unavailable.');
  expect(text).not.toContain('Illustrative Sample Scenario');
  expect(text).not.toContain('96%');
  expect(text).not.toContain('KATAMTAMAN (MODERATE)');

  act(() => {
    findPressable(tree, 'Start observation monitoring').props.onPress();
  });
  expect(shell.nav.selectTab).toHaveBeenCalledWith('monitoring');
});

test('TabBar and RouteBar return null so no stacked legacy AppBar renders', () => {
  const shell = makeShell();
  for (const tab of ['home', 'monitoring', 'chat', 'account'] as const) {
    let tree!: ReactTestRenderer;
    act(() => {
      tree = renderer.create(<TabBar shell={shell} tab={tab} />);
    });
    expect(tree.toJSON()).toBeNull();
  }
  for (const route of [
    { name: 'history' as const },
    { name: 'climate' as const },
    { name: 'settings' as const },
    { name: 'privacy' as const },
    { name: 'account' as const },
    { name: 'monitoring' as const, sessionId: 'scan-1' },
  ]) {
    let tree!: ReactTestRenderer;
    act(() => {
      tree = renderer.create(<RouteBar shell={shell} route={route} />);
    });
    expect(tree.toJSON()).toBeNull();
  }
});

test('activeNavKey maps active routes to BottomNav keys', () => {
  expect(activeNavKey('home', null)).toBe('home');
  expect(activeNavKey('chat', null)).toBe('chat');
  expect(activeNavKey('home', { name: 'capture' })).toBe('scan');
  expect(activeNavKey('home', { name: 'captureResult', scanId: 's1', photoUri: 'file:///a.jpg', view: 'summary' })).toBe('scan');
  expect(activeNavKey('home', { name: 'result', scanId: 's1' })).toBe('scan');
  expect(activeNavKey('home', { name: 'monitoring', sessionId: 's1' })).toBe('monitoring');
  expect(activeNavKey('home', { name: 'account' })).toBe('account');
  expect(activeNavKey('home', { name: 'login' })).toBe('account');
  expect(activeNavKey('home', { name: 'signup' })).toBe('account');
  expect(activeNavKey('home', { name: 'forgotPassword' })).toBe('account');
  expect(activeNavKey('home', { name: 'resetPassword' })).toBe('account');
  expect(activeNavKey('home', { name: 'modelStatus' })).toBe('account');
  expect(activeNavKey('home', { name: 'privacy' })).toBe('account');
  expect(activeNavKey('home', { name: 'trash' })).toBe('account');
  expect(activeNavKey('home', { name: 'settings' })).toBe('account');
  expect(activeNavKey('account', { name: 'history' })).toBe('home');
  expect(activeNavKey('account', { name: 'climate' })).toBe('home');
  expect(activeNavKey('account', { name: 'locationPicker' })).toBe('home');
  expect(activeNavKey('account', { name: 'varietyInfo', fruitKey: 'mango' })).toBe('home');
});

test('varietyInfo route renders distinct Banana and Papaya crop profiles in EN and FIL without Mango override', () => {
  const { LanguageProvider } = require('../../ui');

  for (const lang of ['EN', 'FIL'] as const) {
    let bananaTree!: ReactTestRenderer;
    act(() => {
      bananaTree = renderer.create(
        <LanguageProvider language={lang}>
          <RouteBody route={{ name: 'varietyInfo', fruitKey: 'banana' }} shell={makeShell()} />
        </LanguageProvider>,
      );
    });
    const bananaText = textOf(bananaTree.root);
    expect(bananaText).toContain('26–30 °C');
    expect(bananaText).toContain('1,800–2,500 mm');
    expect(bananaText).toContain('5.5–7.0');
    expect(bananaText).toContain('pH');
    expect(bananaText).not.toContain('1,000–2,000 mm');

    let papayaTree!: ReactTestRenderer;
    act(() => {
      papayaTree = renderer.create(
        <LanguageProvider language={lang}>
          <RouteBody route={{ name: 'varietyInfo', fruitKey: 'papaya' }} shell={makeShell()} />
        </LanguageProvider>,
      );
    });
    const papayaText = textOf(papayaTree.root);
    expect(papayaText).toContain('1,200–1,800 mm');
    expect(papayaText).toContain('6.0–6.8');
    expect(papayaText).toContain('pH');
    expect(papayaText).not.toContain('1,000–2,000 mm');
  }
});
