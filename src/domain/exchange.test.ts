import { describe, expect, it } from 'vitest';
import { exportForAi, extractJson, fmtWeight, parseTargets, TARGETS_TYPE } from './exchange';
import { initialData } from './seed';

const known = new Set(['sample-a1', 'sample-a2']);

describe('parseTargets', () => {
  it('reads the documented format inside a ```json fence surrounded by chat text', () => {
    const text = `Sure! Here you go:\n\n\`\`\`json\n${JSON.stringify({
      type: TARGETS_TYPE,
      version: 1,
      targets: [{ exerciseId: 'sample-a1', sets: [{ weight: 10, reps: 20 }, null, { weight: '17,5 kg', reps: '12' }], note: 'Go up' }],
    })}\n\`\`\`\nGood luck.`;
    const r = parseTargets(text, known, 42);
    expect(r.warnings).toEqual([]);
    expect(r.targets).toEqual([
      {
        exerciseId: 'sample-a1',
        importedAt: 42,
        note: 'Go up',
        sets: [{ weight: 10, reps: 20 }, null, { weight: 17.5, reps: 12 }],
      },
    ]);
  });

  it('accepts a bare array and backticked ids, and skips unknown ids with a warning', () => {
    const r = parseTargets(
      JSON.stringify([
        { exerciseId: '`sample-a2`', sets: [{ weight: 5 }] },
        { exerciseId: 'nope', sets: [] },
      ]),
      known,
      1,
    );
    expect(r.targets.map((t) => t.exerciseId)).toEqual(['sample-a2']);
    expect(r.targets[0]!.sets[0]).toEqual({ weight: 5, reps: null });
    expect(r.warnings).toHaveLength(1);
  });

  it('rejects text without JSON and a foreign type', () => {
    expect(() => parseTargets('no json here', known, 1)).toThrow(/No valid JSON/);
    expect(() => parseTargets('{"type":"other","targets":[]}', known, 1)).toThrow(/Unexpected type/);
  });

  it('extractJson falls back to the outermost braces', () => {
    expect(extractJson('blah {"a": {"b": 1}} blah')).toEqual({ a: { b: 1 } });
  });
});

describe('exportForAi', () => {
  it('includes the answer format, plan exercise ids and logged sessions', () => {
    const d = initialData();
    d.history.push({
      id: 's1',
      planId: d.activePlanId,
      workoutId: 'A',
      workoutName: 'Workout A',
      startedAt: new Date(2026, 11, 12, 10).getTime(),
      finishedAt: new Date(2026, 11, 12, 11).getTime(),
      note: '',
      bodyWeight: 80,
      exercises: [
        {
          exerciseId: 'sample-a1',
          name: 'Barbell back squat',
          load: 'added',
          measure: 'reps',
          restSec: 150,
          note: 'easy',
          sets: [{ tier: 'H', weight: 7.5, reps: 15, done: true }],
        },
      ],
    });
    d.cardio.push({ id: 'c', date: '2026-12-14', type: 'Swim', minutes: 60 });
    const md = exportForAi(d, { sessions: 10, replyLang: 'Polish', now: new Date(2026, 11, 15).getTime() });
    expect(md).toContain(`"type": "${TARGETS_TYPE}"`);
    expect(md).toContain('`sample-a1` Barbell back squat');
    expect(md).toContain('2026-12-12 — Workout A');
    expect(md).toContain('H +7.5 kg × 15 — note: easy');
    expect(md).toContain('body weight 80 kg');
    expect(md).toContain('2026-12-14: Swim, 60 min');
    expect(md).toContain('This week: 60 / 150 min goal.');
    expect(md).toContain('Write short notes in Polish.');
  });
});

describe('fmtWeight', () => {
  it('formats by load mode', () => {
    expect(fmtWeight(5, 'added')).toBe('+5 kg');
    expect(fmtWeight(60, 'total')).toBe('60 kg');
    expect(fmtWeight(0, 'bodyweight')).toBe('BW');
    expect(fmtWeight(null, 'added')).toBe('?');
  });
});
