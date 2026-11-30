import React, { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { BackHandler, View } from 'react-native';
import {
  BottomNav, LanguageProvider, NoticeBar, RouteTransitionView, Screen, ScreenBody, strings,
} from '../ui';
import { appReducer, initialAppState, type AppAction } from '../state/appState';
import { describeDetectionCapability } from '../core/status';
import { openAppDatabase } from '../core/db/appDatabase';
import { hasConsented, recordConsent } from '../core/db/consent';
import { getSyncMode, setSyncMode } from '../core/db/syncMode';
import { listScanGroups, listTrashedScans } from '../core/db/repositories/scans';
import { listTrashedConversations } from '../core/db/repositories/conversations';
import { getSetting, loadSettings, saveSetting, SETTING_KEYS } from '../core/db/repositories/settings';
import {
  listFruits,
  listAllVarietiesByFruit,
  listSourcesByFruit,
  listAllDiseasesByFruit,
} from '../core/db/repositories/content';
import { bundledModels } from '../core/ml/bundledModels';
import type { Manifest, VerifiedModels } from '../core/ml/manifest';
import manifest from '../core/ml/manifest.json';
import verifiedModels from '../core/ml/verifiedModels.json';
import { resolveModelRegistry } from '../core/ml/registry';
import { onDeviceInferenceRunner } from '../core/ml/runner';
import { purgeTrash } from '../core/sync/purgeTrash';
import { currentAccessToken } from '../core/auth/session';
import { useAccountSync } from '../features/account/useAccountSync';
import { CameraCapture } from '../features/capture/CameraCapture';
import { useCaptureRoute } from '../features/capture/useCaptureRoute';
import { ExpoPhotoStore } from '../core/files/expoPhotoStore';
import { ConversationSidebar } from '../features/chat/ConversationSidebar';
import { useChatRuntime } from '../features/chat/useChatRuntime';
import { useConversationsUi } from '../features/chat/useConversationsUi';
import { useClimateViews } from '../features/climate/useClimateViews';
import { canGoBack, currentRoute, initialNav, navReducer, Route, TabKey } from './navState';
import { needsOnboarding, OnboardingGate } from './render/onboarding';
import { RouteBody } from './render/routes';
import { TabBody, tabItems } from './render/tabs';
import type { Shell } from './shell';
import { useHistoryFilters } from '../features/history/useHistoryFilters';
import { localizeScanGroups } from '../features/history/localizeScan';
import { useMonitoring } from '../features/monitoring/useMonitoring';
import { useMonitoringList } from '../features/monitoring/useMonitoringList';

export function activeNavKey(tab: TabKey, route: Route | null): TabKey | 'scan' {
  if (!route) return tab;
  switch (route.name) {
    case 'capture':
    case 'captureResult':
    case 'result':
      return 'scan';
    case 'monitoring':
      return 'monitoring';
    case 'account':
    case 'login':
    case 'signup':
    case 'forgotPassword':
    case 'resetPassword':
    case 'modelStatus':
    case 'trash':
    case 'settings':
    case 'privacy':
      return 'account';
    case 'history':
    case 'climate':
    case 'locationPicker':
    case 'varietyInfo':
      return 'home';
  }
}

export function AppNavigator({ db: preparedDb }: { db?: import('../core/db/driver').SqlDriver } = {}) {
  // Opened once. History is read from here, so what the app shows is what the
  // device actually stored — there is no sample history behind it any more.
  const db = useMemo(() => preparedDb ?? openAppDatabase(), [preparedDb]);
  const photoStore = useMemo(() => new ExpoPhotoStore(), []);

  // Bumped after a write; it is the only thing that invalidates the read below.
  const [dataVersion, setDataVersion] = useState(0);
  const bumpData = useCallback(() => setDataVersion(v => v + 1), []);

  // Which drill-down row is open. The design has no separate detail screens, so
  // rows that used to carry a dead chevron expand in place instead.
  const [openVariety, setOpenVariety] = useState<string | null>(null);
  const [openCheckpoint, setOpenCheckpoint] = useState<number | null>(null);

  const [nav, dispatch] = useReducer(navReducer, initialNav);
  const [app, dispatchAppOriginal] = useReducer(
    appReducer,
    initialAppState,
    initial => ({ ...initial, ...loadSettings(db) }),
  );

  const dispatchApp = useCallback(
    (action: AppAction) => {
      dispatchAppOriginal(action);
      switch (action.type) {
        case 'setLanguage':
          saveSetting(db, SETTING_KEYS.language, action.language);
          break;
        case 'toggleLocation':
          saveSetting(db, SETTING_KEYS.useLocation, !app.useLocation);
          break;
        case 'setLocation':
          saveSetting(db, SETTING_KEYS.savedLocation, action.location);
          saveSetting(db, SETTING_KEYS.useLocation, true);
          break;
        case 'forgetLocation':
          saveSetting(db, SETTING_KEYS.savedLocation, null);
          saveSetting(db, SETTING_KEYS.useLocation, false);
          break;
        case 'toggleAiAssistant':
          saveSetting(db, SETTING_KEYS.aiAssistant, !app.aiAssistant);
          break;
      }
    },
    [db, app.useLocation, app.aiAssistant],
  );

  // Dynamic fruit content and metadata loaded directly from SQLite
  const fruits = useMemo(() => listFruits(db), [db]);
  const { varieties: varietiesByFruit, strains: strainsByFruit } = useMemo(
    () => listAllVarietiesByFruit(db),
    [db],
  );
  const sourcesByFruit = useMemo(() => listSourcesByFruit(db), [db]);
  const diseasesByFruit = useMemo(() => listAllDiseasesByFruit(db), [db]);

  // Read once from the database rather than held only in memory, so the
  // disclosure does not reappear on the next launch.
  const [consented, setConsented] = useState(() => hasConsented(db));
  const [syncMode, setSyncModeState] = useState(() => getSyncMode(db));
  // Gates the language-pick screen ahead of Welcome. Unset for both a fresh
  // install and any existing install that predates this screen, so it is
  // shown once to each rather than only to new installs.
  const [languagePicked, setLanguagePicked] = useState(
    () => getSetting(db, SETTING_KEYS.languagePicked) === '1',
  );
  // Set when the account route has been asked for but the disclosure is still
  // owed. Spec 4 requires it at first run *and* again when an offline user
  // later creates an account from Settings; that second moment has no
  // first-run gate behind it, so the request is held here until acknowledged.
  const [accountRequested, setAccountRequested] = useState(false);

  const route = currentRoute(nav);
  const routeKey = `${nav.tab}:${route?.name ?? 'root'}`;
  const prevNavRef = React.useRef({ tab: nav.tab, depth: nav.stack.length, routeKey });
  const transitionDir: 'tab' | 'push' | 'pop' =
    prevNavRef.current.tab !== nav.tab
      ? 'tab'
      : nav.stack.length > prevNavRef.current.depth
        ? 'push'
        : nav.stack.length < prevNavRef.current.depth
          ? 'pop'
          : prevNavRef.current.routeKey !== routeKey
            ? 'push'
            : 'tab';
  useEffect(() => {
    prevNavRef.current = { tab: nav.tab, depth: nav.stack.length, routeKey };
  }, [nav.tab, nav.stack.length, routeKey]);
  // Read directly rather than through useT: this component *provides* the
  // context its children consume.
  const t = strings(app.language);

  const backInterceptorRef = React.useRef<(() => boolean) | null>(null);
  const pendingNavigationRef = React.useRef<(() => void) | null>(null);
  const resumingNavigationRef = React.useRef(false);
  const navigate = useCallback((action: () => void) => {
    if (!resumingNavigationRef.current && backInterceptorRef.current?.()) {
      pendingNavigationRef.current = action;
      return;
    }
    pendingNavigationRef.current = null;
    action();
  }, []);
  const push = useCallback((r: Route) => {
    const action = () => dispatch({ type: 'push', route: r });
    // The explicit checkpoint or chat-photo camera preserves the mounted draft.
    if (r.name === 'capture' && (r.target?.type === 'checkpoint' || r.target?.type === 'chatPhoto')) action();
    else navigate(action);
  }, [navigate]);
  const replace = useCallback((r: Route) => dispatch({ type: 'replace', route: r }), []);
  const pushAccountRoute = useCallback((r: Route) => {
    if (r.name === 'account') navigate(() => dispatch({ type: 'selectTab', tab: 'account' }));
    else push(r);
  }, [navigate, push]);

  const back = useCallback(() => {
    navigate(() => dispatch({ type: 'back' }));
  }, [navigate]);
  // Straight to the reducer, not through `dispatchApp`: a notice persists
  // nothing, and this keeps the empty dependency array honest. A useReducer
  // dispatch is stable; `dispatchApp` is rebuilt whenever `useLocation` or
  // `aiAssistant` changes, so capturing one here would go stale unseen.
  const notify = useCallback(
    (message: string) => dispatchAppOriginal({ type: 'notify', message }),
    [],
  );

  const accountSync = useAccountSync({
    db, t, notify, push: pushAccountRoute, back, consented, syncMode, dataVersion,
    bumpData,
    onSyncModeChange: setSyncModeState,
    onAccountRequested: () => setAccountRequested(true),
  });
  const accountScope = useMemo(
    () => ({ activeAccountId: accountSync.account.userId }),
    [accountSync.account.userId],
  );

  // Once per day per active account scope: sweep expired Trash rows older than 15 days
  // without touching another local account's trashed items.
  useEffect(() => {
    const scopeKey = `${SETTING_KEYS.lastPurgeSweep}:${accountScope.activeAccountId ?? 'local'}`;
    const last = getSetting(db, scopeKey);
    const today = new Date().toISOString().slice(0, 10);
    if (last === today) return;
    void purgeTrash({ db, photoStore, scope: accountScope }).finally(() =>
      saveSetting(db, scopeKey, today),
    );
  }, [db, photoStore, accountScope]);
  const scanGroups = useMemo(
    () => localizeScanGroups(listScanGroups(db, accountScope), app.language, t),
    [db, dataVersion, accountScope, app.language, t],
  );
  const allScans = useMemo(() => scanGroups.flatMap(g => g.scans), [scanGroups]);
  const trashedConversations = useMemo(
    () => listTrashedConversations(db, accountScope),
    [db, dataVersion, accountScope],
  );
  const trashedScans = useMemo(
    () => listTrashedScans(db, accountScope),
    [db, dataVersion, accountScope],
  );

  const navRef = React.useRef(nav);
  navRef.current = nav;
  const conversationSidebarRef = React.useRef({
    open: false,
    close: () => {},
  });

  // Android hardware back dismisses the conversation overlay before changing
  // route or tab. The ref keeps the native listener current without replacing
  // it while the overlay opens or closes.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (conversationSidebarRef.current.open) {
        conversationSidebarRef.current.close();
        return true;
      }
      if (!canGoBack(navRef.current)) return false;
      back();
      return true;
    });
    return () => sub.remove();
  }, [back]);

  const registry = useMemo(
    () => resolveModelRegistry(manifest as Manifest, bundledModels, verifiedModels as VerifiedModels),
    [],
  );
  const statuses = registry.models;
  const capability = useMemo(() => describeDetectionCapability(registry), [registry]);
  const depth = capability.depth;
  const readyCount = statuses.filter(s => s.state === 'ready').length;

  // --- connectivity & climate ------------------------------------------------

  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' && navigator.onLine === false ? false : true,
  );
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined;
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const accessTokenRef = React.useRef(accountSync.account.accessToken);
  accessTokenRef.current = accountSync.account.accessToken;
  const getChatAccessToken = useCallback(async (): Promise<string | null> => {
    const inMemory = accessTokenRef.current.trim();
    if (inMemory) return inMemory;
    const stored = (await currentAccessToken()).trim();
    return stored || null;
  }, []);

  const climateViews = useClimateViews({ savedLocation: app.savedLocation, fruits, db });

  const { chat, aiAvailable } = useChatRuntime({
    db, notify, app, fruits, varietiesByFruit, strainsByFruit, sourcesByFruit,
    climate: climateViews, capability, depth,
    bumpData, scope: accountScope,
    accessToken: getChatAccessToken,
    isOnline,
  });

  const conversations = useConversationsUi({
    db, chat, dataVersion, bumpData, scope: accountScope,
  });
  conversationSidebarRef.current = {
    open: conversations.sidebarOpen,
    close: conversations.closeSidebar,
  };

  // --- history ---------------------------------------------------------------

  const history = useHistoryFilters({
    scanGroups, allScans, historyFilter: app.historyFilter, historyQuery: app.historyQuery, t,
  });
  const monitoringList = useMonitoringList({ db, scope: accountScope, dataVersion });
  useEffect(() => {
    // A detail visit may create a new persisted session without saving a
    // checkpoint. Refresh the root list when it becomes visible again.
    if (nav.tab === 'monitoring' && !route) void monitoringList.reload();
  }, [nav.tab, route?.name, monitoringList.reload]);

  // Using ExpoPhotoStore for handling scan images
  // PhotoStore initialized above for daily Trash sweep and capture/monitoring.

  // Keep the draft mounted while the camera temporarily covers Monitoring.
  const monitoringScanId = [...nav.stack].reverse().find(entry => entry.name === 'monitoring');
  const monitoring = useMonitoring({
    db, photoStore, scope: accountScope,
    sessionId: monitoringScanId?.name === 'monitoring' ? monitoringScanId.sessionId : null,
    bumpData,
  });
  const monitoringForRoute = {
    ...monitoring,
    cancelDiscard: () => {
      pendingNavigationRef.current = null;
      monitoring.cancelDiscard();
    },
    discard: async () => {
      const discarded = await monitoring.discard();
      if (discarded && pendingNavigationRef.current) {
        const resume = pendingNavigationRef.current;
        pendingNavigationRef.current = null;
        // AccountSync can call the navigation adapter inside this action.
        // Discard has succeeded; the prior render's interceptor is now stale.
        resumingNavigationRef.current = true;
        try { resume(); } finally { resumingNavigationRef.current = false; }
      }
      return discarded;
    },
  };

  useEffect(() => {
    if (route?.name !== 'monitoring' || !route.stagedPhotoUri || !route.dayNumber) return;
    void monitoring.acceptStagedPhoto(route.dayNumber, route.stagedPhotoUri);
    // Capture replaced only the camera route; reveal the original Monitoring
    // entry so Back does not land on a duplicate timeline.
    dispatch({ type: 'back' });
  }, [route, monitoring.acceptStagedPhoto]);

  useEffect(() => {
    if (route?.name !== 'monitoring') return;
    backInterceptorRef.current = () => {
      if (!monitoring.hasUnsavedChanges) {
        return false;
      }
      void monitoring.requestBack();
      return true;
    };
    return () => {
      backInterceptorRef.current = null;
    };
  }, [route?.name, monitoring.hasUnsavedChanges, monitoring.requestBack]);
  useEffect(() => {
    pendingNavigationRef.current = null;
  }, [route?.name, accountScope.activeAccountId]);

  const capture = useCaptureRoute({
    db,
    photoStore,
    savedLocation: app.savedLocation,
    bumpData,
    replace,
    back: () => dispatch({ type: 'back' }),
    notify,
    accountId: accountScope.activeAccountId,
    target: route?.name === 'capture' ? route.target : undefined,
    canRunInference:
      onDeviceInferenceRunner.available &&
      statuses.some(s => s.id === 'fruit_detector' && s.state === 'ready') &&
      statuses.some(s => s.id === 'disease_detector' && s.state === 'ready'),
    inferenceRunner: onDeviceInferenceRunner,
    onChatPhotoCaptured: (ownedUri) => {
      chat.stagePhoto({ uri: ownedUri, label: t.chatAttachedPhotoLabel });
    },
  });
  const captureRef = React.useRef(capture);
  captureRef.current = capture;

  useEffect(() => {
    if (route?.name !== 'capture') return;
    backInterceptorRef.current = () => {
      if (captureRef.current.scanState.phase !== 'capturing') {
        void captureRef.current.retake();
        return true;
      }
      void captureRef.current.discardScan();
      return false;
    };
    return () => {
      backInterceptorRef.current = null;
    };
  }, [route?.name]);

  const shell: Shell = {
    t,
    nav: {
      push, replace, back, notify,
      selectTab: tab => navigate(() => {
        conversations.closeSidebar();
        if (tab === 'account') accountSync.openAccount();
        else conversations.selectTab(tab, next => dispatch({ type: 'selectTab', tab: next }));
      }),
      openVariety, setOpenVariety,
      openCheckpoint, setOpenCheckpoint,
      setBackIntercept: (fn) => { backInterceptorRef.current = fn; },
    },
    data: {
      db, accountScope, fruits, varietiesByFruit, strainsByFruit, sourcesByFruit, diseasesByFruit,
      scanGroups, allScans, trashedConversations, trashedScans,
      statuses, capability, depth, readyCount,
      aiAvailable,
      bumpData,
    },
    app,
    dispatchApp,
    climate: climateViews,
    history,
    monitoringList,
    account: accountSync,
    chat,
    conversations,
  };

  const gate = (
    <OnboardingGate
      language={app.language}
      languagePicked={languagePicked}
      syncMode={syncMode}
      consented={consented}
      accountRequested={accountRequested}
      onPickLanguage={language => {
        dispatchApp({ type: 'setLanguage', language });
        saveSetting(db, SETTING_KEYS.languagePicked, '1');
        setLanguagePicked(true);
      }}
      onChooseOffline={() => {
        setSyncMode(db, 'offline');
        setSyncModeState('offline');
        setAccountRequested(false);
      }}
      onChooseAccount={() => {
        setSyncMode(db, 'account');
        setSyncModeState('account');
        setAccountRequested(false);
        push({ name: 'signup' });
      }}
      onAcknowledgeConsent={() => {
        recordConsent(db, new Date().toISOString());
        setConsented(true);
        setAccountRequested(false);
      }}
      onSignIn={() => {
        setSyncMode(db, 'account');
        setSyncModeState('account');
        setAccountRequested(false);
        replace({ name: 'login' });
      }}
    />
  );
  if (needsOnboarding({ languagePicked, syncMode, consented, accountRequested })) {
    return gate;
  }

  // --- the camera is full-bleed: no app bar, no bottom navigation ------------

  if (route?.name === 'capture') {
    return (
      <LanguageProvider language={app.language}>
        <RouteTransitionView routeKey={routeKey} direction="push">
          <CameraCapture
            onClose={() => {
              void capture.discardScan();
              dispatch({ type: 'back' });
            }}
            onCaptured={capture.onCaptured}
            scanState={capture.scanState}
            onSaveScan={async () => {
              await capture.saveScan();
              notify(t.scanSavedNotice);
            }}
            onDiscardScan={async () => {
              await capture.discardScan();
              notify(t.scanDiscardedNotice);
            }}
            onSelectManualFruit={capture.selectManualFruit}
            onRetake={() => {
              void capture.retake();
            }}
          />
        </RouteTransitionView>
      </LanguageProvider>
    );
  }

  const body = route
    ? <RouteBody shell={shell} route={route} monitoring={monitoringForRoute} />
    : <TabBody shell={shell} tab={nav.tab} />;
  const chatTabActive = nav.tab === 'chat' && !route;
  const scrollKey = route ? `${route.name}:${nav.stack.length}:${JSON.stringify(route)}` : `tab:${nav.tab}`;

  return (
    <LanguageProvider language={app.language}>
      <Screen>
        <RouteTransitionView routeKey={routeKey} direction={transitionDir}>
          {chatTabActive ? (
            <View style={{ flex: 1 }} {...conversations.edgeSwipe.panHandlers}>
              {body}
            </View>
          ) : (
            <ScreenBody scrollKey={scrollKey}>{body}</ScreenBody>
          )}
        </RouteTransitionView>
        {app.notice ? (
          <NoticeBar
            message={app.notice}
            onDismiss={() => dispatchApp({ type: 'dismissNotice' })}
          />
        ) : null}
        <BottomNav
          tabs={tabItems(t)}
          active={activeNavKey(nav.tab, route)}
          onSelect={key => shell.nav.selectTab(key as TabKey)}
          onScan={() => push({ name: 'capture' })}
        />
        <ConversationSidebar
          visible={conversations.sidebarOpen}
          conversations={conversations.list}
          activeId={chat.conversationId}
          onSelect={uuid => chat.openConversation(uuid)}
          onNew={() => chat.startNewConversation()}
          onClose={conversations.closeSidebar}
          onRename={conversations.rename}
          onDelete={conversations.remove}
        />
      </Screen>
    </LanguageProvider>
  );
}
