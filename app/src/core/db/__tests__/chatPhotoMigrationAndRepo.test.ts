import { freshDb } from '../testing/scanFixtures';
import {
  getCachedPhotoQuota,
  insertConversation,
  insertMessage,
  lastMessages,
  listMessages,
  newConversationUuid,
  newMessageUuid,
  pendingMessages,
  saveCachedPhotoQuota,
  setMessageCloudImagePath,
  setMessageLocalImageUri,
} from '../repositories/conversations';

describe('010_chat_photo_attachments migration and repository fields', () => {
  it('persists localImageUri, cloudImagePath, scanSummary, and rolling 7-day quota cache', () => {
    const db = freshDb();
    const convId = newConversationUuid();
    const msgId = newMessageUuid();
    const now = '2026-11-27T03:00:00.000Z';

    insertConversation(db, {
      uuid: convId,
      title: 'Mango leaf check',
      deviceId: 'dev-1',
      createdAt: now,
      updatedAt: now,
      accountId: 'user-123',
    });

    insertMessage(db, {
      uuid: msgId,
      conversationId: convId,
      role: 'user',
      kind: null,
      text: 'What should I watch on this mango?',
      verdictJson: null,
      localImageUri: 'file:///photos/mango-chat.jpg',
      cloudImagePath: null,
      scanSummary: 'Mango · Anthracnose (24.5% Moderate)',
      createdAt: now,
      accountId: 'user-123',
    });

    setMessageCloudImagePath(
      db,
      msgId,
      'user-123/' + convId + '/' + msgId + '.jpg',
      { activeAccountId: 'user-123' },
    );

    const rows = listMessages(db, convId, { activeAccountId: 'user-123' });
    expect(rows).toHaveLength(1);
    expect(rows[0].localImageUri).toBe('file:///photos/mango-chat.jpg');
    expect(rows[0].cloudImagePath).toBe(`user-123/${convId}/${msgId}.jpg`);
    expect(rows[0].scanSummary).toBe('Mango · Anthracnose (24.5% Moderate)');

    const last = lastMessages(db, convId, 5, { activeAccountId: 'user-123' });
    expect(last[0].localImageUri).toBe('file:///photos/mango-chat.jpg');
    expect(last[0].cloudImagePath).toBe(`user-123/${convId}/${msgId}.jpg`);
    expect(last[0].scanSummary).toBe('Mango · Anthracnose (24.5% Moderate)');

    const pending = pendingMessages(db, 10, { activeAccountId: 'user-123' });
    expect(pending[0].localImageUri).toBe('file:///photos/mango-chat.jpg');
    expect(pending[0].cloudImagePath).toBe(`user-123/${convId}/${msgId}.jpg`);
    expect(pending[0].scanSummary).toBe('Mango · Anthracnose (24.5% Moderate)');

    setMessageLocalImageUri(db, msgId, 'file:///cache/redownloaded.jpg', {
      activeAccountId: 'user-123',
    });
    const updatedRows = listMessages(db, convId, { activeAccountId: 'user-123' });
    expect(updatedRows[0].localImageUri).toBe('file:///cache/redownloaded.jpg');

    // Scope isolation: another account cannot mutate this message's paths
    setMessageCloudImagePath(db, msgId, 'evil/path.jpg', { activeAccountId: 'user-other' });
    expect(listMessages(db, convId, { activeAccountId: 'user-123' })[0].cloudImagePath).toBe(
      `user-123/${convId}/${msgId}.jpg`,
    );

    expect(getCachedPhotoQuota(db, 'user-123', Date.parse('2026-11-27T03:00:00.000Z'))).toEqual({
      used: false,
      resetAt: null,
    });

    const resetAt = '2026-12-04T03:00:00.000Z';
    saveCachedPhotoQuota(db, 'user-123', now, resetAt);
    expect(getCachedPhotoQuota(db, 'user-123', Date.parse('2026-11-29T00:00:00.000Z'))).toEqual({
      used: true,
      resetAt,
    });
    // Exact resetAt boundary -> quota has reset (used: false)
    expect(getCachedPhotoQuota(db, 'user-123', Date.parse(resetAt))).toEqual({
      used: false,
      resetAt: null,
    });
    expect(getCachedPhotoQuota(db, 'user-123', Date.parse('2026-12-05T00:00:00.000Z'))).toEqual({
      used: false,
      resetAt: null,
    });
  });
});
