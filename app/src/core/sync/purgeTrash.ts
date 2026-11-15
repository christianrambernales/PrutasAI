/**
 * Hard-deletes conversations and scans past the Trash retention period. Runs
 * from whichever device happens to check first; every other device's own sweep
 * or next restore simply finds the row already gone (spec §5).
 */

import type { SqlDriver } from '../db/driver';
import {
  conversationsPastRetention,
  hardDeleteConversation,
  listTrashedConversations,
} from '../db/repositories/conversations';
import {
  listTrashedScans,
  scansPastRetention,
  type LocalAccountScope,
} from '../db/repositories/scans';
import { supabaseClient } from '../auth/supabase';
import { ExpoPhotoStore } from '../files/expoPhotoStore';
import type { PhotoStore } from '../files/photoStore';
import { purgeScanTrash } from './purgeScanTrash';

export const RETENTION_DAYS = 15;

export interface PurgeTrashOptions {
  db: SqlDriver;
  now?: () => Date;
  /** Deletes the remote row for a permanently-purged conversation, if it was ever synced. */
  deleteRemote?: (uuid: string) => Promise<void>;
  /** Photo store used to delete app-owned scan images during hard purge. */
  photoStore?: PhotoStore;
  /** Deletes the remote row for a permanently-purged scan, if it was ever synced. */
  deleteRemoteScan?: (uuid: string) => Promise<void>;
  /** Limits the retention sweep to the active account (or local unowned scope). */
  scope?: LocalAccountScope;
}

/**
 * Deletes a conversation's remote row (its messages go with it, by the
 * schema's ON DELETE CASCADE).
 */
export async function deleteConversationRemote(uuid: string): Promise<void> {
  const supabase = supabaseClient();
  if (!supabase) return;
  const { error } = await supabase.from('conversation').delete().eq('id', uuid);
  if (error) throw new Error(error.message);
}

/**
 * Deletes a scan's remote row, if the install has an active Supabase client.
 */
export async function deleteScanRemote(uuid: string): Promise<void> {
  const supabase = supabaseClient();
  if (!supabase) return;
  const { error } = await supabase.from('scan').delete().eq('id', uuid);
  if (error) throw new Error(error.message);
}

/**
 * Permanent deletion for conversations: remote first, then local rows only
 * once the remote row is gone.
 */
export async function deleteConversationEverywhere(
  db: SqlDriver,
  uuid: string,
  deleteRemote: (uuid: string) => Promise<void> = deleteConversationRemote,
  scope?: LocalAccountScope,
): Promise<boolean> {
  if (scope && !listTrashedConversations(db, scope).some(row => row.uuid === uuid)) {
    return false;
  }
  try {
    await deleteRemote(uuid);
  } catch {
    return false;
  }
  hardDeleteConversation(db, uuid, scope);
  return true;
}

export interface DeleteScanEverywhereOptions {
  photoStore?: PhotoStore;
  deleteRemote?: (uuid: string) => Promise<void>;
  scope?: LocalAccountScope;
}

/**
 * Permanent deletion for scans: remote metadata first, then local owned photo
 * and local scan row via `purgeScanTrash`.
 */
export async function deleteScanEverywhere(
  db: SqlDriver,
  uuid: string,
  options: DeleteScanEverywhereOptions = {},
): Promise<boolean> {
  const {
    photoStore = new ExpoPhotoStore(),
    deleteRemote = deleteScanRemote,
    scope,
  } = options;
  if (scope && !listTrashedScans(db, scope).some(row => row.id === uuid)) {
    return false;
  }
  try {
    await deleteRemote(uuid);
  } catch {
    return false;
  }
  try {
    await purgeScanTrash(uuid, { db, photoStore, scope });
    return true;
  } catch {
    return false;
  }
}

export async function purgeTrash(options: PurgeTrashOptions): Promise<{ purged: number }> {
  const {
    db,
    now = () => new Date(),
    deleteRemote = deleteConversationRemote,
    photoStore = new ExpoPhotoStore(),
    deleteRemoteScan = deleteScanRemote,
    scope,
  } = options;
  const cutoff = new Date(now().getTime() - RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const dueConversations = conversationsPastRetention(db, cutoff, scope);
  const dueScans = scansPastRetention(db, cutoff, scope);
  let purged = 0;

  for (const uuid of dueConversations) {
    if (await deleteConversationEverywhere(db, uuid, deleteRemote, scope)) purged += 1;
  }
  for (const uuid of dueScans) {
    if (await deleteScanEverywhere(db, uuid, { photoStore, deleteRemote: deleteRemoteScan, scope })) {
      purged += 1;
    }
  }

  return { purged };
}
