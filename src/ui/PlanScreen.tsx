import { useState } from 'preact/hooks';
import { pyramid } from '../domain/seed';
import { englishName } from '../domain/technique';
import type { ExerciseDef, LoadMode, Measure, Tier } from '../domain/types';
import { newId } from '../domain/util';
import { t } from '../i18n';
import {
  addWorkout,
  deletePlan,
  duplicatePlan,
  moveExercise,
  removeExercise,
  removeWorkout,
  renamePlan,
  saveExercise,
  selectPlan,
  updateWorkout,
} from '../store/actions';
import { activePlan, data } from '../store/store';
import { NumInput, Sheet, Toggle } from './common';
import { TechniqueLink } from './TechniqueLink';

export function PlanScreen() {
  const plan = activePlan.value;
  const [wid, setWid] = useState(plan.workouts[0]?.id ?? '');
  const [editing, setEditing] = useState<ExerciseDef | null>(null);
  const workout = plan.workouts.find((w) => w.id === wid) ?? plan.workouts[0];

  return (
    <div class="screen">
      <header class="screen-head">
        <h1>{t('plan.title')}</h1>
      </header>

      <section class="card">
        <label class="field">
          <span>{t('plan.active')}</span>
          <select
            value={plan.id}
            onChange={(e) => {
              selectPlan((e.currentTarget as HTMLSelectElement).value);
              setWid(activePlan.value.workouts[0]?.id ?? '');
            }}
          >
            {data.value.plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <p class="muted small">
          {t(`plan.kind.${plan.kind}`)}
          {plan.description ? ` · ${plan.description}` : ''}
        </p>
        <div class="btn-group wrap">
          <button class="btn small" onClick={() => duplicatePlan(plan.id, t('plan.copyName', { name: plan.name }))}>
            {t('plan.duplicate')}
          </button>
          <button
            class="btn small"
            onClick={() => {
              const n = prompt(t('plan.namePrompt'), plan.name);
              if (n?.trim()) renamePlan(plan.id, n.trim());
            }}
          >
            {t('plan.rename')}
          </button>
          <button
            class="btn small danger"
            disabled={data.value.plans.length <= 1}
            onClick={() => confirm(t('plan.confirmDelete', { name: plan.name })) && deletePlan(plan.id)}
          >
            {t('plan.delete')}
          </button>
        </div>
        {plan.id.startsWith('sample') && <p class="muted small">{t('plan.sampleNote')}</p>}
      </section>

      <div class="tabs" role="tablist">
        {plan.workouts.map((w) => (
          <button key={w.id} role="tab" aria-selected={w.id === workout?.id} class={w.id === workout?.id ? 'on' : ''} onClick={() => setWid(w.id)}>
            {w.id}
          </button>
        ))}
        <button class="add" onClick={() => addWorkout(plan.id)}>
          {t('plan.addWorkout')}
        </button>
      </div>

      {workout && (
        <section class="card">
          <label class="field">
            <span>{t('plan.workoutName')}</span>
            <input
              type="text"
              value={workout.name}
              onChange={(e) => updateWorkout(plan.id, workout.id, { name: (e.currentTarget as HTMLInputElement).value })}
            />
          </label>
          <label class="field">
            <span>{t('plan.workoutSubtitle')}</span>
            <input
              type="text"
              value={workout.subtitle ?? ''}
              onChange={(e) => updateWorkout(plan.id, workout.id, { subtitle: (e.currentTarget as HTMLInputElement).value })}
            />
          </label>

          <ol class="ex-list">
            {workout.exercises.map((e, i) => (
              <li key={e.id} class="list-row">
                <span class="ex-num">{i + 1}</span>
                <button class="grow text-btn" onClick={() => setEditing(e)}>
                  <strong>{e.name}</strong>
                  <span class="muted small">
                    {' '}
                    · {e.sets.length}× · {e.restSec}s
                  </span>
                </button>
                <button class="icon-btn" aria-label={t('plan.moveUp')} disabled={i === 0} onClick={() => moveExercise(plan.id, workout.id, e.id, -1)}>
                  ↑
                </button>
                <button
                  class="icon-btn"
                  aria-label={t('plan.moveDown')}
                  disabled={i === workout.exercises.length - 1}
                  onClick={() => moveExercise(plan.id, workout.id, e.id, 1)}
                >
                  ↓
                </button>
                <button
                  class="icon-btn"
                  aria-label={t('common.delete')}
                  onClick={() => confirm(t('plan.confirmRemoveExercise', { name: e.name })) && removeExercise(plan.id, workout.id, e.id)}
                >
                  🗑
                </button>
              </li>
            ))}
          </ol>
          <div class="btn-group wrap">
            <button
              class="btn"
              onClick={() =>
                setEditing({ id: newId('ex'), name: '', restSec: 90, measure: 'reps', load: 'added', sets: pyramid('10-12', 12) })
              }
            >
              {t('plan.addExercise')}
            </button>
            <button
              class="btn ghost danger"
              disabled={plan.workouts.length <= 1}
              onClick={() => confirm(t('plan.confirmRemoveWorkout', { name: workout.name })) && removeWorkout(plan.id, workout.id)}
            >
              {t('plan.removeWorkout')}
            </button>
          </div>
        </section>
      )}

      {editing && workout && (
        <ExerciseEditor
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={(ex) => {
            saveExercise(plan.id, workout.id, ex);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function ExerciseEditor({ initial, onClose, onSave }: { initial: ExerciseDef; onClose: () => void; onSave: (e: ExerciseDef) => void }) {
  const [ex, setEx] = useState<ExerciseDef>(structuredClone(initial));
  const set = (patch: Partial<ExerciseDef>) => setEx({ ...ex, ...patch });
  const str = (k: 'name' | 'nameEn' | 'group' | 'equipment' | 'notes') => ({
    value: ex[k] ?? '',
    onInput: (e: Event) => set({ [k]: (e.currentTarget as HTMLInputElement).value }),
  });

  return (
    <Sheet title={initial.name || t('ex.new')} onClose={onClose}>
      <label class="field">
        <span>{t('ex.name')}</span>
        <input type="text" {...str('name')} />
      </label>
      <label class="field">
        <span>{t('ex.nameEn')}</span>
        <input type="text" placeholder={englishName({ name: ex.name })} {...str('nameEn')} />
      </label>
      <TechniqueLink ex={ex} />
      <div class="row-gap">
        <label class="field grow">
          <span>{t('ex.group')}</span>
          <input type="text" {...str('group')} />
        </label>
        <label class="field grow">
          <span>{t('ex.equipment')}</span>
          <input type="text" {...str('equipment')} />
        </label>
      </div>
      <div class="row-gap">
        <label class="field grow">
          <span>{t('ex.rest')}</span>
          <NumInput value={ex.restSec} label={t('ex.rest')} onChange={(v) => set({ restSec: Math.max(0, Math.round(v ?? 0)) })} />
        </label>
        <label class="field grow">
          <span>{t('ex.measure')}</span>
          <select value={ex.measure} onChange={(e) => set({ measure: (e.currentTarget as HTMLSelectElement).value as Measure })}>
            <option value="reps">{t('ex.measure.reps')}</option>
            <option value="time">{t('ex.measure.time')}</option>
          </select>
        </label>
      </div>
      <label class="field">
        <span>{t('ex.load')}</span>
        <select value={ex.load} onChange={(e) => set({ load: (e.currentTarget as HTMLSelectElement).value as LoadMode })}>
          <option value="added">{t('ex.load.added')}</option>
          <option value="total">{t('ex.load.total')}</option>
          <option value="bodyweight">{t('ex.load.bodyweight')}</option>
        </select>
      </label>
      <Toggle label={t('ex.perSide')} checked={!!ex.perSide} onChange={(v) => set({ perSide: v || undefined })} />

      <h3>{t('ex.sets')}</h3>
      <div class="tpl-head muted small">
        <span />
        <span>{t('ex.setTarget')}</span>
        <span>{t('ex.setDefault')}</span>
        <span />
      </div>
      {ex.sets.map((s, i) => (
        <div key={i} class="tpl-row">
          <select
            value={s.tier}
            aria-label="Tier"
            onChange={(e) => {
              const sets = [...ex.sets];
              sets[i] = { ...s, tier: (e.currentTarget as HTMLSelectElement).value as Tier };
              set({ sets });
            }}
          >
            <option value="L">L</option>
            <option value="M">M</option>
            <option value="H">H</option>
          </select>
          <input
            type="text"
            aria-label={t('ex.setTarget')}
            value={s.target}
            onInput={(e) => {
              const sets = [...ex.sets];
              sets[i] = { ...s, target: (e.currentTarget as HTMLInputElement).value };
              set({ sets });
            }}
          />
          <NumInput
            value={s.defaultReps}
            label={t('ex.setDefault')}
            onChange={(v) => {
              const sets = [...ex.sets];
              sets[i] = { ...s, defaultReps: Math.round(v ?? 0) };
              set({ sets });
            }}
          />
          <button class="icon-btn" aria-label={t('common.delete')} disabled={ex.sets.length <= 1} onClick={() => set({ sets: ex.sets.filter((_, j) => j !== i) })}>
            ✕
          </button>
        </div>
      ))}
      <button class="btn small" onClick={() => set({ sets: [...ex.sets, { ...(ex.sets[ex.sets.length - 1] ?? { tier: 'H', target: '10-12', defaultReps: 10 }) }] })}>
        {t('ex.addSetRow')}
      </button>

      <label class="field">
        <span>{t('ex.notes')}</span>
        <textarea rows={2} {...str('notes')} />
      </label>
      <div class="btn-group">
        <button class="btn ghost" onClick={onClose}>
          {t('common.cancel')}
        </button>
        <button class="btn primary" disabled={!ex.name.trim()} onClick={() => onSave({ ...ex, name: ex.name.trim(), nameEn: ex.nameEn?.trim() || undefined })}>
          {t('common.save')}
        </button>
      </div>
    </Sheet>
  );
}
