import { useState } from 'preact/hooks';
import { fmtSet } from '../domain/exchange';
import { activeTarget, findLastLog, sessionProgress, sessionVolume, templateFor } from '../domain/session';
import type { ExerciseDef, ExerciseLog } from '../domain/types';
import { fmtNum, formatClock, roundTo } from '../domain/util';
import { t } from '../i18n';
import {
  addSessionSet,
  discardSession,
  finishSession,
  removeSessionSet,
  setExerciseNote,
  toggleSetDone,
  updateSet,
} from '../store/actions';
import { activePlan, data } from '../store/store';
import { now } from '../store/timer';
import { NumInput, Sheet, showToast } from './common';
import { TechniqueLink } from './TechniqueLink';

export function SessionView() {
  const s = data.value.activeSession!;
  const [finishing, setFinishing] = useState(false);
  const prog = sessionProgress(s);
  const elapsed = (now.value - s.startedAt) / 1000;
  const defs = new Map<string, ExerciseDef>();
  for (const w of activePlan.value.workouts) for (const e of w.exercises) defs.set(e.id, e);

  return (
    <div class="screen session">
      <header class="session-head">
        <div class="session-title">
          <span class="workout-letter sm">{s.workoutId}</span>
          <strong>{s.workoutName}</strong>
        </div>
        <div class="stats">
          <div>
            <span class="stat-label">{t('session.time')}</span>
            <span class="stat-val mono">{formatClock(elapsed)}</span>
          </div>
          <div>
            <span class="stat-label">{t('session.sets')}</span>
            <span class="stat-val mono">
              {prog.done}/{prog.total}
            </span>
          </div>
          <div>
            <span class="stat-label">{t('session.volume')}</span>
            <span class="stat-val mono">{fmtNum(sessionVolume(s))}</span>
          </div>
          <button class="btn primary" onClick={() => setFinishing(true)}>
            {t('session.finish')}
          </button>
        </div>
        <div class="progress" aria-hidden="true">
          <div style={{ width: `${prog.total ? (prog.done / prog.total) * 100 : 0}%` }} />
        </div>
      </header>

      {s.exercises.map((ex, i) => (
        <ExerciseCard key={ex.exerciseId} ex={ex} idx={i} def={defs.get(ex.exerciseId)} />
      ))}

      <button
        class="btn ghost danger"
        onClick={() => {
          if (confirm(t('session.confirmDiscard'))) discardSession();
        }}
      >
        {t('session.discard')}
      </button>

      {finishing && <FinishSheet onClose={() => setFinishing(false)} unticked={prog.total - prog.done} />}
    </div>
  );
}

function ExerciseCard({ ex, idx, def }: { ex: ExerciseLog; idx: number; def?: ExerciseDef }) {
  const { history, targets, settings } = data.value;
  const allDone = ex.sets.length > 0 && ex.sets.every((x) => x.done);
  const [open, setOpen] = useState<boolean | null>(null);
  const [noteOpen, setNoteOpen] = useState(ex.note !== '');
  const expanded = open ?? !allDone;
  const last = findLastLog(history, ex.exerciseId);
  const target = activeTarget(targets[ex.exerciseId], last);
  const step = settings.weightStep;

  return (
    <section class={`card exercise ${allDone ? 'done' : ''}`}>
      <button class="exercise-head" onClick={() => setOpen(!expanded)} aria-expanded={expanded}>
        <span class="ex-num">{allDone ? '✓' : idx + 1}</span>
        <span class="ex-title">
          <strong>{ex.name}</strong>
          <span class="muted small">
            {[def?.group, t('session.rest', { sec: ex.restSec }), ex.perSide ? t('session.perSide') : '']
              .filter(Boolean)
              .join(' · ')}
          </span>
        </span>
        <span class="chev">{expanded ? '▾' : '▸'}</span>
      </button>

      {expanded && (
        <>
          <TechniqueLink ex={def ?? ex} />
          {last && (
            <p class="muted small last-line">
              {t('session.last', { sets: last.log.sets.map((x) => fmtSet(x, ex)).join(', ') })}
            </p>
          )}
          {target?.note && <p class="accent small">✦ {target.note}</p>}

          <div class="sets">
            {ex.sets.map((set, si) => {
              const tpl = def ? templateFor(def, si) : null;
              return (
                <div key={si} class={`set-row ${set.done ? 'done' : ''}`}>
                  <span class={`tier tier-${set.tier}`} title={tpl?.target}>
                    {t(`tier.${set.tier}`)}
                  </span>
                  <div class="weight-field">
                    <button
                      class="step"
                      aria-label="-"
                      onClick={() => updateSet(idx, si, { weight: Math.max(0, roundTo((set.weight ?? 0) - step, step / 2)) })}
                    >
                      −
                    </button>
                    <div
                      class={`input-wrap ${ex.load === 'added' ? 'has-prefix' : ''} ${ex.load === 'bodyweight' ? 'has-prefix bw' : ''}`}
                    >
                      {ex.load === 'added' && <span class="prefix">+</span>}
                      {ex.load === 'bodyweight' && <span class="prefix">{t('session.bw')}</span>}
                      <NumInput
                        value={set.weight}
                        label={t('session.weight')}
                        placeholder={t('common.kg')}
                        onChange={(v) => updateSet(idx, si, { weight: v })}
                      />
                    </div>
                    <button
                      class="step"
                      aria-label="+"
                      onClick={() => updateSet(idx, si, { weight: roundTo((set.weight ?? 0) + step, step / 2) })}
                    >
                      +
                    </button>
                  </div>
                  <div class="input-wrap reps">
                    <NumInput
                      value={set.reps}
                      label={ex.measure === 'time' ? t('session.seconds') : t('session.reps')}
                      placeholder={tpl?.target ?? ''}
                      onChange={(v) => updateSet(idx, si, { reps: v })}
                    />
                    <span class="suffix">{ex.measure === 'time' ? t('common.sec') : '×'}</span>
                  </div>
                  <button
                    class={`check ${set.done ? 'on' : ''}`}
                    aria-label={t('session.done')}
                    aria-pressed={set.done}
                    onClick={() => toggleSetDone(idx, si)}
                  >
                    ✓
                  </button>
                </div>
              );
            })}
          </div>

          <div class="row-between card-actions">
            <div class="btn-group">
              <button class="btn small" onClick={() => addSessionSet(idx)}>
                {t('session.addSet')}
              </button>
              <button class="btn small" disabled={ex.sets.length <= 1} onClick={() => removeSessionSet(idx)}>
                {t('session.removeSet')}
              </button>
            </div>
            <button class="btn small ghost" onClick={() => setNoteOpen(!noteOpen)}>
              ✎
            </button>
          </div>
          {noteOpen && (
            <textarea
              class="note"
              rows={2}
              placeholder={t('session.exNote')}
              value={ex.note}
              onInput={(e) => setExerciseNote(idx, (e.currentTarget as HTMLTextAreaElement).value)}
            />
          )}
        </>
      )}
    </section>
  );
}

function FinishSheet({ onClose, unticked }: { onClose: () => void; unticked: number }) {
  const s = data.value.activeSession!;
  const [bw, setBw] = useState<number | null>(s.bodyWeight ?? null);
  const [note, setNote] = useState(s.note);
  return (
    <Sheet title={t('session.finishTitle')} onClose={onClose}>
      {unticked > 0 && <p class="warn">{t('session.unticked', { n: unticked })}</p>}
      <label class="field">
        <span>{t('session.bodyWeight')}</span>
        <NumInput value={bw} onChange={setBw} label={t('session.bodyWeight')} />
      </label>
      <label class="field">
        <span>{t('session.note')}</span>
        <textarea rows={3} value={note} onInput={(e) => setNote((e.currentTarget as HTMLTextAreaElement).value)} />
      </label>
      <button
        class="btn primary big"
        onClick={() => {
          finishSession(bw, note);
          showToast(t('session.saved'));
        }}
      >
        {t('session.saveSession')}
      </button>
    </Sheet>
  );
}
