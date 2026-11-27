import { supabaseClient } from '../auth/supabase';
import type { SqlDriver } from '../db/driver';
import { getMonitoringSessionLabel, setMonitoringSessionLabel } from '../db/repositories/monitoring';

interface LocalSessionRow {
  id: string;
  source_scan_id: string;
  account_id: string | null;
  created_at: number;
}

interface LocalCheckpointRow {
  id: string;
  session_id: string;
  day_number: number;
  scheduled_date: number;
  completed_date: number | null;
  observation: string | null;
  note: string | null;
}

interface RemoteSessionRow {
  id: string;
  source_scan_id: string;
  label: string | null;
  created_at: string;
}

interface RemoteCheckpointRow {
  id: string;
  session_id: string;
  day_number: number;
  scheduled_date: string;
  completed_date: string | null;
  observation: string | null;
  note: string | null;
}

export interface MonitoringSyncReport {
  uploaded: number;
  restored: number;
  failed: boolean;
}

export async function syncMonitoringForAccount(options: {
  db: SqlDriver;
  userId?: string;
}): Promise<MonitoringSyncReport> {
  const { db, userId } = options;
  const report: MonitoringSyncReport = { uploaded: 0, restored: 0, failed: false };
  const supabase = supabaseClient();
  if (!supabase || !userId) return report;

  try {
    // 1. Push local monitoring sessions & checkpoints for this account
    //    (photos stay on-device; only metadata, labels, observations, and notes sync).
    const localSessions = db.all<LocalSessionRow>(
      'SELECT id, source_scan_id, account_id, created_at FROM monitoring_session WHERE account_id = ?',
      [userId],
    );

    if (localSessions.length > 0) {
      const sessionPayload = localSessions.map(s => ({
        id: s.id,
        source_scan_id: s.source_scan_id,
        user_id: userId,
        label: getMonitoringSessionLabel(db, s.id),
        created_at: new Date(s.created_at).toISOString(),
        updated_at: new Date().toISOString(),
      }));
      const { error: sessErr } = await supabase
        .from('monitoring_session')
        .upsert(sessionPayload, { onConflict: 'id' });
      if (sessErr) {
        report.failed = true;
        return report;
      }
      report.uploaded += localSessions.length;

      const sessionIds = localSessions.map(s => s.id);
      const placeholders = sessionIds.map(() => '?').join(',');
      const localCheckpoints = db.all<LocalCheckpointRow>(
        `SELECT id, session_id, day_number, scheduled_date, completed_date, observation, note
         FROM monitoring_checkpoint
         WHERE session_id IN (${placeholders})`,
        sessionIds,
      );

      if (localCheckpoints.length > 0) {
        const cpPayload = localCheckpoints.map(cp => ({
          id: cp.id,
          session_id: cp.session_id,
          user_id: userId,
          day_number: cp.day_number,
          scheduled_date: new Date(cp.scheduled_date).toISOString(),
          completed_date: cp.completed_date !== null ? new Date(cp.completed_date).toISOString() : null,
          observation: cp.observation,
          note: cp.note,
          updated_at: new Date().toISOString(),
        }));
        const { error: cpErr } = await supabase
          .from('monitoring_checkpoint')
          .upsert(cpPayload, { onConflict: 'id' });
        if (cpErr) {
          report.failed = true;
          return report;
        }
      }
    }

    // 2. Pull remote monitoring sessions & checkpoints for this account
    const { data: remoteSessions, error: fetchSessErr } = await supabase
      .from('monitoring_session')
      .select('id, source_scan_id, label, created_at')
      .order('created_at', { ascending: false });
    if (fetchSessErr) {
      report.failed = true;
      return report;
    }

    const { data: remoteCheckpoints, error: fetchCpErr } = await supabase
      .from('monitoring_checkpoint')
      .select('id, session_id, day_number, scheduled_date, completed_date, observation, note');
    if (fetchCpErr) {
      report.failed = true;
      return report;
    }

    for (const rs of (remoteSessions ?? []) as RemoteSessionRow[]) {
      const hasScan = db.get<{ uuid: string }>(
        'SELECT uuid FROM scan WHERE uuid = ? AND account_id = ?',
        [rs.source_scan_id, userId],
      );
      if (!hasScan) continue;

      const createdAtMs = Date.parse(rs.created_at);
      if (!Number.isFinite(createdAtMs)) continue;

      const inserted = db.all<{ id: string }>(
        `INSERT OR IGNORE INTO monitoring_session (id, source_scan_id, account_id, created_at)
         VALUES (?, ?, ?, ?) RETURNING id`,
        [rs.id, rs.source_scan_id, userId, createdAtMs],
      );
      if (inserted.length > 0) report.restored += 1;

      if (rs.label && !getMonitoringSessionLabel(db, rs.id)) {
        setMonitoringSessionLabel(db, rs.id, rs.label);
      }
    }

    for (const rc of (remoteCheckpoints ?? []) as RemoteCheckpointRow[]) {
      const hasSession = db.get<{ id: string }>(
        'SELECT id FROM monitoring_session WHERE id = ? AND account_id = ?',
        [rc.session_id, userId],
      );
      if (!hasSession) continue;

      const scheduledMs = Date.parse(rc.scheduled_date);
      if (!Number.isFinite(scheduledMs)) continue;
      const completedMs = rc.completed_date ? Date.parse(rc.completed_date) : null;

      const existing = db.get<{ id: string; completed_date: number | null }>(
        'SELECT id, completed_date FROM monitoring_checkpoint WHERE id = ?',
        [rc.id],
      );
      if (!existing) {
        db.all(
          `INSERT OR IGNORE INTO monitoring_checkpoint
             (id, session_id, day_number, scheduled_date, completed_date, observation, note)
           VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`,
          [rc.id, rc.session_id, rc.day_number, scheduledMs, completedMs, rc.observation, rc.note],
        );
      } else if (existing.completed_date === null && completedMs !== null) {
        db.all(
          `UPDATE monitoring_checkpoint
              SET completed_date = ?, observation = ?, note = ?
            WHERE id = ? RETURNING id`,
          [completedMs, rc.observation, rc.note, rc.id],
        );
      }
    }

    return report;
  } catch {
    report.failed = true;
    return report;
  }
}
