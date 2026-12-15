import { useState } from 'preact/hooks';
import { cardioByDate, monthGrid, strengthDates, weekCardioMinutes } from '../domain/cardio';
import { isoDate, parseIsoDate } from '../domain/util';
import { fmtDate, t } from '../i18n';
import { addCardio, deleteCardio } from '../store/actions';
import { data } from '../store/store';
import { NumInput } from './common';

export function CalendarScreen() {
  const today = new Date();
  const [month, setMonth] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [selected, setSelected] = useState(isoDate(today));
  const { cardio, history, settings } = data.value;
  const byDate = cardioByDate(cardio);
  const strength = strengthDates(history);
  const days = monthGrid(month.y, month.m);
  const todayIso = isoDate(today);

  const selDate = parseIsoDate(selected);
  const weekMin = weekCardioMinutes(cardio, selDate);
  const goal = settings.weeklyCardioGoalMin;
  const weekdays = Array.from({ length: 7 }, (_, i) => fmtDate(new Date(2024, 0, 1 + i), { weekday: 'narrow' }));

  const shift = (d: number) => {
    const x = new Date(month.y, month.m + d, 1);
    setMonth({ y: x.getFullYear(), m: x.getMonth() });
  };

  return (
    <div class="screen">
      <header class="screen-head row-between">
        <button class="icon-btn" aria-label="Previous month" onClick={() => shift(-1)}>
          ‹
        </button>
        <h1>{fmtDate(new Date(month.y, month.m, 1), { month: 'long', year: 'numeric' })}</h1>
        <button class="icon-btn" aria-label="Next month" onClick={() => shift(1)}>
          ›
        </button>
      </header>

      <div class="cal-grid" role="grid">
        {weekdays.map((w, i) => (
          <div key={`h${i}`} class="cal-wd">
            {w}
          </div>
        ))}
        {days.map((d) => {
          const iso = isoDate(d);
          const c = byDate.get(iso) ?? [];
          const st = strength.get(iso) ?? [];
          const mins = c.reduce((a, e) => a + e.minutes, 0);
          const cls = [
            'cal-day',
            d.getMonth() !== month.m ? 'other' : '',
            iso === todayIso ? 'today' : '',
            iso === selected ? 'sel' : '',
          ].join(' ');
          return (
            <button key={iso} class={cls} onClick={() => setSelected(iso)} aria-label={iso}>
              <span class="cal-num">{d.getDate()}</span>
              <span class="cal-marks">
                {st.map((s) => (
                  <span key={s.id} class="mark-strength">
                    {s.workoutId}
                  </span>
                ))}
                {mins > 0 && <span class="mark-cardio">{mins}</span>}
              </span>
            </button>
          );
        })}
      </div>

      <section class="card">
        <div class="row-between">
          <strong>{t('cal.week')}</strong>
          <span class="mono">{t('cal.goal', { min: weekMin, goal })}</span>
        </div>
        <div class="progress">
          <div class={weekMin >= goal ? 'full' : ''} style={{ width: `${Math.min(100, (weekMin / goal) * 100)}%` }} />
        </div>
      </section>

      <DayPanel date={selected} />
    </div>
  );
}

function DayPanel({ date }: { date: string }) {
  const { cardio, history, settings } = data.value;
  const entries = cardio.filter((c) => c.date === date);
  const sessions = history.filter((s) => s.finishedAt && isoDate(s.startedAt) === date);
  const [type, setType] = useState(settings.cardioTypes[0] ?? '');
  const [minutes, setMinutes] = useState<number | null>(30);
  const [note, setNote] = useState('');

  return (
    <section class="card">
      <h2>{fmtDate(parseIsoDate(date), { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
      {entries.length === 0 && sessions.length === 0 && <p class="muted">{t('cal.nothing')}</p>}
      {sessions.map((s) => (
        <div key={s.id} class="list-row">
          <span class="mark-strength">{s.workoutId}</span>
          <span>
            {t('cal.strength')}: {s.workoutName}
          </span>
        </div>
      ))}
      {entries.map((c) => (
        <div key={c.id} class="list-row">
          <span class="mark-cardio">{c.minutes}</span>
          <span class="grow">
            {c.type}
            {c.note && <span class="muted small"> — {c.note}</span>}
          </span>
          <button class="icon-btn" aria-label={t('common.delete')} onClick={() => deleteCardio(c.id)}>
            🗑
          </button>
        </div>
      ))}

      <h3>{t('cal.add')}</h3>
      <div class="chips">
        {settings.cardioTypes.map((ct) => (
          <button key={ct} class={`chip ${type === ct ? 'on' : ''}`} onClick={() => setType(ct)}>
            {ct}
          </button>
        ))}
      </div>
      <div class="row-gap">
        <label class="field grow">
          <span>{t('cal.minutes')}</span>
          <NumInput value={minutes} onChange={setMinutes} label={t('cal.minutes')} />
        </label>
        <div class="btn-group">
          {[20, 30, 45, 60].map((m) => (
            <button key={m} class="btn small" onClick={() => setMinutes(m)}>
              {m}
            </button>
          ))}
        </div>
      </div>
      <label class="field">
        <span>{t('cal.note')}</span>
        <input type="text" value={note} onInput={(e) => setNote((e.currentTarget as HTMLInputElement).value)} />
      </label>
      <button
        class="btn primary"
        disabled={!type || !minutes || minutes <= 0}
        onClick={() => {
          addCardio({ date, type, minutes: minutes!, note: note.trim() || undefined });
          setNote('');
        }}
      >
        {t('common.save')}
      </button>
    </section>
  );
}
