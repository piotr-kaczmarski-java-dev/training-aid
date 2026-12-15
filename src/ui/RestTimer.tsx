import { useRef, useState } from 'preact/hooks';
import { formatClock } from '../domain/util';
import { t } from '../i18n';
import { unlockAudio } from '../platform/device';
import { data } from '../store/store';
import {
  adjustRest,
  isActive,
  isRunning,
  now,
  pauseRest,
  remainingMs,
  restJustEnded,
  resumeRest,
  startRest,
  stopRest,
} from '../store/timer';

const PRESETS = [60, 90, 120, 180];
const POS_KEY = 'training-aid:timer-pos';
const NAV_H = 64;

interface Pos {
  side: 'left' | 'right';
  /** Distance from the viewport bottom, px. */
  bottom: number;
}

function loadPos(): Pos {
  try {
    const p = JSON.parse(localStorage.getItem(POS_KEY) ?? 'null') as Pos | null;
    if (p && (p.side === 'left' || p.side === 'right') && typeof p.bottom === 'number') return p;
  } catch {
    /* ignore */
  }
  return { side: 'right', bottom: NAV_H + 12 };
}

const clampBottom = (b: number) => Math.min(Math.max(b, NAV_H + 12), window.innerHeight - 100);

/**
 * Drag to move (snaps to the left/right edge, position remembered); tap to toggle.
 * A UI preference, so it lives in its own localStorage key, not in AppData.
 */
function useDraggable(onTap: () => void) {
  const [pos, setPos] = useState<Pos>(loadPos);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  const handlers = {
    onPointerDown: (e: PointerEvent) => {
      start.current = { x: e.clientX, y: e.clientY, moved: false };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent) => {
      const s = start.current;
      if (!s) return;
      if (!s.moved && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 8) return;
      s.moved = true;
      setDrag({ x: e.clientX, y: e.clientY });
    },
    onPointerUp: (e: PointerEvent) => {
      const s = start.current;
      start.current = null;
      setDrag(null);
      if (!s) return;
      if (!s.moved) return onTap();
      const next: Pos = {
        side: e.clientX < window.innerWidth / 2 ? 'left' : 'right',
        bottom: clampBottom(window.innerHeight - e.clientY - 38),
      };
      setPos(next);
      localStorage.setItem(POS_KEY, JSON.stringify(next));
    },
    onPointerCancel: () => {
      start.current = null;
      setDrag(null);
    },
  };

  const style = drag
    ? { left: `${drag.x - 38}px`, bottom: `${window.innerHeight - drag.y - 38}px`, right: 'auto' }
    : { [pos.side]: '12px', bottom: `calc(${clampBottom(pos.bottom)}px + env(safe-area-inset-bottom))` };
  return { handlers, style, side: pos.side, dragging: !!drag, tap: onTap };
}

/** Floating rest timer. Always reachable above the bottom nav; expands for controls. */
export function RestTimer({ showIdle }: { showIdle: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const { handlers, style, side, dragging, tap } = useDraggable(() => {
    if (restJustEnded.value) restJustEnded.value = false;
    setExpanded((x) => !x);
  });
  void now.value; // subscribe to ticks
  const active = isActive();
  const ended = restJustEnded.value;
  if (!active && !ended && !showIdle && !expanded) return null;

  const tm = data.value.timer;
  const rem = remainingMs();
  const frac = tm.durationSec > 0 ? Math.min(1, rem / (tm.durationSec * 1000)) : 0;
  const R = 22;
  const C = 2 * Math.PI * R;

  const label = ended ? t('timer.go') : active ? formatClock(Math.ceil(rem / 1000)) : '⏱';

  return (
    <div
      class={`rest-timer side-${side} ${expanded ? 'expanded' : ''} ${ended ? 'ended' : ''} ${active ? 'active' : ''} ${dragging ? 'dragging' : ''}`}
      style={style}
    >
      {expanded && (
        <div class="rest-panel" role="dialog" aria-label={t('timer.manual')}>
          <div class="rest-panel-head">
            <strong>{tm.label && active ? tm.label : t('timer.rest')}</strong>
            <button class="icon-btn" aria-label={t('common.close')} onClick={() => setExpanded(false)}>
              ✕
            </button>
          </div>
          <div class="rest-big mono">{active ? formatClock(Math.ceil(rem / 1000)) : formatClock(tm.durationSec)}</div>
          <div class="btn-group wrap">
            {PRESETS.map((p) => (
              <button
                key={p}
                class="btn small"
                onClick={() => {
                  unlockAudio();
                  startRest(p);
                }}
              >
                {p}s
              </button>
            ))}
          </div>
          <div class="btn-group">
            <button class="btn small" disabled={!active} onClick={() => adjustRest(-15)}>
              −15s
            </button>
            <button class="btn small" disabled={!active} onClick={() => adjustRest(15)}>
              +15s
            </button>
            {active &&
              (isRunning() ? (
                <button class="btn small" onClick={pauseRest}>
                  {t('timer.pause')}
                </button>
              ) : (
                <button class="btn small" onClick={resumeRest}>
                  {t('timer.resume')}
                </button>
              ))}
            <button class="btn small danger" disabled={!active} onClick={stopRest}>
              {t('timer.stop')}
            </button>
          </div>
        </div>
      )}
      <button
        class="rest-fab"
        aria-label={`${t('timer.rest')} ${label}`}
        aria-expanded={expanded}
        {...handlers}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            tap();
          }
        }}
      >
        <svg viewBox="0 0 52 52" class="ring" aria-hidden="true">
          <circle cx="26" cy="26" r={R} class="ring-bg" />
          {active && (
            <circle
              cx="26"
              cy="26"
              r={R}
              class="ring-fg"
              stroke-dasharray={C}
              stroke-dashoffset={C * (1 - frac)}
              transform="rotate(-90 26 26)"
            />
          )}
        </svg>
        <span class="rest-label mono">{label}</span>
      </button>
    </div>
  );
}
