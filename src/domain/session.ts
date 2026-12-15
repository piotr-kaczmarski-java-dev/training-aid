import type {
  ExerciseDef,
  ExerciseLog,
  ExerciseTarget,
  Plan,
  Session,
  SetLog,
  SetTemplate,
  WorkoutDef,
} from './types';
import { newId } from './util';

export interface LastLog {
  session: Session;
  log: ExerciseLog;
}

/** Most recent finished session that logged at least one set of the exercise. */
export function findLastLog(history: Session[], exerciseId: string): LastLog | null {
  let best: LastLog | null = null;
  for (const s of history) {
    if (!s.finishedAt) continue;
    const log = s.exercises.find((e) => e.exerciseId === exerciseId && e.sets.length > 0);
    if (log && (!best || s.startedAt > best.session.startedAt)) best = { session: s, log };
  }
  return best;
}

/** Template for set i; sessions longer than the template repeat its last set. */
export function templateFor(def: ExerciseDef, i: number): SetTemplate {
  const t = def.sets[Math.min(i, def.sets.length - 1)];
  return t ?? { tier: 'H', target: '', defaultReps: 10 };
}

/** A target applies only if imported after the last time the exercise was logged. */
export function activeTarget(
  target: ExerciseTarget | undefined,
  last: LastLog | null,
): ExerciseTarget | undefined {
  if (!target) return undefined;
  if (last && (last.session.finishedAt ?? last.session.startedAt) > target.importedAt) return undefined;
  return target;
}

export interface Prefill {
  weight: number | null;
  reps: number | null;
  source: 'target' | 'history' | 'template';
}

/**
 * Prefill priority for set i: imported target → same set last time → template default.
 * Fields are resolved independently (a target may suggest only a weight).
 */
export function prefillSet(
  def: ExerciseDef,
  i: number,
  last: LastLog | null,
  target: ExerciseTarget | undefined,
): Prefill {
  const tpl = templateFor(def, i);
  const fromHistory = (() => {
    if (!last) return null;
    const sets = last.log.sets;
    if (sets[i]) return sets[i];
    const sameTier = [...sets].reverse().find((s) => s.tier === tpl.tier);
    return sameTier ?? sets[sets.length - 1] ?? null;
  })();
  const t = target?.sets[i] ?? null;

  let weight: number | null = fromHistory?.weight ?? null;
  let reps: number | null = fromHistory?.reps ?? tpl.defaultReps;
  let source: Prefill['source'] = fromHistory ? 'history' : 'template';
  if (t) {
    if (t.weight !== null) weight = t.weight;
    if (t.reps !== null) reps = t.reps;
    source = 'target';
  }
  return { weight, reps, source };
}

export function createExerciseLog(
  def: ExerciseDef,
  setCount: number,
  history: Session[],
  targets: Record<string, ExerciseTarget>,
): ExerciseLog {
  const last = findLastLog(history, def.id);
  const target = activeTarget(targets[def.id], last);
  const sets: SetLog[] = [];
  for (let i = 0; i < setCount; i++) {
    const p = prefillSet(def, i, last, target);
    sets.push({ tier: templateFor(def, i).tier, weight: p.weight, reps: p.reps, done: false });
  }
  return {
    exerciseId: def.id,
    name: def.name,
    load: def.load,
    measure: def.measure,
    perSide: def.perSide,
    restSec: def.restSec,
    sets,
    note: '',
  };
}

export function createSession(
  plan: Plan,
  workout: WorkoutDef,
  setCount: number,
  history: Session[],
  targets: Record<string, ExerciseTarget>,
  now: number,
): Session {
  return {
    id: newId('s'),
    planId: plan.id,
    workoutId: workout.id,
    workoutName: workout.name,
    startedAt: now,
    exercises: workout.exercises.map((d) => createExerciseLog(d, setCount, history, targets)),
    note: '',
  };
}

/** Append a set copying the previous set's values. */
export function addSet(log: ExerciseLog): ExerciseLog {
  const prev = log.sets[log.sets.length - 1];
  const set: SetLog = prev
    ? { tier: prev.tier, weight: prev.weight, reps: prev.reps, done: false }
    : { tier: 'H', weight: null, reps: null, done: false };
  return { ...log, sets: [...log.sets, set] };
}

export function removeLastSet(log: ExerciseLog): ExerciseLog {
  return { ...log, sets: log.sets.slice(0, -1) };
}

/** Volume = sum of weight × reps over done, rep-based sets. */
export function sessionVolume(s: Session): number {
  let v = 0;
  for (const e of s.exercises) {
    if (e.measure !== 'reps') continue;
    for (const set of e.sets) if (set.done) v += (set.weight ?? 0) * (set.reps ?? 0);
  }
  return Math.round(v * 10) / 10;
}

export function sessionProgress(s: Session): { done: number; total: number } {
  let done = 0;
  let total = 0;
  for (const e of s.exercises)
    for (const set of e.sets) {
      total++;
      if (set.done) done++;
    }
  return { done, total };
}

/** Keep only completed sets and exercises that have any; stamp the finish time. */
export function finalizeSession(s: Session, now: number): Session {
  return {
    ...s,
    finishedAt: now,
    exercises: s.exercises
      .map((e) => ({ ...e, sets: e.sets.filter((x) => x.done) }))
      .filter((e) => e.sets.length > 0),
  };
}

/** The workout after the most recently completed one of this plan (A → B → C → A). */
export function suggestNextWorkout(plan: Plan, history: Session[]): WorkoutDef | undefined {
  const done = history
    .filter((s) => s.planId === plan.id && s.finishedAt)
    .sort((a, b) => b.startedAt - a.startedAt)[0];
  if (!done) return plan.workouts[0];
  const idx = plan.workouts.findIndex((w) => w.id === done.workoutId);
  return plan.workouts[(idx + 1) % plan.workouts.length] ?? plan.workouts[0];
}

export function lastDoneAt(plan: Plan, workoutId: string, history: Session[]): number | null {
  let t: number | null = null;
  for (const s of history)
    if (s.planId === plan.id && s.workoutId === workoutId && s.finishedAt && (t === null || s.startedAt > t))
      t = s.startedAt;
  return t;
}
