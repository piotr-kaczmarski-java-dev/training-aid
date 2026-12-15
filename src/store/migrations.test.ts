import { describe, expect, it } from 'vitest';
import { initialData, SCHEMA_VERSION } from '../domain/seed';
import { migrate, parseBackup, serializeBackup } from './migrations';

describe('migrate', () => {
  it('fills missing fields with defaults without dropping data', () => {
    const d = migrate({ schemaVersion: 1, history: [{ id: 'x' }], settings: { setCount: 5 } });
    expect(d.history).toHaveLength(1);
    expect(d.settings.setCount).toBe(5);
    expect(d.settings.weeklyCardioGoalMin).toBe(150);
    expect(d.plans.length).toBeGreaterThan(0);
    expect(d.schemaVersion).toBe(SCHEMA_VERSION);
  });

  it('repairs a dangling activePlanId', () => {
    const d = migrate({ ...initialData(), activePlanId: 'gone' });
    expect(d.activePlanId).toBe(d.plans[0]!.id);
  });

  it('refuses data from a newer schema', () => {
    expect(() => migrate({ schemaVersion: SCHEMA_VERSION + 1 })).toThrow(/newer/);
  });
});

describe('backup', () => {
  it('round-trips', () => {
    const d = initialData();
    d.cardio.push({ id: 'c1', date: '2026-12-01', type: 'Swim', minutes: 45 });
    expect(parseBackup(serializeBackup(d, 0))).toEqual(d);
  });

  it('rejects unrelated JSON', () => {
    expect(() => parseBackup('{"hello": 1}')).toThrow(/Not a training-aid backup/);
    expect(() => parseBackup('not json')).toThrow(/not valid JSON/);
  });
});
