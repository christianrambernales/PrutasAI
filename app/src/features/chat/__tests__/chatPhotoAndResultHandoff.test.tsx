jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchImageLibraryAsync: jest.fn(async () => ({ canceled: true, assets: [] })),
}));

jest.mock('expo-file-system/legacy', () => {
  const entries = new Set<string>();
  return {
    __esModule: true,
    documentDirectory: 'file:///documents/',
    getInfoAsync: jest.fn(async (uri: string) => ({ exists: entries.has(uri) })),
    makeDirectoryAsync: jest.fn(async (uri: string) => { entries.add(uri); }),
    copyAsync: jest.fn(async ({ to }: { to: string }) => { entries.add(to); }),
    deleteAsync: jest.fn(async (uri: string) => { entries.delete(uri); }),
    readDirectoryAsync: jest.fn(async (dir: string) => [...entries]
      .filter(uri => uri.startsWith(dir) && uri !== dir)
      .map(uri => uri.slice(dir.length))),
    readAsStringAsync: jest.fn(async () => 'aGVsbG8='),
  };
});

import React from 'react';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import renderer, { act } from 'react-test-renderer';
import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LanguageProvider, strings } from '../../../ui';
import { encodeChatImageUri } from '../../../core/chat/imageEncoding';
import { createProxyProvider } from '../../../core/chat/providers/proxy';
import type { ChatProvider, GeneralRequestOptions } from '../../../core/chat/providers/types';
import type { ChatContext } from '../../../core/chat/answer';
import { freshDb } from '../../../core/db/testing/scanFixtures';
import {
  getCachedPhotoQuota,
  listMessages,
  saveCachedPhotoQuota,
} from '../../../core/db/repositories/conversations';
import type { PhotoStore } from '../../../core/files/photoStore';
import { useCaptureRoute, type CaptureRoute } from '../../capture/useCaptureRoute';
import { handleAskAssistantAboutResult } from '../../../navigation/render/routes';
import { pickChatPhotoFromGallery } from '../../../navigation/render/tabs';
import { makeShell } from '../../../testing/shellFixture';
import { ChatScreen } from '../ChatScreen';
import { useChat } from '../useChat';

const wrap = (ui: React.ReactElement) => (
  <SafeAreaProvider
    initialMetrics={{
      frame: { x: 0, y: 0, width: 390, height: 844 },
      insets: { top: 0, left: 0, right: 0, bottom: 0 },
    }}
  >
    <LanguageProvider language="EN">{ui}</LanguageProvider>
  </SafeAreaProvider>
);

const CHAT_CONTEXT: ChatContext = {
  language: 'EN',
  fruits: [],
  varietiesByFruit: {},
  strainsByFruit: {},
  sourcesByFruit: {},
  climate: null,
  climateReady: false,
  suitabilityFor: () => null,
  location: null,
  detection: { headline: '', detail: '', depth: 0 },
};

describe('ChatScreen 1-photo composer, camera/gallery sheet, and gate states', () => {
  it('disables photo attachment when offline, signed out, or on 7-day cooldown with clear hint', async () => {
    const offlineView = await render(
      wrap(
        <ChatScreen
          messages={[]}
          suggestions={[]}
          curatedWording
          draft=""
          onChangeDraft={jest.fn()}
          onSend={jest.fn()}
          onSuggestion={jest.fn()}
          photoGateStatus="offline"
        />,
      ),
    );
    expect(offlineView.getByText(/Online required for photo AI/i)).toBeTruthy();
    expect(
      offlineView.getByTestId('chat-attach-photo-button').props.accessibilityState?.disabled,
    ).toBe(true);

    const signedOutView = await render(
      wrap(
        <ChatScreen
          messages={[]}
          suggestions={[]}
          curatedWording={false}
          draft=""
          onChangeDraft={jest.fn()}
          onSend={jest.fn()}
          onSuggestion={jest.fn()}
          photoGateStatus="signed_out"
        />,
      ),
    );
    expect(signedOutView.getByText(/Sign in for photo AI/i)).toBeTruthy();
    expect(
      signedOutView.getByTestId('chat-attach-photo-button').props.accessibilityState?.disabled,
    ).toBe(true);

    const quotaView = await render(
      wrap(
        <ChatScreen
          messages={[]}
          suggestions={[]}
          curatedWording={false}
          draft=""
          onChangeDraft={jest.fn()}
          onSend={jest.fn()}
          onSuggestion={jest.fn()}
          photoGateStatus="quota_used"
        />,
      ),
    );
    expect(quotaView.getByText(/1 upload per 7 days/i)).toBeTruthy();
  });

  it('pre-attaches 1 photo in composer without auto-sending and opens camera/gallery picker when ready', async () => {
    const onSend = jest.fn();
    const onCapturePhoto = jest.fn();
    const onPickPhoto = jest.fn();

    const ready = await render(
      wrap(
        <ChatScreen
          messages={[]}
          suggestions={[]}
          curatedWording={false}
          draft=""
          onChangeDraft={jest.fn()}
          onSend={onSend}
          onSuggestion={jest.fn()}
          photoGateStatus="ready"
          onCaptureChatPhoto={onCapturePhoto}
          onPickChatPhoto={onPickPhoto}
        />,
      ),
    );

    await fireEvent.press(ready.getByTestId('chat-attach-photo-button'));
    await fireEvent.press(ready.getByRole('button', { name: /Take photo/i }));
    expect(onCapturePhoto).toHaveBeenCalledTimes(1);
    expect(onSend).not.toHaveBeenCalled();

    await fireEvent.press(ready.getByTestId('chat-attach-photo-button'));
    await fireEvent.press(ready.getByRole('button', { name: /Choose from gallery/i }));
    expect(onPickPhoto).toHaveBeenCalledTimes(1);
    expect(onSend).not.toHaveBeenCalled();

    const preAttached = await render(
      wrap(
        <ChatScreen
          messages={[]}
          suggestions={[]}
          curatedWording={false}
          draft=""
          onChangeDraft={jest.fn()}
          onSend={onSend}
          onSuggestion={jest.fn()}
          photoGateStatus="ready"
          stagedPhoto={{ uri: 'file:///mango.jpg', label: 'Mango · Anthracnose' }}
          onClearAttachment={jest.fn()}
        />,
      ),
    );
    expect(preAttached.getByText('Mango · Anthracnose')).toBeTruthy();
    expect(onSend).not.toHaveBeenCalled();
  });
});

describe('imageEncoding and proxy vision contract', () => {
  it('encodes local file and data URIs and rejects payloads over 1.5 MB', async () => {
    (FileSystem.readAsStringAsync as jest.Mock).mockResolvedValueOnce('aGVsbG8=');
    await expect(encodeChatImageUri('file:///mango.jpg')).resolves.toEqual({
      mimeType: 'image/jpeg',
      data: 'aGVsbG8=',
    });

    await expect(encodeChatImageUri('data:image/png;base64,aGVsbG8=')).resolves.toEqual({
      mimeType: 'image/png',
      data: 'aGVsbG8=',
    });

    const oversized = 'A'.repeat(2_200_000);
    await expect(encodeChatImageUri(`data:image/jpeg;base64,${oversized}`)).rejects.toThrow(
      /1\.5 MB/i,
    );
    await expect(encodeChatImageUri('file:///anim.gif')).rejects.toThrow(/Unsupported/i);
  });

  it('sends Bearer token + image + scanContext and maps 401, 429 weekly_photo_limit, and unsafe vision replies', async () => {
    let sentHeaders: Record<string, string> = {};
    let sentBody: Record<string, unknown> = {};
    const okProvider = createProxyProvider({
      baseUrl: 'https://api.example.test',
      deviceId: 'dev-1',
      accessToken: async () => 'tok-123',
      fetchImpl: (async (_url: string, init?: RequestInit) => {
        sentHeaders = (init?.headers ?? {}) as Record<string, string>;
        sentBody = JSON.parse(String(init?.body ?? '{}'));
        return {
          ok: true,
          status: 200,
          json: async () => ({
            on_topic: true,
            policy: 'vision',
            warning: true,
            quota_reset_at: '2026-12-04T00:00:00.000Z',
            text: 'Dark spots are visible. Consult a local agriculturist to confirm.',
          }),
        } as unknown as Response;
      }) as typeof fetch,
    });

    const res = await okProvider.answerGeneral('Check this leaf', 'ctx', {
      policy: 'vision',
      language: 'EN',
      image: { mimeType: 'image/jpeg', data: 'aGVsbG8=' },
      scanContext: 'Mango · Anthracnose',
    });
    expect(sentHeaders.Authorization).toBe('Bearer tok-123');
    expect(sentBody).toMatchObject({
      mode: 'general',
      policy: 'vision',
      image: { mimeType: 'image/jpeg', data: 'aGVsbG8=' },
      scanContext: 'Mango · Anthracnose',
    });
    expect(res).toMatchObject({
      onTopic: true,
      policy: 'vision',
      warning: true,
      quotaResetAt: '2026-12-04T00:00:00.000Z',
    });

    const unsafeProvider = createProxyProvider({
      baseUrl: 'https://api.example.test',
      deviceId: 'dev-1',
      accessToken: async () => 'tok-123',
      fetchImpl: (async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          on_topic: true,
          policy: 'vision',
          warning: true,
          text: 'Spray fungicide 5 ml per liter immediately.',
        }),
      })) as unknown as typeof fetch,
    });
    const sanitized = await unsafeProvider.answerGeneral('Check leaf', 'ctx', {
      policy: 'vision',
      language: 'EN',
      image: { mimeType: 'image/jpeg', data: 'aGVsbG8=' },
    });
    expect(sanitized.text).toContain('local agriculturist');
    expect(sanitized.text.toLowerCase()).not.toContain('fungicide');

    const limitProvider = createProxyProvider({
      baseUrl: 'https://api.example.test',
      deviceId: 'dev-1',
      accessToken: async () => 'tok-123',
      fetchImpl: (async () => ({
        ok: false,
        status: 429,
        json: async () => ({
          error: 'weekly_photo_limit',
          reset_at: '2026-12-04T00:00:00.000Z',
        }),
      })) as unknown as typeof fetch,
    });
    const limited = await limitProvider.answerGeneral('Check leaf', 'ctx', {
      policy: 'vision',
      language: 'EN',
      image: { mimeType: 'image/jpeg', data: 'aGVsbG8=' },
    });
    expect(limited.errorKind).toBe('weeklyPhotoLimit');
    expect(limited.quotaResetAt).toBe('2026-12-04T00:00:00.000Z');

    const unauthProvider = createProxyProvider({
      baseUrl: 'https://api.example.test',
      deviceId: 'dev-1',
      accessToken: async () => null,
      fetchImpl: jest.fn() as unknown as typeof fetch,
    });
    const unauth = await unauthProvider.answerGeneral('Check leaf', 'ctx', {
      policy: 'vision',
      language: 'EN',
      image: { mimeType: 'image/jpeg', data: 'aGVsbG8=' },
    });
    expect(unauth.errorKind).toBe('authRequired');
  });
});

describe('useChat photo quota, capture target, gallery picker, and Result-to-Chat handoff', () => {
  it('persists photo + scanSummary, updates 7-day quota cache on send, and injects Scan summary on text-only fallback', async () => {
    const db = freshDb();
    const answerGeneral = jest.fn(async (_q: string, _c: string, opts?: GeneralRequestOptions) => ({
      onTopic: true,
      text: 'Observed leaf spots. Ask a local agriculturist.',
      error: null,
      errorKind: null,
      policy: opts?.policy ?? ('vision' as const),
      warning: true,
      quotaResetAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    }));
    const provider: ChatProvider = {
      id: 'proxy',
      remote: true,
      isAvailable: () => true,
      rephrase: async a => ({ status: 'accepted', text: a.text }),
      answerGeneral,
    };

    let hook!: ReturnType<typeof useChat>;
    function Harness() {
      hook = useChat(CHAT_CONTEXT, provider, db, 'dev-1', undefined, { activeAccountId: 'user-1' }, true);
      return null;
    }
    act(() => {
      renderer.create(<Harness />);
    });

    expect(hook.photoGateStatus).toBe('ready');

    // Staging a second photo replaces the first so count never exceeds 1.
    act(() => {
      hook.stagePhoto({ uri: 'data:image/jpeg;base64,Zmlyc3Q=', label: 'First' });
      hook.stagePhoto({
        uri: 'data:image/jpeg;base64,aGVsbG8=',
        label: 'Mango · Anthracnose',
        scanContext: 'Mango · Anthracnose',
      });
    });
    expect(hook.stagedPhoto?.label).toBe('Mango · Anthracnose');

    await act(async () => {
      hook.send();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(answerGeneral).toHaveBeenCalledTimes(1);
    expect(answerGeneral.mock.calls[0][2]).toMatchObject({
      policy: 'vision',
      image: { mimeType: 'image/jpeg', data: 'aGVsbG8=' },
      scanContext: 'Mango · Anthracnose',
    });
    expect(hook.photoGateStatus).toBe('quota_used');
    expect(getCachedPhotoQuota(db, 'user-1').used).toBe(true);

    const saved = listMessages(db, hook.conversationId!, { activeAccountId: 'user-1' });
    expect(saved[0].localImageUri).toBe('data:image/jpeg;base64,aGVsbG8=');
    expect(saved[0].scanSummary).toBe('Mango · Anthracnose');
    expect(saved[1].kind).toBe('vision');

    // Text-only fallback attaches scanSummary into context.
    act(() => {
      hook.stageScanSummary('Banana · Black spot');
      hook.setDraft('What should I watch for next?');
    });
    await act(async () => {
      hook.send();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(answerGeneral).toHaveBeenCalledTimes(2);
    expect(answerGeneral.mock.calls[1][1]).toContain('Scan summary: Banana · Black spot');
  });

  it('routes chatPhoto capture target back to Chat without saving a scan row, and picks from gallery', async () => {
    const db = freshDb();
    const photoStore: PhotoStore = {
      copyToOwned: jest.fn(async (uri: string) => `file:///owned/${uri.split('/').pop()}`),
      deleteOwned: jest.fn(async () => {}),
      cleanupOrphans: jest.fn(async () => 0),
    };
    const back = jest.fn();
    const onChatPhotoCaptured = jest.fn();

    let capture!: CaptureRoute;
    function Harness() {
      capture = useCaptureRoute({
        db,
        photoStore,
        savedLocation: null,
        bumpData: jest.fn(),
        replace: jest.fn(),
        back,
        notify: jest.fn(),
        target: { type: 'chatPhoto' },
        onChatPhotoCaptured,
      });
      return null;
    }
    act(() => {
      renderer.create(<Harness />);
    });

    await act(async () => {
      await capture.stageCapture('file:///tmp/chat-cam.jpg');
    });

    expect(onChatPhotoCaptured).toHaveBeenCalledWith('file:///owned/chat-cam.jpg');
    expect(back).toHaveBeenCalledTimes(1);
    expect(db.all('SELECT uuid FROM scan')).toHaveLength(0);

    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///tmp/gallery-pick.jpg' }],
    });
    const stagePhoto = jest.fn();
    await pickChatPhotoFromGallery({
      photoStore,
      stagePhoto,
      notify: jest.fn(),
      t: strings('EN'),
    });
    expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledWith({
      mediaTypes: ['images'],
      quality: 0.75,
    });
    expect(stagePhoto).toHaveBeenCalledWith({
      uri: 'file:///owned/gallery-pick.jpg',
      label: strings('EN').chatAttachedPhotoLabel,
    });
  });

  it('Result-to-Chat handoff pre-attaches photo when ready and falls back to summary + notice when gated', () => {
    const readyShell = makeShell();
    const stagePhoto = jest.fn();
    const stageScanSummary = jest.fn();
    readyShell.chat = {
      ...readyShell.chat,
      photoGateStatus: 'ready',
      stagePhoto,
      stageScanSummary,
    } as never;

    handleAskAssistantAboutResult(readyShell, {
      photoUri: 'file:///owned/mango.jpg',
      summaryLabel: 'Mango · Anthracnose',
    });
    expect(readyShell.nav.selectTab).toHaveBeenCalledWith('chat');
    expect(stagePhoto).toHaveBeenCalledWith({
      uri: 'file:///owned/mango.jpg',
      label: 'Mango · Anthracnose',
      scanContext: 'Mango · Anthracnose',
    });
    expect(stageScanSummary).not.toHaveBeenCalled();

    // When gated (e.g. quota_used), falls back to scanSummary without photo + fires notify
    const gatedShell = makeShell();
    const gatedStagePhoto = jest.fn();
    const gatedStageSummary = jest.fn();
    gatedShell.chat = {
      ...gatedShell.chat,
      photoGateStatus: 'quota_used',
      stagePhoto: gatedStagePhoto,
      stageScanSummary: gatedStageSummary,
    } as never;

    handleAskAssistantAboutResult(gatedShell, {
      photoUri: 'file:///owned/mango.jpg',
      summaryLabel: 'Mango · Anthracnose',
    });
    expect(gatedShell.nav.selectTab).toHaveBeenCalledWith('chat');
    expect(gatedStagePhoto).not.toHaveBeenCalled();
    expect(gatedStageSummary).toHaveBeenCalledWith('Mango · Anthracnose');
    expect(gatedShell.nav.notify).toHaveBeenCalledWith(strings('EN').chatPhotoQuotaHint);

    // Ensure saveCachedPhotoQuota import also reflects resetAt properly
    const db = freshDb();
    const future = new Date(Date.now() + 86_400_000).toISOString();
    saveCachedPhotoQuota(db, 'user-2', new Date().toISOString(), future);
    expect(getCachedPhotoQuota(db, 'user-2').used).toBe(true);
  });
});
