import { freshDb, sampleScan } from '../../db/testing/scanFixtures';
import { insertScan, listTrashedScans, softDeleteScan } from '../../db/repositories/scans';
import {
  insertConversation, insertMessage, listMessages, listTrashedConversations, softDeleteConversation,
} from '../../db/repositories/conversations';
import { deleteConversationEverywhere, purgeTrash, RETENTION_DAYS } from '../purgeTrash';

const CREATED = '2026-08-01T00:00:00.000Z';

test('a conversation trashed more than 15 days ago is hard-deleted', async () => {
  const db = freshDb();
  insertConversation(db, { uuid: 'old', title: 'Old', deviceId: 'dev-1', createdAt: CREATED, updatedAt: CREATED });
  softDeleteConversation(db, 'old', '2026-08-01T00:00:00.000Z');

  const result = await purgeTrash({ db, now: () => new Date('2026-08-30T00:00:00.000Z'), deleteRemote: async () => {} });

  expect(result.purged).toBe(1);
  expect(listTrashedConversations(db)).toHaveLength(0);
});

test('a conversation trashed less than 15 days ago is left alone', async () => {
  const db = freshDb();
  insertConversation(db, { uuid: 'recent', title: 'Recent', deviceId: 'dev-1', createdAt: CREATED, updatedAt: CREATED });
  softDeleteConversation(db, 'recent', '2026-08-25T00:00:00.000Z');

  const result = await purgeTrash({ db, now: () => new Date('2026-08-30T00:00:00.000Z'), deleteRemote: async () => {} });

  expect(result.purged).toBe(0);
  expect(listTrashedConversations(db)).toHaveLength(1);
});

test('RETENTION_DAYS is 15', () => {
  expect(RETENTION_DAYS).toBe(15);
});

/**
 * The local row is the only record that the remote row is owed a delete —
 * `conversationsPastRetention` reads the local table. Deleting locally first
 * therefore made the failure unretryable: the server kept the conversation
 * forever and handed it back on the next sign-in restore.
 */
test('a remote delete failure leaves the conversation for the next sweep, without throwing', async () => {
  const db = freshDb();
  insertConversation(db, { uuid: 'old', title: 'Old', deviceId: 'dev-1', createdAt: CREATED, updatedAt: CREATED });
  softDeleteConversation(db, 'old', '2026-08-01T00:00:00.000Z');

  const result = await purgeTrash({
    db, now: () => new Date('2026-08-30T00:00:00.000Z'),
    deleteRemote: async () => { throw new Error('offline'); },
  });

  expect(result.purged).toBe(0);
  expect(listTrashedConversations(db)).toHaveLength(1);
});

test('the sweep that runs after a failed one finishes the job', async () => {
  const db = freshDb();
  insertConversation(db, { uuid: 'old', title: 'Old', deviceId: 'dev-1', createdAt: CREATED, updatedAt: CREATED });
  softDeleteConversation(db, 'old', '2026-08-01T00:00:00.000Z');
  const now = () => new Date('2026-08-30T00:00:00.000Z');

  await purgeTrash({ db, now, deleteRemote: async () => { throw new Error('offline'); } });
  const second = await purgeTrash({ db, now, deleteRemote: async () => {} });

  expect(second.purged).toBe(1);
  expect(listTrashedConversations(db)).toHaveLength(0);
});

/**
 * "Delete permanently" on the Trash screen and this sweep are the same
 * operation, and they go through the same function so they cannot drift
 * apart again: a local-only delete leaves the row on the server, which hands
 * the conversation straight back on the next sign-in restore.
 */
test('deleteConversationEverywhere removes the local rows and the remote one', async () => {
  const db = freshDb();
  insertConversation(db, { uuid: 'c1', title: 'Gone', deviceId: 'dev-1', createdAt: CREATED, updatedAt: CREATED });
  insertMessage(db, {
    uuid: 'm1', conversationId: 'c1', role: 'user', kind: null,
    text: 'hi', verdictJson: null, createdAt: CREATED,
  });
  softDeleteConversation(db, 'c1', CREATED);
  const deleted: string[] = [];

  await expect(
    deleteConversationEverywhere(db, 'c1', async uuid => { deleted.push(uuid); }),
  ).resolves.toBe(true);

  expect(deleted).toEqual(['c1']);
  expect(listTrashedConversations(db)).toHaveLength(0);
  expect(listMessages(db, 'c1')).toHaveLength(0);
});

test('deleteConversationEverywhere keeps the local rows when the remote call fails', async () => {
  const db = freshDb();
  insertConversation(db, { uuid: 'c1', title: 'Gone', deviceId: 'dev-1', createdAt: CREATED, updatedAt: CREATED });
  insertMessage(db, {
    uuid: 'm1', conversationId: 'c1', role: 'user', kind: null,
    text: 'hi', verdictJson: null, createdAt: CREATED,
  });
  softDeleteConversation(db, 'c1', CREATED);

  // Reported, not thrown: the caller decides what a pending delete means, and
  // for the sweep it means "try again next time".
  await expect(
    deleteConversationEverywhere(db, 'c1', async () => { throw new Error('offline'); }),
  ).resolves.toBe(false);

  expect(listTrashedConversations(db)).toHaveLength(1);
  expect(listMessages(db, 'c1')).toHaveLength(1);
});

test('scoped permanent delete never contacts remote or deletes another account conversation', async () => {
  const db = freshDb();
  insertConversation(db, {
    uuid: 'account-b', title: 'Private', deviceId: 'dev-1',
    createdAt: CREATED, updatedAt: CREATED, accountId: 'b',
  });
  softDeleteConversation(db, 'account-b', CREATED, { activeAccountId: 'b' });
  const deleteRemote = jest.fn(async () => {});

  await expect(deleteConversationEverywhere(
    db, 'account-b', deleteRemote, { activeAccountId: 'a' },
  )).resolves.toBe(false);
  expect(deleteRemote).not.toHaveBeenCalled();
  expect(listTrashedConversations(db, { activeAccountId: 'b' })).toHaveLength(1);
});

test('the retention sweep deletes the remote row for every purged conversation', async () => {
  const db = freshDb();
  insertConversation(db, { uuid: 'old', title: 'Old', deviceId: 'dev-1', createdAt: CREATED, updatedAt: CREATED });
  softDeleteConversation(db, 'old', '2026-08-01T00:00:00.000Z');
  const deleted: string[] = [];

  await purgeTrash({
    db,
    now: () => new Date('2026-08-30T00:00:00.000Z'),
    deleteRemote: async uuid => { deleted.push(uuid); },
  });

  expect(deleted).toEqual(['old']);
});

test('the retention sweep also hard-deletes trashed scans older than 15 days and keeps newer ones', async () => {
  const db = freshDb();
  insertScan(db, sampleScan({ uuid: 'old-scan', imageUri: 'file:///app/photos/old.jpg', isOwnedPhoto: true }));
  insertScan(db, sampleScan({ uuid: 'new-scan', imageUri: 'file:///app/photos/new.jpg', isOwnedPhoto: true }));
  softDeleteScan(db, 'old-scan', '2026-08-01T00:00:00.000Z');
  softDeleteScan(db, 'new-scan', '2026-08-25T00:00:00.000Z');

  const deletedFiles: string[] = [];
  const deletedRemoteScans: string[] = [];
  const mockStore = {
    copyToOwned: async () => '',
    deleteOwned: async (uri: string) => { deletedFiles.push(uri); },
    cleanupOrphans: async () => 0,
  };

  const result = await purgeTrash({
    db,
    now: () => new Date('2026-08-30T00:00:00.000Z'),
    photoStore: mockStore,
    deleteRemoteScan: async uuid => { deletedRemoteScans.push(uuid); },
  });

  expect(result.purged).toBe(1);
  expect(deletedRemoteScans).toEqual(['old-scan']);
  expect(deletedFiles).toEqual(['file:///app/photos/old.jpg']);
  expect(listTrashedScans(db).map(s => s.id)).toEqual(['new-scan']);
});

test('scoped purgeTrash only sweeps active account rows and leaves other account trashed rows untouched', async () => {
  const db = freshDb();
  insertConversation(db, {
    uuid: 'conv-a', title: 'Chat A', deviceId: 'dev-1',
    createdAt: CREATED, updatedAt: CREATED, accountId: 'acct-a',
  });
  insertConversation(db, {
    uuid: 'conv-b', title: 'Chat B', deviceId: 'dev-1',
    createdAt: CREATED, updatedAt: CREATED, accountId: 'acct-b',
  });
  softDeleteConversation(db, 'conv-a', '2026-08-01T00:00:00.000Z', { activeAccountId: 'acct-a' });
  softDeleteConversation(db, 'conv-b', '2026-08-01T00:00:00.000Z', { activeAccountId: 'acct-b' });

  insertScan(db, sampleScan({
    uuid: 'scan-a', imageUri: 'file:///app/photos/a.jpg', isOwnedPhoto: true, accountId: 'acct-a',
  }));
  insertScan(db, sampleScan({
    uuid: 'scan-b', imageUri: 'file:///app/photos/b.jpg', isOwnedPhoto: true, accountId: 'acct-b',
  }));
  softDeleteScan(db, 'scan-a', '2026-08-01T00:00:00.000Z', { activeAccountId: 'acct-a' });
  softDeleteScan(db, 'scan-b', '2026-08-01T00:00:00.000Z', { activeAccountId: 'acct-b' });

  const deletedConversations: string[] = [];
  const deletedScans: string[] = [];
  const deletedFiles: string[] = [];

  const result = await purgeTrash({
    db,
    scope: { activeAccountId: 'acct-a' },
    now: () => new Date('2026-08-30T00:00:00.000Z'),
    deleteRemote: async uuid => { deletedConversations.push(uuid); },
    deleteRemoteScan: async uuid => { deletedScans.push(uuid); },
    photoStore: {
      copyToOwned: async () => '',
      deleteOwned: async uri => { deletedFiles.push(uri); },
      cleanupOrphans: async () => 0,
    },
  });

  expect(result.purged).toBe(2);
  expect(deletedConversations).toEqual(['conv-a']);
  expect(deletedScans).toEqual(['scan-a']);
  expect(deletedFiles).toEqual(['file:///app/photos/a.jpg']);

  expect(listTrashedConversations(db, { activeAccountId: 'acct-a' })).toHaveLength(0);
  expect(listTrashedScans(db, { activeAccountId: 'acct-a' })).toHaveLength(0);
  expect(listTrashedConversations(db, { activeAccountId: 'acct-b' }).map(c => c.uuid)).toEqual(['conv-b']);
  expect(listTrashedScans(db, { activeAccountId: 'acct-b' }).map(s => s.id)).toEqual(['scan-b']);
});
