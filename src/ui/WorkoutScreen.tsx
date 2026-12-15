import { useState } from 'preact/hooks';
import { lastDoneAt, suggestNextWorkout } from '../domain/session';
import { fmtDate, t } from '../i18n';
import { startSession } from '../store/actions';
import { activePlan, data } from '../store/store';
import { SessionView } from './SessionView';

export function WorkoutScreen() {
  if (data.value.activeSession) return <SessionView />;
  return <WorkoutPicker />;
}

function WorkoutPicker() {
  const plan = activePlan.value;
  const { history, settings, targets } = data.value;
  const next = suggestNextWorkout(plan, history);
  const [selected, setSelected] = useState(next?.id ?? plan.workouts[0]?.id);
  const [sets, setSets] = useState(settings.setCount);
  const workout = plan.workouts.find((w) => w.id === selected);
  const targetCount = workout ? workout.exercises.filter((e) => targets[e.id]).length : 0;

  return (
    <div class="screen">
      <header class="screen-head">
        <h1>{t('workout.choose')}</h1>
        <p class="muted">
          {plan.name} · {t(`plan.kind.${plan.kind}`)}
        </p>
      </header>

      <div class="workout-list">
        {plan.workouts.map((w) => {
          const last = lastDoneAt(plan, w.id, history);
          return (
            <button
              key={w.id}
              class={`workout-card ${selected === w.id ? 'selected' : ''}`}
              onClick={() => setSelected(w.id)}
              aria-pressed={selected === w.id}
            >
              <span class="workout-letter">{w.id}</span>
              <span class="workout-info">
                <strong>{w.name}</strong>
                {w.subtitle && <span class="muted">{w.subtitle}</span>}
                <span class="muted small">
                  {t('workout.exercises', { n: w.exercises.length })} ·{' '}
                  {last ? t('workout.lastDone', { date: fmtDate(last, { weekday: 'short', day: 'numeric', month: 'short' }) }) : t('workout.never')}
                </span>
              </span>
              {next?.id === w.id && <span class="badge">{t('workout.upNext')}</span>}
            </button>
          );
        })}
      </div>

      <section class="card">
        <div class="row-between">
          <div>
            <strong>{t('workout.sets')}</strong>
            <div class="muted small">{t('workout.setsHint')}</div>
          </div>
          <div class="segmented" role="group" aria-label={t('workout.sets')}>
            {[3, 4, 5].map((n) => (
              <button key={n} class={sets === n ? 'on' : ''} onClick={() => setSets(n)} aria-pressed={sets === n}>
                {n}
              </button>
            ))}
          </div>
        </div>
        {targetCount > 0 && <p class="accent small">✦ {t('workout.targetsReady', { n: targetCount })}</p>}
      </section>

      {workout && (
        <button
          class="btn primary big"
          disabled={workout.exercises.length === 0}
          onClick={() => startSession(workout.id, sets)}
        >
          {t('workout.start', { name: workout.name })}
        </button>
      )}
    </div>
  );
}
