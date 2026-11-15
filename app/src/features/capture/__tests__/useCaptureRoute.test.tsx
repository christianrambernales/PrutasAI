import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { useCaptureRoute, type CaptureRoute } from '../useCaptureRoute';
import { freshDb, seededDb } from '../../../core/db/testing/scanFixtures';
import { insertScan, countScans } from '../../../core/db/repositories/scans';
import {
  getMonitoringSession,
  getMonitoringSessionLabel,
} from '../../../core/db/repositories/monitoring';
import manifest from '../../../core/ml/manifest.json';
import type { SqlDriver } from '../../../core/db/driver';
import type { Route, CaptureTarget } from '../../../navigation/navState';
import type { PhotoStore } from '../../../core/files/photoStore';

const PLACE = { label: 'Los Baños', latitude: 14.17891, longitude: 121.24321 };

class MockPhotoStore implements PhotoStore {
  copyToOwned = jest.fn(async (uri: string) => `file:///owned/${uri.split('/').pop()}`);
  deleteOwned = jest.fn(async () => {});
  cleanupOrphans = jest.fn(async (_referencedURIs: Set<string>) => 0);
}

function run(
  db: SqlDriver,
  photoStore: PhotoStore,
  savedLocation: typeof PLACE | null,
  replace: (r: Route) => void,
  notify: (msg: string) => void,
  accountId: string | null = null,
  target?: CaptureTarget,
): { current: () => CaptureRoute } {
  let capture!: CaptureRoute;
  function Harness() {
    capture = useCaptureRoute({
      db,
      photoStore,
      savedLocation,
      bumpData: jest.fn(),
      replace,
      notify,
      accountId,
      target,
    });
    return null;
  }
  act(() => {
    renderer.create(<Harness />);
  });
  return { current: () => capture };
}

describe('baseline capture with explicit Save/Discard (P0-5)', () => {
  test('staging a photo copies to owned storage without inserting into SQLite until Save is pressed', async () => {
    const db = freshDb();
    const replace = jest.fn();
    const photoStore = new MockPhotoStore();
    const ref = run(db, photoStore, null, replace, jest.fn(), null, { type: 'baseline' });

    await act(async () => {
      await ref.current().onCaptured('file:///camera.jpg');
    });

    // Staged only: zero database rows and no navigation yet
    expect(countScans(db)).toBe(0);
    expect(photoStore.copyToOwned).toHaveBeenCalledWith('file:///camera.jpg');
    expect(replace).not.toHaveBeenCalled();
    expect(ref.current().stagedUri).toBe('file:///owned/camera.jpg');
    expect(ref.current().scanState.phase).toBe('no-model');

    // Explicit Save writes exactly one row and navigates to captureResult
    await act(async () => {
      await ref.current().saveScan();
    });

    const scans = db.all<{ uuid: string; image_uri: string }>('SELECT uuid, image_uri FROM scan');
    expect(scans).toHaveLength(1);
    expect(scans[0].image_uri).toBe('file:///owned/camera.jpg');
    expect(replace).toHaveBeenCalledWith({
      name: 'captureResult',
      scanId: scans[0].uuid,
      photoUri: 'file:///owned/camera.jpg',
      view: 'summary',
    });
  });

  test('discardScan leaves zero database rows and deletes the staged photo', async () => {
    const db = freshDb();
    const replace = jest.fn();
    const photoStore = new MockPhotoStore();
    const ref = run(db, photoStore, null, replace, jest.fn());

    await act(async () => {
      await ref.current().onCaptured('file:///discard-me.jpg');
    });
    expect(countScans(db)).toBe(0);

    await act(async () => {
      await ref.current().discardScan();
    });

    expect(countScans(db)).toBe(0);
    expect(photoStore.deleteOwned).toHaveBeenCalledWith('file:///owned/discard-me.jpg');
    expect(ref.current().stagedUri).toBeNull();
    expect(ref.current().scanState.phase).toBe('capturing');
    expect(replace).not.toHaveBeenCalled();
  });

  test.each([
    ['camera', 'file:///camera-source.jpg'],
    ['gallery', 'file:///gallery-source.jpg'],
  ])('%s input copies to owned storage before Save inserts into SQLite', async (_source, uri) => {
    const db = freshDb();
    const photoStore = new MockPhotoStore();
    const copyToOwned = photoStore.copyToOwned;
    const insert = jest.spyOn(db, 'all');
    const ref = run(db, photoStore, null, jest.fn(), jest.fn());

    await act(async () => {
      await ref.current().onCaptured(uri);
    });
    expect(copyToOwned).toHaveBeenCalledWith(uri);
    expect(countScans(db)).toBe(0);

    await act(async () => {
      await ref.current().saveScan();
    });

    expect(insert).toHaveBeenCalled();
    expect(copyToOwned.mock.invocationCallOrder[0]).toBeLessThan(insert.mock.invocationCallOrder[0]);
    expect(countScans(db)).toBe(1);
  });

  test('saveScan records the saved location, manual fruit selection, and manifest version', async () => {
    const db = seededDb();
    const photoStore = new MockPhotoStore();
    const ref = run(db, photoStore, PLACE, jest.fn(), jest.fn());

    await act(async () => {
      await ref.current().onCaptured('file:///photo.jpg');
      ref.current().selectManualFruit('mango');
    });
    await act(async () => {
      await ref.current().saveScan();
    });

    const rows = db.all<{ lat: number | null; lon: number | null; manifest_version: string; fruit_key: string | null }>(
      'SELECT lat, lon, manifest_version, fruit_key FROM scan',
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].lat).toBe(14.18);
    expect(rows[0].lon).toBe(121.24);
    expect(rows[0].manifest_version).toBe(manifest.manifest_version);
    expect(rows[0].fruit_key).toBe('mango');
    // Post-save state must reset so re-entering capture starts at the viewfinder
    expect(ref.current().scanState.phase).toBe('capturing');
    expect(ref.current().stagedUri).toBeNull();
    expect(ref.current().scanState.selectedFruit).toBeNull();
    expect(ref.current().scanState.savedScanId).toBeNull();
  });

  test('a signed-in capture is owned by the active local account when saved', async () => {
    const db = freshDb();
    const ref = run(db, new MockPhotoStore(), null, jest.fn(), jest.fn(), 'account-a');

    await act(async () => {
      await ref.current().onCaptured('file:///photo.jpg');
    });
    await act(async () => {
      await ref.current().saveScan();
    });

    expect(db.get<{ account_id: string | null }>('SELECT account_id FROM scan')?.account_id).toBe('account-a');
  });

  test('saveScan insert failure preserves staged photo in review state for retry or explicit Discard', async () => {
    const db = freshDb();
    const replace = jest.fn();
    const notify = jest.fn();
    const photoStore = new MockPhotoStore();
    const ref = run(db, photoStore, null, replace, notify);

    await act(async () => {
      await ref.current().onCaptured('file:///photo.jpg');
    });

    db.exec('DROP TABLE scan'); // Force insert error on Save

    await act(async () => {
      await expect(ref.current().saveScan()).rejects.toThrow('Failed to save the captured photo.');
    });

    expect(photoStore.copyToOwned).toHaveBeenCalledWith('file:///photo.jpg');
    expect(photoStore.deleteOwned).not.toHaveBeenCalled();
    expect(ref.current().stagedUri).toBe('file:///owned/photo.jpg');
    expect(ref.current().scanState.phase).toBe('no-model');
    expect(replace).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();

    // User can still explicitly discard after a save failure
    await act(async () => {
      await ref.current().discardScan();
    });
    expect(photoStore.deleteOwned).toHaveBeenCalledWith('file:///owned/photo.jpg');
    expect(ref.current().stagedUri).toBeNull();
    expect(ref.current().scanState.phase).toBe('capturing');
  });
});

describe('checkpoint capture', () => {
  test('copies accepted image to owned storage, routes to monitoring with staged photo URI, calls NO db insert', async () => {
    const db = freshDb();
    const replace = jest.fn();
    const photoStore = new MockPhotoStore();

    const target: CaptureTarget = { type: 'checkpoint', sessionId: 'sess-123', dayNumber: 5 };
    const ref = run(db, photoStore, null, replace, jest.fn(), null, target);

    await act(async () => {
      await ref.current().onCaptured('file:///checkpoint.jpg');
    });

    expect(countScans(db)).toBe(0);
    expect(photoStore.copyToOwned).toHaveBeenCalledWith('file:///checkpoint.jpg');
    expect(photoStore.deleteOwned).not.toHaveBeenCalled();

    expect(replace).toHaveBeenCalledWith({
      name: 'monitoring',
      sessionId: 'sess-123',
      dayNumber: 5,
      stagedPhotoUri: 'file:///owned/checkpoint.jpg',
    });
  });

  test('a Day 10 gallery checkpoint stays staged and does not mutate a scan or checkpoint', async () => {
    const db = freshDb();
    const replace = jest.fn();
    const photoStore = new MockPhotoStore();
    const target: CaptureTarget = { type: 'checkpoint', sessionId: 'sess-day-10', dayNumber: 10 };
    const ref = run(db, photoStore, null, replace, jest.fn(), null, target);

    await act(async () => {
      await ref.current().onCaptured('file:///gallery-day-10.jpg');
    });

    expect(countScans(db)).toBe(0);
    expect(db.all('SELECT id FROM monitoring_checkpoint')).toEqual([]);
    expect(photoStore.deleteOwned).not.toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith({
      name: 'monitoring',
      sessionId: 'sess-day-10',
      dayNumber: 10,
      stagedPhotoUri: 'file:///owned/gallery-day-10.jpg',
    });
  });

  test('checkpoint copy failure deletes only the attempted file and stays on capture', async () => {
    const db = freshDb();
    const replace = jest.fn();
    const notify = jest.fn();
    const photoStore = new MockPhotoStore();
    photoStore.copyToOwned.mockRejectedValue(new Error('Disk full'));

    const target: CaptureTarget = { type: 'checkpoint', sessionId: 'sess-123', dayNumber: 5 };
    const ref = run(db, photoStore, null, replace, notify, null, target);

    await act(async () => {
      await expect(ref.current().onCaptured('file:///checkpoint.jpg')).rejects.toThrow(
        'Failed to save the captured photo.',
      );
    });

    expect(countScans(db)).toBe(0);
    expect(replace).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
  });

  test('monitoring baseline target prefills crop, discards cleanly, and creates labeled session on save', async () => {
    const db = seededDb();
    const replace = jest.fn();
    const photoStore = new MockPhotoStore();
    const target: CaptureTarget = { type: 'baseline', crop: 'papaya', label: 'North Plot #4' };
    const ref = run(db, photoStore, null, replace, jest.fn(), null, target);

    await act(async () => {
      await ref.current().onCaptured('file:///baseline-papaya.jpg');
    });
    expect(ref.current().scanState.selectedFruit).toBe('papaya');
    expect(countScans(db)).toBe(0);
    expect(db.all('SELECT id FROM monitoring_session')).toEqual([]);

    // Discarding before save leaves zero scan and zero monitoring session rows
    await act(async () => {
      await ref.current().discardScan();
    });
    expect(countScans(db)).toBe(0);
    expect(db.all('SELECT id FROM monitoring_session')).toEqual([]);

    // Re-capture and save creates scan, monitoring session, label, and routes to monitoring detail
    await act(async () => {
      await ref.current().onCaptured('file:///baseline-papaya-2.jpg');
    });
    let savedScanId = '';
    await act(async () => {
      savedScanId = await ref.current().saveScan();
    });

    const scans = db.all<{ uuid: string; fruit_key: string }>('SELECT uuid, fruit_key FROM scan');
    expect(scans).toHaveLength(1);
    expect(scans[0].uuid).toBe(savedScanId);
    expect(scans[0].fruit_key).toBe('papaya');

    const sessions = db.all<{ id: string; source_scan_id: string }>(
      'SELECT id, source_scan_id FROM monitoring_session',
    );
    expect(sessions).toHaveLength(1);
    expect(sessions[0].source_scan_id).toBe(savedScanId);
    await expect(getMonitoringSession(db, sessions[0].id)).resolves.not.toBeNull();
    expect(getMonitoringSessionLabel(db, sessions[0].id)).toBe('North Plot #4');
    expect(replace).toHaveBeenCalledWith({
      name: 'monitoring',
      sessionId: sessions[0].id,
    });
  });
});
