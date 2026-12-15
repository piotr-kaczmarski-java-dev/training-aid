import { useState } from 'preact/hooks';
import { fmtSet } from '../domain/exchange';
import { sessionVolume } from '../domain/session';
import { fmtNum, formatClock } from '../domain/util';
import { fmtDate, t } from '../i18n';
import { deleteHistorySession } from '../store/actions';
import { data } from '../store/store';

export function HistoryScreen() {
  const sessions = [...data.value.history].filter((s) => s.finishedAt).sort((a, b) => b.startedAt - a.startedAt);
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div class="screen">
      <header class="screen-head">
        <h1>{t('hist.title')}</h1>
      </header>
      {sessions.length === 0 && <p class="muted">{t('hist.empty')}</p>}
      {sessions.map((s) => {
        const sets = s.exercises.reduce((a, e) => a + e.sets.length, 0);
        const isOpen = open === s.id;
        return (
          <section key={s.id} class="card">
            <button class="exercise-head" onClick={() => setOpen(isOpen ? null : s.id)} aria-expanded={isOpen}>
              <span class="workout-letter sm">{s.workoutId}</span>
              <span class="ex-title">
                <strong>
                  {fmtDate(s.startedAt, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} ·{' '}
                  {s.workoutName}
                </strong>
                <span class="muted small">
                  {t('hist.summary', {
                    dur: formatClock(((s.finishedAt ?? s.startedAt) - s.startedAt) / 1000),
                    sets,
                    vol: fmtNum(sessionVolume(s)),
                  })}
                </span>
              </span>
              <span class="chev">{isOpen ? '▾' : '▸'}</span>
            </button>
            {isOpen && (
              <div class="hist-detail">
                {s.bodyWeight && <p class="muted small">{t('hist.bodyWeight', { w: fmtNum(s.bodyWeight) })}</p>}
                {s.exercises.map((e) => (
                  <div key={e.exerciseId} class="hist-ex">
                    <strong>{e.name}</strong>
                    <div class="mono small">{e.sets.map((x) => `${x.tier} ${fmtSet(x, e)}`).join('  ·  ')}</div>
                    {e.note && <div class="muted small">{e.note}</div>}
                  </div>
                ))}
                {s.note && <p class="small">{s.note}</p>}
                <button
                  class="btn small ghost danger"
                  onClick={() => confirm(t('hist.confirmDelete')) && deleteHistorySession(s.id)}
                >
                  {t('common.delete')}
                </button>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
