import { describe, expect, it } from 'vitest';
import { samplePlan } from './seed';
import {
  activeTarget,
  addSet,
  createSession,
  finalizeSession,
  findLastLog,
  prefillSet,
  sessionProgress,
  sessionVolume,
  suggestNextWorkout,
} from './session';
import type { ExerciseTarget, Session } from './types';

const plan = samplePlan();
const wA = plan.workouts[0]!;
const squat = wA.exercises[0]!;

function finished(workoutId: string, startedAt: number, sets: [number, number][], exId = squat.id): Session {
  return {
    id: `s${startedAt}`,
    planId: plan.id,
    workoutId,
    workoutName: workoutId,
    startedAt,
    finishedAt: startedAt + 3600_000,
    note: '',
    exercises: [
      {
        exerciseId: exId,
        name: 'x',
        load: 'added',
        measure: 'reps',
        restSec: 90,
        note: '',
        sets: sets.map(([weight, reps], i) => ({ tier: i < 1 ? 'L' : i < 2 ? 'M' : 'H', weight, reps, done: true })),
      },
    ],
  };
}

describe('prefill', () => {
  it('uses template defaults when there is no history', () => {
    const p = prefillSet(squat, 0, null, undefined);
    expect(p).toEqual({ weight: null, reps: 20, source: 'template' });
  });

  it('copies the same set from the most recent session', () => {
    const h = [finished('A', 1000, [[5, 20], [5, 15], [7.5, 15], [7.5, 15]]), finished('A', 500, [[1, 1]])];
    const last = findLastLog(h, squat.id);
    expect(last?.session.startedAt).toBe(1000);
    expect(prefillSet(squat, 2, last, undefined)).toMatchObject({ weight: 7.5, reps: 15, source: 'history' });
  });

  it('falls back to the last set of the same tier when the session has more sets than last time', () => {
    const last = findLastLog([finished('A', 1000, [[5, 20], [5, 15], [10, 12]])], squat.id);
    expect(prefillSet(squat, 4, last, undefined)).toMatchObject({ weight: 10, reps: 12 });
  });

  it('prefers a newer AI target, field by field', () => {
    const last = findLastLog([finished('A', 1000, [[5, 20], [5, 15], [10, 12]])], squat.id);
    const target: ExerciseTarget = { exerciseId: squat.id, importedAt: 1000 + 3600_000 + 1, sets: [null, null, { weight: 12.5, reps: null }] };
    expect(activeTarget(target, last)).toBe(target);
    expect(prefillSet(squat, 2, last, target)).toEqual({ weight: 12.5, reps: 12, source: 'target' });
    expect(prefillSet(squat, 0, last, target)).toMatchObject({ weight: 5, source: 'history' });
  });

  it('ignores a target that is older than the last logged session', () => {
    const last = findLastLog([finished('A', 5000, [[5, 20]])], squat.id);
    const target: ExerciseTarget = { exerciseId: squat.id, importedAt: 2000, sets: [{ weight: 99, reps: 1 }] };
    expect(activeTarget(target, last)).toBeUndefined();
  });
});

describe('session lifecycle', () => {
  it('creates N sets per exercise with tiers from the template', () => {
    const s = createSession(plan, wA, 4, [], {}, 123);
    expect(s.exercises).toHaveLength(wA.exercises.length);
    expect(s.exercises[0]!.sets.map((x) => x.tier)).toEqual(['L', 'M', 'H', 'H']);
    expect(s.startedAt).toBe(123);
  });

  it('addSet copies the previous values, not done', () => {
    const s = createSession(plan, wA, 3, [], {}, 0);
    const ex = { ...s.exercises[0]!, sets: s.exercises[0]!.sets.map((x) => ({ ...x, weight: 10, done: true })) };
    const out = addSet(ex);
    expect(out.sets).toHaveLength(4);
    expect(out.sets[3]).toMatchObject({ weight: 10, done: false, tier: 'H' });
  });

  it('computes volume and progress from done rep-sets only', () => {
    const s = createSession(plan, wA, 2, [], {}, 0);
    s.exercises[0]!.sets[0] = { tier: 'L', weight: 10, reps: 10, done: true };
    s.exercises[0]!.sets[1] = { tier: 'M', weight: 20, reps: 10, done: false };
    expect(sessionVolume(s)).toBe(100);
    expect(sessionProgress(s)).toEqual({ done: 1, total: wA.exercises.length * 2 });
  });

  it('finalize keeps only done sets and drops empty exercises', () => {
    const s = createSession(plan, wA, 2, [], {}, 0);
    s.exercises[0]!.sets[0]!.done = true;
    const f = finalizeSession(s, 99);
    expect(f.finishedAt).toBe(99);
    expect(f.exercises).toHaveLength(1);
    expect(f.exercises[0]!.sets).toHaveLength(1);
  });
});

describe('suggestNextWorkout', () => {
  it('starts with the first workout', () => {
    expect(suggestNextWorkout(plan, [])?.id).toBe('A');
  });
  it('rotates after the most recent session and wraps around', () => {
    expect(suggestNextWorkout(plan, [finished('A', 1, [[1, 1]]), finished('B', 2, [[1, 1]])])?.id).toBe('C');
    expect(suggestNextWorkout(plan, [finished('C', 3, [[1, 1]])])?.id).toBe('A');
  });
});
