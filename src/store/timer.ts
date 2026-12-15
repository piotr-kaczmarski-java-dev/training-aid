/**
 * Rest timer. Stored as an absolute end time (not a ticking counter), so it stays correct
 * when the phone sleeps, the tab is throttled, or the app is reloaded mid-rest.
 */
import { signal } from '@preact/signals';
import { beep, notifyInBackground, vibrate } from '../platform/device';
import { t } from '../i18n';
import { data, update } from './store';

/** Ticks while the app is open; components read it to re-render clocks. */
export const now = signal(Date.now());
/** Set briefly after a rest finishes, to show the "Go!" state. */
export const restJustEnded = signal(false);

let alertedEndAt: number | null = null;
let endedTimer: ReturnType<typeof setTimeout> | undefined;

export function remainingMs(at = now.value): number {
  const tm = data.value.timer;
  if (tm.pausedRemainingMs !== null) return tm.pausedRemainingMs;
  if (tm.endAt === null) return 0;
  return Math.max(0, tm.endAt - at);
}

export function isRunning(): boolean {
  return data.value.timer.endAt !== null;
}

export function isActive(): boolean {
  const tm = data.value.timer;
  return tm.endAt !== null || tm.pausedRemainingMs !== null;
}

export function startRest(sec: number, label?: string): void {
  restJustEnded.value = false;
  update((d) => {
    d.timer = { endAt: Date.now() + sec * 1000, durationSec: sec, pausedRemainingMs: null, label };
  });
}

export function pauseRest(): void {
  const ms = remainingMs(Date.now());
  update((d) => {
    d.timer.endAt = null;
    d.timer.pausedRemainingMs = ms;
  });
}

export function resumeRest(): void {
  update((d) => {
    const ms = d.timer.pausedRemainingMs ?? d.timer.durationSec * 1000;
    d.timer.endAt = Date.now() + ms;
    d.timer.pausedRemainingMs = null;
  });
}

export function adjustRest(deltaSec: number): void {
  update((d) => {
    if (d.timer.endAt !== null) d.timer.endAt = Math.max(Date.now(), d.timer.endAt + deltaSec * 1000);
    else if (d.timer.pausedRemainingMs !== null)
      d.timer.pausedRemainingMs = Math.max(0, d.timer.pausedRemainingMs + deltaSec * 1000);
    d.timer.durationSec = Math.max(5, d.timer.durationSec + deltaSec);
  });
}

export function stopRest(): void {
  restJustEnded.value = false;
  update((d) => {
    d.timer.endAt = null;
    d.timer.pausedRemainingMs = null;
  });
}

function onEnded(endAt: number): void {
  alertedEndAt = endAt;
  const s = data.value.settings;
  // Silently clear rests that ended long ago (e.g. app reopened later).
  if (Date.now() - endAt < 10_000) {
    if (s.sound) beep();
    if (s.vibrate) vibrate();
    if (s.notifyRestEnd) void notifyInBackground(t('timer.notifyTitle'), data.value.timer.label ?? '');
    restJustEnded.value = true;
    clearTimeout(endedTimer);
    endedTimer = setTimeout(() => (restJustEnded.value = false), 6000);
  }
  update((d) => {
    d.timer.endAt = null;
  });
}

function tick(): void {
  now.value = Date.now();
  const endAt = data.value.timer.endAt;
  if (endAt !== null && now.value >= endAt && alertedEndAt !== endAt) onEnded(endAt);
}

if (typeof window !== 'undefined') {
  setInterval(tick, 250);
  document.addEventListener('visibilitychange', tick);
}
