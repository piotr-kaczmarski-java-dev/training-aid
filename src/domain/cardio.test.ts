import { describe, expect, it } from 'vitest';
import { monthGrid, weekCardioMinutes } from './cardio';
import { isoDate, parseNum, startOfWeek } from './util';

describe('calendar helpers', () => {
  it('weeks start on Monday', () => {
    expect(isoDate(startOfWeek(new Date(2026, 11, 13)))).toBe('2026-12-07'); // Sunday → previous Monday
    expect(isoDate(startOfWeek(new Date(2026, 11, 14)))).toBe('2026-12-14'); // Monday
  });

  it('month grid is 42 days starting on a Monday covering the 1st', () => {
    const g = monthGrid(2026, 11);
    expect(g).toHaveLength(42);
    expect(g[0]!.getDay()).toBe(1);
    expect(g.some((d) => isoDate(d) === '2026-12-01')).toBe(true);
  });

  it('sums cardio minutes within the Mon–Sun week only', () => {
    const e = [
      { id: '1', date: '2026-12-13', type: 'x', minutes: 30 }, // previous week (Sun)
      { id: '2', date: '2026-12-14', type: 'x', minutes: 60 },
      { id: '3', date: '2026-12-20', type: 'x', minutes: 30 },
    ];
    expect(weekCardioMinutes(e, new Date(2026, 11, 16))).toBe(90);
  });
});

describe('parseNum', () => {
  it('accepts comma decimals and rejects junk', () => {
    expect(parseNum('7,5')).toBe(7.5);
    expect(parseNum(' 12 ')).toBe(12);
    expect(parseNum('')).toBeNull();
    expect(parseNum('abc')).toBeNull();
  });
});
