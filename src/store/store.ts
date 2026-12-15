/**
 * Single app store. All persisted state is one AppData object in a signal.
 * Mutate ONLY via update(draft => ...): it clones, applies, publishes and schedules a save.
 * Data is small (KBs per session), so clone-per-change keeps things simple and safe.
 */
import { computed, signal } from '@preact/signals';
import { initialData } from '../domain/seed';
import type { AppData, Plan } from '../domain/types';
import { migrate } from './migrations';

const KEY = 'training-aid:data';

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch (e) {
    console.error('Failed to load stored data, starting fresh (stored copy kept).', e);
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) localStorage.setItem(`${KEY}:corrupt:${Date.now()}`, raw);
    } catch {
      /* ignore */
    }
  }
  return initialData();
}

export const data = signal<AppData>(load());
export const saveError = signal<string | null>(null);

let saveTimer: ReturnType<typeof setTimeout> | undefined;

export function flush(): void {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  try {
    localStorage.setItem(KEY, JSON.stringify(data.value));
    saveError.value = null;
  } catch (e) {
    saveError.value = e instanceof Error ? e.message : String(e);
  }
}

export function update(fn: (draft: AppData) => void): void {
  const next = structuredClone(data.value);
  fn(next);
  data.value = next;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 250);
}

/** Replace everything (backup restore). */
export function replaceAll(next: AppData): void {
  data.value = next;
  flush();
}

export const activePlan = computed<Plan>(
  () => data.value.plans.find((p) => p.id === data.value.activePlanId) ?? data.value.plans[0]!,
);

if (typeof window !== 'undefined') {
  // Never lose the last keystrokes when the phone locks or the tab is killed.
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
}
