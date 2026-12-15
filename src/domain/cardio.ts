import type { CardioEntry, Session } from './types';
import { addDays, isoDate, startOfWeek } from './util';

export function cardioByDate(entries: CardioEntry[]): Map<string, CardioEntry[]> {
  const m = new Map<string, CardioEntry[]>();
  for (const e of entries) {
    const list = m.get(e.date) ?? [];
    list.push(e);
    m.set(e.date, list);
  }
  return m;
}

/** Total cardio minutes in the Mon–Sun week containing `day`. */
export function weekCardioMinutes(entries: CardioEntry[], day: Date): number {
  const start = startOfWeek(day);
  const from = isoDate(start);
  const to = isoDate(addDays(start, 6));
  return entries.filter((e) => e.date >= from && e.date <= to).reduce((a, e) => a + e.minutes, 0);
}

export function strengthDates(history: Session[]): Map<string, Session[]> {
  const m = new Map<string, Session[]>();
  for (const s of history) {
    if (!s.finishedAt) continue;
    const d = isoDate(s.startedAt);
    const list = m.get(d) ?? [];
    list.push(s);
    m.set(d, list);
  }
  return m;
}

/** 6×7 grid of dates covering the month (weeks start on Monday). */
export function monthGrid(year: number, month: number): Date[] {
  const first = new Date(year, month, 1);
  const start = startOfWeek(first);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}
