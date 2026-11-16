import React from 'react';
import { TabItem } from '../../ui';
import { deleteMonitoringSession } from '../../core/db/repositories/monitoring';
import { ChatScreen } from '../../features/chat/ChatScreen';
import { HomeScreen } from '../../features/home/HomeScreen';
import { MonitoringListScreen } from '../../features/monitoring/MonitoringListScreen';
import type { TabKey } from '../navState';
import type { Shell } from '../shell';
import { RouteBody } from './routes';

type Strings = Shell['t'];

/** The four bottom-navigation entries. AppNavigator renders the bar itself. */
export function tabItems(t: Strings): TabItem[] {
  return [
    { key: 'home', label: t.tabHome, icon: 'home' },
    { key: 'monitoring', label: t.tabMonitoring, icon: 'monitoring' },
    { key: 'chat', label: t.tabAssistant, icon: 'chat' },
    { key: 'account', label: t.tabAccount, icon: 'account' },
  ];
}

export function TabBar(_props: { shell: Shell; tab: TabKey }) {
  return null;
}

export function TabBody({ shell, tab }: { shell: Shell; tab: TabKey }) {
  const { t, app, dispatchApp, climate, chat, conversations, monitoringList } = shell;
  const { push, selectTab } = shell.nav;
  const { db, accountScope, bumpData, fruits, allScans, statuses, readyCount, aiAvailable } = shell.data;

  switch (tab) {
    case 'home': {
      const firstMonitoring = monitoringList.rows[0];
      return (
        <HomeScreen
          capabilityHeadline={readyCount > 0 ? t.modelStatusValidatedHeadline : t.modelStatusEmptyHeadline}
          capabilityDetail={t.modelInferenceUnverified}
          readyModelCount={readyCount}
          totalModelCount={statuses.length}
          fruits={fruits}
          climate={climate.snapshot}
          savedPlace={app.savedLocation?.label ?? null}
          climateLoading={climate.climate.status === 'loading'}
          onSetLocation={() => push({ name: 'locationPicker' })}
          recentScans={allScans.slice(0, 3)}
          activeMonitoring={
            firstMonitoring
              ? {
                  id: firstMonitoring.id,
                  crop: firstMonitoring.source.fruitKey ?? undefined,
                  title: firstMonitoring.source.title,
                  emoji: firstMonitoring.source.emoji,
                }
              : undefined
          }
          language={app.language}
          onToggleLanguage={() =>
            dispatchApp({ type: 'setLanguage', language: app.language === 'EN' ? 'FIL' : 'EN' })
          }
          onScan={() => push({ name: 'capture' })}
          onOpenFruit={fruitKey => push({ name: 'varietyInfo', fruitKey })}
          onOpenScan={scanId =>
            scanId === 'demo-sample'
              ? push({ name: 'result', scanId: 'demo-sample' })
              : push({ name: 'result', scanId })
          }
          onOpenSettings={() => push({ name: 'settings' })}
          onOpenClimate={() => push({ name: 'climate' })}
          onViewAllScans={() => push({ name: 'history' })}
          onOpenChat={() => selectTab('chat')}
          onOpenMonitoring={() => selectTab('monitoring')}
        />
      );
    }
    case 'monitoring': {
      const handleDeleteSession = (sessionId: string) => {
        void deleteMonitoringSession(db, sessionId, accountScope).then(ok => {
          if (ok) {
            bumpData();
            void monitoringList.reload();
          }
        });
      };
      return (
        <MonitoringListScreen
          rows={monitoringList.rows}
          loading={monitoringList.loading}
          error={monitoringList.error}
          onRetry={() => void monitoringList.reload()}
          onOpen={sourceScanId => push({ name: 'monitoring', sessionId: sourceScanId })}
          onScan={() => push({ name: 'capture' })}
          onNewSession={() => push({ name: 'capture' })}
          onCreateSession={({ crop, label }) =>
            push({ name: 'capture', target: { type: 'baseline', crop, label } })
          }
          onDelete={handleDeleteSession}
          onDeleteSession={handleDeleteSession}
          onOpenHistory={() => push({ name: 'history' })}
        />
      );
    }
    case 'chat': {
      const activeConv = conversations.list.find(c => c.uuid === chat.conversationId);
      return (
        <ChatScreen
          messages={chat.messages}
          suggestions={[t.chatSuggestion1, t.chatSuggestion2, t.chatSuggestion3]}
          curatedWording={!app.aiAssistant || !aiAvailable}
          draft={chat.draft}
          pending={chat.pending}
          onChangeDraft={chat.setDraft}
          onSend={chat.send}
          onSuggestion={chat.ask}
          onRetry={chat.retry}
          edgeSwipeHandlers={conversations.edgeSwipe.panHandlers}
          onOpenConversations={conversations.openSidebar}
          onNewConversation={chat.clear}
          activeTitle={activeConv?.title}
        />
      );
    }
    case 'account':
      return <RouteBody shell={shell} route={{ name: 'account' }} />;
  }
}
