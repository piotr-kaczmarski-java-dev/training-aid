import { defaultSettings, initialData, SCHEMA_VERSION } from '../domain/seed';
import type { AppData } from '../domain/types';

export const BACKUP_TYPE = 'training-aid/backup';

/**
 * Bring any stored/imported data up to the current schema.
 * Rules: never throw away user data; fill missing fields with defaults; one step per version.
 * Add a `if (v < N)` block for every schema bump and a test in migrations.test.ts.
 */
export function migrate(raw: unknown): AppData {
  if (!raw || typeof raw !== 'object') throw new Error('Not a data object.');
  const d = raw as Partial<AppData> & { schemaVersion?: number };
  const v = typeof d.schemaVersion === 'number' ? d.schemaVersion : 1;
  if (v > SCHEMA_VERSION) throw new Error(`Data is from a newer app version (schema ${v}). Update the app first.`);

  const base = initialData();
  const out: AppData = {
    schemaVersion: SCHEMA_VERSION,
    plans: Array.isArray(d.plans) && d.plans.length > 0 ? d.plans : base.plans,
    activePlanId: typeof d.activePlanId === 'string' ? d.activePlanId : base.activePlanId,
    settings: { ...defaultSettings(), ...(d.settings ?? {}) },
    activeSession: d.activeSession ?? null,
    history: Array.isArray(d.history) ? d.history : [],
    cardio: Array.isArray(d.cardio) ? d.cardio : [],
    targets: d.targets && typeof d.targets === 'object' ? d.targets : {},
    timer: d.timer ?? base.timer,
  };
  if (!out.plans.some((p) => p.id === out.activePlanId)) out.activePlanId = out.plans[0]!.id;

  // v2 added the optional ExerciseDef.nameEn: nothing to transform, a missing value is derived from the name.
  // Future: if (v < 3) { ...transform out... }
  return out;
}

export function serializeBackup(data: AppData, now: number): string {
  return JSON.stringify({ type: BACKUP_TYPE, exportedAt: new Date(now).toISOString(), data }, null, 2);
}

/** Accepts a backup envelope or a bare AppData object. */
export function parseBackup(text: string): AppData {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('File is not valid JSON.');
  }
  const env = raw as { type?: string; data?: unknown };
  if (env?.type === BACKUP_TYPE) return migrate(env.data);
  if (env && typeof env === 'object' && 'plans' in env) return migrate(env);
  throw new Error('Not a training-aid backup file.');
}
