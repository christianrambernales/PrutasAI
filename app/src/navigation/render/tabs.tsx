import React from 'react';
import * as ImagePicker from 'expo-image-picker';
import { TabItem } from '../../ui';
import { deleteMonitoringSession } from '../../core/db/repositories/monitoring';
import { ExpoPhotoStore } from '../../core/files/expoPhotoStore';
import type { PhotoStore } from '../../core/files/photoStore';
import { ChatScreen } from '../../features/chat/ChatScreen';
import { HomeScreen } from '../../features/home/HomeScreen';
import { MonitoringListScreen } from '../../features/monitoring/MonitoringListScreen';
import type { TabKey } from '../navState';
import type { Shell } from '../shell';
import { RouteBody } from './routes';

type Strings = Shell['t'];

export async function pickChatPhotoFromGallery(params: {
  photoStore: PhotoStore;
  stagePhoto: (photo: { uri: string; label: string; scanContext?: string }) => void;
  notify: (message: string) => void;
  t: Strings;
}): Promise<void> {
  const { photoStore, stagePhoto, notify, t } = params;
  try {
    if (typeof ImagePicker.requestMediaLibraryPermissionsAsync === 'function') {
      const allowed = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!allowed.granted) {
        notify(t.capturePhotoAccessDenied);
        return;
      }
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.75,
    });
    if (result.canceled || !result.assets?.[0]?.uri) return;
    const ownedUri = await photoStore.copyToOwned(result.assets[0].uri);
    stagePhoto({ uri: ownedUri, label: t.chatAttachedPhotoLabel });
  } catch {
    notify(t.captureLibraryUnavailable);
  }
}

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
  const { push, selectTab, notify } = shell.nav;
  const { db, accountScope, bumpData, fruits, allScans, statuses, readyCount, aiAvailable } = shell.data;
  const photoStore = React.useMemo(() => new ExpoPhotoStore(), []);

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
          onNewSession={() => push({ name: 'capture', target: { type: 'baseline' } })}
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
          photoGateStatus={chat.photoGateStatus}
          photoQuotaResetAt={chat.photoQuotaResetAt}
          stagedPhoto={chat.stagedPhoto}
          stagedScanSummary={chat.stagedScanSummary}
          onClearAttachment={chat.clearStagedAttachment}
          onCaptureChatPhoto={() => push({ name: 'capture', target: { type: 'chatPhoto' } })}
          onPickChatPhoto={() => {
            void pickChatPhotoFromGallery({
              photoStore,
              stagePhoto: chat.stagePhoto,
              notify,
              t,
            });
          }}
        />
      );
    }
    case 'account':
      return <RouteBody shell={shell} route={{ name: 'account' }} />;
  }
}
