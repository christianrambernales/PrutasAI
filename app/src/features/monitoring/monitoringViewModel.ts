import type { MonitoringSession } from '../../core/db/repositories/monitoring';
import type { StoredScan } from '../../core/db/repositories/scans';
import type { MonitoringView, MonitoringCheckpointView, MonitoringCheckpointStatus, MonitoringMissingField } from '../viewModels';

export function buildMonitoringView(
  session: MonitoringSession,
  sourceScan: StoredScan,
  now: number = Date.now()
): MonitoringView {
  // Day 1 is the persisted scan timestamp. Do not reverse-engineer it from a
  // later slot: a repaired/migrated session must retain the original baseline.
  const day1Date = session.sourceCreatedAt;
  const day1: MonitoringCheckpointView = {
    id: `base-${sourceScan.id}`,
    dayNumber: 1,
    scheduledDate: day1Date,
    completedDate: day1Date,
    status: 'completed',
    missingFields: [],
    observation: null, // Day 1 doesn't have an observation
    note: null,
    photoUri: sourceScan.imageUri,
  };

  const laterCheckpoints = session.checkpoints.map(cp => {
    // A scheduled slot is due through its calendar instant. Once that instant
    // has passed without a self-report it is incomplete; we do not infer any
    // agricultural change from either state.
    let status: MonitoringCheckpointStatus = 'due';
    if (cp.completedDate) {
      if (cp.completedDate > cp.scheduledDate) {
        status = 'completed_late';
      } else {
        status = 'completed';
      }
    } else if (now > cp.scheduledDate) {
      status = 'incomplete';
    }

    // missing fields
    const missingFields: MonitoringMissingField[] = [];
    if (!cp.completedDate) {
      missingFields.push('observation_needed');
    } else {
      if (!cp.photoUri) missingFields.push('photo_missing');
      if (!cp.note) missingFields.push('note_missing');
    }

    return {
      id: cp.id,
      dayNumber: cp.dayNumber,
      scheduledDate: cp.scheduledDate,
      completedDate: cp.completedDate,
      status,
      missingFields,
      observation: cp.observation,
      note: cp.note,
      photoUri: cp.photoUri,
    };
  });

  return {
    id: session.id,
    emoji: sourceScan.emoji,
    title: sourceScan.title,
    overallTrend: 'unavailable',
    checkpoints: [day1, ...laterCheckpoints],
  };
}

export interface SessionProgress {
  recordedCount: number;
  totalCount: number;
  percent: number;
}

export interface SessionProgressInput {
  day1RecordedAt: number | string | null | undefined;
  day5RecordedAt: number | string | null | undefined;
  day10RecordedAt: number | string | null | undefined;
}

export function computeSessionProgress(input: SessionProgressInput): SessionProgress {
  const slots = [input.day1RecordedAt, input.day5RecordedAt, input.day10RecordedAt];
  const recordedCount = slots.filter((value) => {
    if (typeof value === 'number') return Number.isFinite(value) && value > 0;
    if (typeof value === 'string') return value.trim().length > 0;
    return false;
  }).length;
  const totalCount = 3;
  return {
    recordedCount,
    totalCount,
    percent: Math.round((recordedCount / totalCount) * 100),
  };
}

export type CheckpointComparisonTrend =
  | 'improving'
  | 'worsening'
  | 'stable'
  | 'undetermined';

const STABLE_DELTA_THRESHOLD_PERCENT = 2;

export function computeCheckpointComparison(
  baselineLesionPercent: number | null | undefined,
  currentLesionPercent: number | null | undefined,
): CheckpointComparisonTrend {
  if (
    typeof baselineLesionPercent !== 'number' ||
    !Number.isFinite(baselineLesionPercent) ||
    typeof currentLesionPercent !== 'number' ||
    !Number.isFinite(currentLesionPercent)
  ) {
    return 'undetermined';
  }
  const delta = currentLesionPercent - baselineLesionPercent;
  if (delta <= -STABLE_DELTA_THRESHOLD_PERCENT) {
    return 'improving';
  }
  if (delta >= STABLE_DELTA_THRESHOLD_PERCENT) {
    return 'worsening';
  }
  return 'stable';
}
