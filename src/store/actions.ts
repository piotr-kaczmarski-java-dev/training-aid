/** User intents → state changes. UI calls these; domain logic stays in src/domain. */
import { addSet, createSession, finalizeSession, removeLastSet } from '../domain/session';
import type { CardioEntry, ExerciseDef, ExerciseTarget, Plan, SetLog, WorkoutDef } from '../domain/types';
import { newId } from '../domain/util';
import { requestPersistentStorage, setKeepAwake, unlockAudio } from '../platform/device';
import { activePlan, data, update } from './store';
import { startRest, stopRest } from './timer';

// --- Session ---------------------------------------------------------------

export function startSession(workoutId: string, setCount: number): void {
  unlockAudio();
  void requestPersistentStorage();
  const plan = activePlan.value;
  const workout = plan.workouts.find((w) => w.id === workoutId);
  if (!workout) return;
  update((d) => {
    d.activeSession = createSession(plan, workout, setCount, d.history, d.targets, Date.now());
    d.settings.setCount = setCount;
  });
  setKeepAwake(data.value.settings.keepAwake);
}

export function updateSet(exIdx: number, setIdx: number, patch: Partial<Pick<SetLog, 'weight' | 'reps'>>): void {
  update((d) => {
    const ex = d.activeSession?.exercises[exIdx];
    const set = ex?.sets[setIdx];
    if (!ex || !set) return;
    // Changing a weight carries over to later, not-yet-done sets of the same tier that had the same value.
    if (patch.weight !== undefined && patch.weight !== set.weight) {
      for (let j = setIdx + 1; j < ex.sets.length; j++) {
        const s = ex.sets[j]!;
        if (!s.done && s.tier === set.tier && s.weight === set.weight) s.weight = patch.weight;
      }
    }
    Object.assign(set, patch);
  });
}

export function toggleSetDone(exIdx: number, setIdx: number): void {
  unlockAudio();
  let startRestSec: number | null = null;
  let label = '';
  update((d) => {
    const ex = d.activeSession?.exercises[exIdx];
    const set = ex?.sets[setIdx];
    if (!ex || !set) return;
    set.done = !set.done;
    set.doneAt = set.done ? Date.now() : undefined;
    if (set.done && d.settings.autoRestTimer) {
      startRestSec = ex.restSec;
      label = ex.name;
    }
  });
  if (startRestSec !== null) startRest(startRestSec, label);
}

export function addSessionSet(exIdx: number): void {
  update((d) => {
    const ex = d.activeSession?.exercises[exIdx];
    if (ex) d.activeSession!.exercises[exIdx] = addSet(ex);
  });
}

export function removeSessionSet(exIdx: number): void {
  update((d) => {
    const ex = d.activeSession?.exercises[exIdx];
    if (ex && ex.sets.length > 1) d.activeSession!.exercises[exIdx] = removeLastSet(ex);
  });
}

export function setExerciseNote(exIdx: number, note: string): void {
  update((d) => {
    const ex = d.activeSession?.exercises[exIdx];
    if (ex) ex.note = note;
  });
}

export function finishSession(bodyWeight: number | null, note: string): void {
  update((d) => {
    if (!d.activeSession) return;
    const s = finalizeSession(d.activeSession, Date.now());
    if (bodyWeight) s.bodyWeight = bodyWeight;
    s.note = note;
    if (s.exercises.length > 0) d.history.push(s);
    d.activeSession = null;
  });
  stopRest();
  setKeepAwake(false);
}

export function discardSession(): void {
  update((d) => {
    d.activeSession = null;
  });
  stopRest();
  setKeepAwake(false);
}

export function deleteHistorySession(id: string): void {
  update((d) => {
    d.history = d.history.filter((s) => s.id !== id);
  });
}

// --- Cardio ----------------------------------------------------------------

export function addCardio(entry: Omit<CardioEntry, 'id'>): void {
  update((d) => {
    d.cardio.push({ ...entry, id: newId('c') });
  });
}

export function deleteCardio(id: string): void {
  update((d) => {
    d.cardio = d.cardio.filter((c) => c.id !== id);
  });
}

// --- AI targets --------------------------------------------------------------

export function applyTargets(targets: ExerciseTarget[]): void {
  update((d) => {
    for (const t of targets) d.targets[t.exerciseId] = t;
  });
}

export function clearTargets(): void {
  update((d) => {
    d.targets = {};
  });
}

// --- Plans -------------------------------------------------------------------

function withPlan(planId: string, fn: (p: Plan) => void): void {
  update((d) => {
    const p = d.plans.find((x) => x.id === planId);
    if (p) fn(p);
  });
}

export function selectPlan(planId: string): void {
  update((d) => {
    if (d.plans.some((p) => p.id === planId)) d.activePlanId = planId;
  });
}

/** Deep copy with fresh exercise ids (history of the original stays attached to the original). */
export function duplicatePlan(planId: string, name: string): void {
  update((d) => {
    const src = d.plans.find((p) => p.id === planId);
    if (!src) return;
    const copy: Plan = structuredClone(src);
    copy.id = newId('p');
    copy.name = name;
    for (const w of copy.workouts) for (const e of w.exercises) e.id = newId('ex');
    d.plans.push(copy);
    d.activePlanId = copy.id;
  });
}

export function deletePlan(planId: string): void {
  update((d) => {
    if (d.plans.length <= 1) return;
    d.plans = d.plans.filter((p) => p.id !== planId);
    if (d.activePlanId === planId) d.activePlanId = d.plans[0]!.id;
  });
}

export function renamePlan(planId: string, name: string): void {
  withPlan(planId, (p) => (p.name = name));
}

export function updateWorkout(planId: string, workoutId: string, patch: Partial<Pick<WorkoutDef, 'name' | 'subtitle'>>): void {
  withPlan(planId, (p) => {
    const w = p.workouts.find((x) => x.id === workoutId);
    if (w) Object.assign(w, patch);
  });
}

export function addWorkout(planId: string): void {
  withPlan(planId, (p) => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const id = [...letters].find((l) => !p.workouts.some((w) => w.id === l)) ?? newId('w');
    p.workouts.push({ id, name: `Workout ${id}`, exercises: [] });
  });
}

export function removeWorkout(planId: string, workoutId: string): void {
  withPlan(planId, (p) => {
    if (p.workouts.length > 1) p.workouts = p.workouts.filter((w) => w.id !== workoutId);
  });
}

export function saveExercise(planId: string, workoutId: string, ex: ExerciseDef): void {
  withPlan(planId, (p) => {
    const w = p.workouts.find((x) => x.id === workoutId);
    if (!w) return;
    const i = w.exercises.findIndex((e) => e.id === ex.id);
    if (i >= 0) w.exercises[i] = ex;
    else w.exercises.push(ex);
  });
}

export function removeExercise(planId: string, workoutId: string, exId: string): void {
  withPlan(planId, (p) => {
    const w = p.workouts.find((x) => x.id === workoutId);
    if (w) w.exercises = w.exercises.filter((e) => e.id !== exId);
  });
}

export function moveExercise(planId: string, workoutId: string, exId: string, dir: -1 | 1): void {
  withPlan(planId, (p) => {
    const w = p.workouts.find((x) => x.id === workoutId);
    if (!w) return;
    const i = w.exercises.findIndex((e) => e.id === exId);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= w.exercises.length) return;
    [w.exercises[i], w.exercises[j]] = [w.exercises[j]!, w.exercises[i]!];
  });
}
