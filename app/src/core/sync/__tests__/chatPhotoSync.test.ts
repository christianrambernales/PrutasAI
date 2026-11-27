jest.mock('expo-file-system/legacy', () => {
  const entries = new Set<string>();
  return {
    __esModule: true,
    documentDirectory: 'file:///documents/',
    cacheDirectory: null as string | null,
    getInfoAsync: jest.fn(async (uri: string) => ({ exists: entries.has(uri) })),
    makeDirectoryAsync: jest.fn(async (uri: string) => { entries.add(uri); }),
    copyAsync: jest.fn(async ({ to }: { to: string }) => { entries.add(to); }),
    deleteAsync: jest.fn(async (uri: string) => { entries.delete(uri); }),
    readDirectoryAsync: jest.fn(async (dir: string) => [...entries]
      .filter(uri => uri.startsWith(dir) && uri !== dir)
      .map(uri => uri.slice(dir.length))),
    readAsStringAsync: jest.fn(async () => 'aGVsbG8='),
    downloadAsync: jest.fn(async (_url: string, uri: string) => ({ uri, status: 200 })),
  };
});

import * as FileSystem from 'expo-file-system/legacy';
import { freshDb } from '../../db/testing/scanFixtures';
import {
  insertConversation,
  insertMessage,
  listMessages,
  newConversationUuid,
  newMessageUuid,
} from '../../db/repositories/conversations';
import * as supabaseMod from '../../auth/supabase';
import type { PhotoStore } from '../../files/photoStore';
import { downloadChatPhotoToLocal, uploadChatPhoto } from '../chatPhotoStorage';
import { drainConversations } from '../drainConversations';
import { restoreConversations } from '../../auth/restoreConversations';

describe('chat photo private cloud storage drain and restore', () => {
  it('uploads localImageUri via uploadPhoto before posting image_path and scan_summary', async () => {
    const db = freshDb();
    const convId = newConversationUuid();
    const msgId = newMessageUuid();
    const now = '2026-11-27T04:00:00.000Z';

    insertConversation(db, {
      uuid: convId,
      title: 'Mango check',
      deviceId: 'dev-1',
      createdAt: now,
      updatedAt: now,
      accountId: 'user-abc',
    });
    insertMessage(db, {
      uuid: msgId,
      conversationId: convId,
      role: 'user',
      kind: null,
      text: 'Check this fruit',
      verdictJson: null,
      localImageUri: 'data:image/jpeg;base64,aGVsbG8=',
      scanSummary: 'Mango · Anthracnose',
      createdAt: now,
      accountId: 'user-abc',
    });

    const postedBodies: Record<string, unknown>[] = [];
    const fetchImpl = jest.fn(async (url: string, init?: RequestInit) => {
      if (String(url).endsWith('/v1/conversation-messages')) {
        postedBodies.push(JSON.parse(String(init?.body ?? '{}')));
      }
      return { status: 201, headers: { get: () => null } } as unknown as Response;
    }) as unknown as typeof fetch;

    const uploadPhoto = jest.fn(async () => `user-abc/${convId}/${msgId}.jpg`);

    const report = await drainConversations({
      db,
      baseUrl: 'https://api.example.test',
      deviceId: 'dev-1',
      accessToken: 'tok',
      userId: 'user-abc',
      fetchImpl,
      uploadPhoto,
    });

    expect(report.synced).toBe(2);
    expect(uploadPhoto).toHaveBeenCalledTimes(1);
    expect(postedBodies[0]).toMatchObject({
      uuid: msgId,
      image_path: `user-abc/${convId}/${msgId}.jpg`,
      scan_summary: 'Mango · Anthracnose',
    });

    const syncedLocal = listMessages(db, convId, { activeAccountId: 'user-abc' });
    expect(syncedLocal[0].cloudImagePath).toBe(`user-abc/${convId}/${msgId}.jpg`);

    const db2 = freshDb();
    await restoreConversations({
      db: db2,
      userId: 'user-abc',
      fetchRemote: async () => ({
        conversations: [
          { id: convId, title: 'Mango check', created_at: now, updated_at: now, deleted_at: null },
        ],
        messages: [
          {
            id: msgId,
            conversation_id: convId,
            role: 'user',
            kind: null,
            text: 'Check this fruit',
            verdict_json: null,
            image_path: `user-abc/${convId}/${msgId}.jpg`,
            scan_summary: 'Mango · Anthracnose',
            created_at: now,
            updated_at: now,
          },
        ],
      }),
      downloadPhoto: async () => 'file:///restored/mango.jpg',
    });

    const restored = listMessages(db2, convId, { activeAccountId: 'user-abc' });
    expect(restored[0].cloudImagePath).toBe(`user-abc/${convId}/${msgId}.jpg`);
    expect(restored[0].localImageUri).toBe('file:///restored/mango.jpg');
    expect(restored[0].scanSummary).toBe('Mango · Anthracnose');
  });

  it('schedules retry and does not post or mark synced when uploadPhoto throws a transient error', async () => {
    const db = freshDb();
    const convId = newConversationUuid();
    const msgId = newMessageUuid();
    const now = '2026-11-27T04:00:00.000Z';

    insertConversation(db, {
      uuid: convId,
      title: 'Mango check',
      deviceId: 'dev-1',
      createdAt: now,
      updatedAt: now,
      accountId: 'user-abc',
    });
    insertMessage(db, {
      uuid: msgId,
      conversationId: convId,
      role: 'user',
      kind: null,
      text: 'Check this fruit',
      verdictJson: null,
      localImageUri: 'data:image/jpeg;base64,aGVsbG8=',
      scanSummary: 'Mango · Anthracnose',
      createdAt: now,
      accountId: 'user-abc',
    });

    const postedUrls: string[] = [];
    const fetchImpl = jest.fn(async (url: string) => {
      postedUrls.push(String(url));
      return { status: 201, headers: { get: () => null } } as unknown as Response;
    }) as unknown as typeof fetch;

    const uploadPhoto = jest.fn(async () => {
      throw new Error('storage 503');
    });

    const report = await drainConversations({
      db,
      baseUrl: 'https://api.example.test',
      deviceId: 'dev-1',
      accessToken: 'tok',
      userId: 'user-abc',
      fetchImpl,
      uploadPhoto,
      now: () => new Date(now),
    });

    expect(report).toEqual({ attempted: 2, synced: 1, failed: 1, sessionExpired: false });
    expect(postedUrls).toEqual(['https://api.example.test/v1/conversations']);

    const msgs = listMessages(db, convId, { activeAccountId: 'user-abc' });
    expect(msgs[0].syncStatus).toBe('pending');
    expect(msgs[0].syncErrorCode).toBe('photo_upload_error');
    expect(msgs[0].retryCount).toBe(1);
    expect(msgs[0].cloudImagePath).toBeNull();
  });
});

describe('chatPhotoStorage helpers', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns null when supabaseClient is unavailable (offline/test)', async () => {
    jest.spyOn(supabaseMod, 'supabaseClient').mockReturnValue(null);
    const photoStore: PhotoStore = {
      copyToOwned: jest.fn(async uri => uri),
      deleteOwned: jest.fn(async () => {}),
      cleanupOrphans: jest.fn(async () => 0),
    };

    await expect(
      uploadChatPhoto({
        userId: 'u1',
        conversationId: 'c1',
        messageId: 'm1',
        localUri: 'data:image/jpeg;base64,aGVsbG8=',
      }),
    ).resolves.toBeNull();

    await expect(
      downloadChatPhotoToLocal({ cloudPath: 'u1/c1/m1.jpg', photoStore }),
    ).resolves.toBeNull();
  });

  it('uploads data URIs and file URIs to chat-photos and downloads signed URLs into PhotoStore', async () => {
    const upload = jest.fn(async () => ({ error: null }));
    const createSignedUrl = jest.fn(async () => ({
      data: { signedUrl: 'https://storage.example.test/signed-photo.jpg' },
      error: null,
    }));
    jest.spyOn(supabaseMod, 'supabaseClient').mockReturnValue({
      storage: {
        from: jest.fn(() => ({ upload, createSignedUrl })),
      },
    } as unknown as ReturnType<typeof supabaseMod.supabaseClient>);

    const dataPath = await uploadChatPhoto({
      userId: 'u1',
      conversationId: 'c1',
      messageId: 'm1',
      localUri: 'data:image/png;base64,aGVsbG8=',
    });
    expect(dataPath).toBe('u1/c1/m1.png');
    expect(upload).toHaveBeenCalledWith(
      'u1/c1/m1.png',
      expect.any(Uint8Array),
      { contentType: 'image/png', upsert: true },
    );

    const readSpy = FileSystem.readAsStringAsync as jest.Mock;
    readSpy.mockResolvedValueOnce('aGVsbG8=');
    const filePath = await uploadChatPhoto({
      userId: 'u1',
      conversationId: 'c1',
      messageId: 'm2',
      localUri: 'file:///photos/mango.webp',
    });
    expect(filePath).toBe('u1/c1/m2.webp');
    expect(readSpy).toHaveBeenCalledWith('file:///photos/mango.webp', { encoding: 'base64' });

    const photoStore: PhotoStore = {
      copyToOwned: jest.fn(async () => 'file:///owned/restored.jpg'),
      deleteOwned: jest.fn(async () => {}),
      cleanupOrphans: jest.fn(async () => 0),
    };
    const localUri = await downloadChatPhotoToLocal({
      cloudPath: 'u1/c1/m1.png',
      photoStore,
    });
    expect(createSignedUrl).toHaveBeenCalledWith('u1/c1/m1.png', 120);
    expect(photoStore.copyToOwned).toHaveBeenCalledWith('https://storage.example.test/signed-photo.jpg');
    expect(localUri).toBe('file:///owned/restored.jpg');
  });

  it('throws on transient storage upload error and returns null when local file cannot be read', async () => {
    const upload = jest.fn(async () => ({ error: { message: 'storage unavailable' } }));
    jest.spyOn(supabaseMod, 'supabaseClient').mockReturnValue({
      storage: {
        from: jest.fn(() => ({ upload })),
      },
    } as unknown as ReturnType<typeof supabaseMod.supabaseClient>);

    await expect(
      uploadChatPhoto({
        userId: 'u1',
        conversationId: 'c1',
        messageId: 'm1',
        localUri: 'data:image/jpeg;base64,aGVsbG8=',
      }),
    ).rejects.toThrow('storage unavailable');

    const readSpy = FileSystem.readAsStringAsync as jest.Mock;
    readSpy.mockRejectedValueOnce(new Error('ENOENT'));
    await expect(
      uploadChatPhoto({
        userId: 'u1',
        conversationId: 'c1',
        messageId: 'm2',
        localUri: 'file:///missing/photo.jpg',
      }),
    ).resolves.toBeNull();
  });

  it('downloads signed URL to cacheDirectory and deletes temp file on native', async () => {
    const createSignedUrl = jest.fn(async () => ({
      data: { signedUrl: 'https://storage.example.test/native-signed.png' },
      error: null,
    }));
    jest.spyOn(supabaseMod, 'supabaseClient').mockReturnValue({
      storage: {
        from: jest.fn(() => ({ createSignedUrl })),
      },
    } as unknown as ReturnType<typeof supabaseMod.supabaseClient>);

    const mutableFs = FileSystem as unknown as {
      cacheDirectory: string | null;
      downloadAsync: jest.Mock;
      deleteAsync: jest.Mock;
    };
    mutableFs.cacheDirectory = 'file:///cache/';
    mutableFs.downloadAsync.mockClear();
    mutableFs.deleteAsync.mockClear();

    const photoStore: PhotoStore = {
      copyToOwned: jest.fn(async () => 'file:///documents/photos/restored-native.png'),
      deleteOwned: jest.fn(async () => {}),
      cleanupOrphans: jest.fn(async () => 0),
    };

    try {
      const localUri = await downloadChatPhotoToLocal({
        cloudPath: 'u1/c1/m1.png',
        photoStore,
      });

      expect(localUri).toBe('file:///documents/photos/restored-native.png');
      expect(mutableFs.downloadAsync).toHaveBeenCalledTimes(1);
      const [signedArg, tempArg] = mutableFs.downloadAsync.mock.calls[0];
      expect(signedArg).toBe('https://storage.example.test/native-signed.png');
      expect(tempArg).toMatch(/^file:\/\/\/cache\/chat-photo-.*\.png$/);
      expect(photoStore.copyToOwned).toHaveBeenCalledWith(tempArg);
      expect(mutableFs.deleteAsync).toHaveBeenCalledWith(tempArg, { idempotent: true });
    } finally {
      mutableFs.cacheDirectory = null;
    }
  });
});
