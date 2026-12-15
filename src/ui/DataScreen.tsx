import { useState } from 'preact/hooks';
import { exportForAi, fmtSet, parseTargets, type ParsedTargets } from '../domain/exchange';
import { isoDate } from '../domain/util';
import { lang, t } from '../i18n';
import { canShare, copyText, downloadText, requestNotifications, shareText } from '../platform/device';
import { applyTargets, clearTargets } from '../store/actions';
import { parseBackup, serializeBackup } from '../store/migrations';
import { data, replaceAll, saveError, update } from '../store/store';
import { NumInput, showToast, Toggle } from './common';

declare const __APP_VERSION__: string;

export function DataScreen() {
  return (
    <div class="screen">
      <header class="screen-head">
        <h1>{t('data.title')}</h1>
      </header>
      {saveError.value && <p class="warn">{t('data.saveError', { err: saveError.value })}</p>}
      <ExportAi />
      <ImportAi />
      <Backup />
      <SettingsCard />
      <section class="card">
        <h2>{t('data.about')}</h2>
        <p class="muted small">
          {t('data.version', { v: __APP_VERSION__ })} ·{' '}
          <a href="https://github.com/piotr-kaczmarski-java-dev/training-aid" target="_blank" rel="noopener">
            GitHub
          </a>
        </p>
      </section>
    </div>
  );
}

function ExportAi() {
  const [count, setCount] = useState(10);
  const [preview, setPreview] = useState(false);
  const text = () =>
    exportForAi(data.value, {
      sessions: count === 0 ? Number.MAX_SAFE_INTEGER : count,
      replyLang: lang.value === 'pl' ? 'Polish' : 'English',
      now: Date.now(),
    });

  return (
    <section class="card">
      <h2>{t('data.exportAi')}</h2>
      <p class="muted small">{t('data.exportAiHint')}</p>
      <div class="row-between">
        <span>{t('data.sessions')}</span>
        <div class="segmented">
          {[5, 10, 20, 0].map((n) => (
            <button key={n} class={count === n ? 'on' : ''} onClick={() => setCount(n)}>
              {n === 0 ? t('data.all') : n}
            </button>
          ))}
        </div>
      </div>
      <div class="btn-group wrap">
        <button class="btn primary" onClick={async () => (await copyText(text())) && showToast(t('data.copied'))}>
          {t('data.copy')}
        </button>
        {canShare() && (
          <button class="btn" onClick={() => shareText('Training diary', text())}>
            {t('data.share')}
          </button>
        )}
        <button class="btn" onClick={() => downloadText(`training-diary-${isoDate(Date.now())}.md`, text(), 'text/markdown')}>
          {t('data.download')}
        </button>
        <button class="btn ghost" onClick={() => setPreview(!preview)}>
          {t('data.preview')}
        </button>
      </div>
      {preview && <pre class="preview">{text()}</pre>}
    </section>
  );
}

function ImportAi() {
  const [text, setText] = useState('');
  const [parsed, setParsed] = useState<ParsedTargets | null>(null);
  const [error, setError] = useState<string | null>(null);
  const defs = new Map(
    data.value.plans.flatMap((p) => p.workouts.flatMap((w) => w.exercises.map((e) => [e.id, e] as const))),
  );
  const pending = Object.keys(data.value.targets).length;

  return (
    <section class="card">
      <h2>{t('data.importAi')}</h2>
      <p class="muted small">{t('data.importHint')}</p>
      <textarea
        rows={5}
        class="mono small"
        value={text}
        placeholder='{"type": "training-aid/targets", ...}'
        onInput={(e) => {
          setText((e.currentTarget as HTMLTextAreaElement).value);
          setParsed(null);
          setError(null);
        }}
      />
      <div class="btn-group wrap">
        <button
          class="btn"
          disabled={!text.trim()}
          onClick={() => {
            try {
              setParsed(parseTargets(text, new Set(defs.keys()), Date.now()));
              setError(null);
            } catch (e) {
              setError(e instanceof Error ? e.message : String(e));
            }
          }}
        >
          {t('data.parse')}
        </button>
        {parsed && parsed.targets.length > 0 && (
          <button
            class="btn primary"
            onClick={() => {
              applyTargets(parsed.targets);
              showToast(t('data.applied', { n: parsed.targets.length }));
              setText('');
              setParsed(null);
            }}
          >
            {t('data.apply', { n: parsed.targets.length })}
          </button>
        )}
      </div>
      {error && <p class="warn">{t('error.generic', { msg: error })}</p>}
      {parsed && (
        <div class="import-preview">
          {parsed.targets.map((tg) => {
            const d = defs.get(tg.exerciseId)!;
            return (
              <div key={tg.exerciseId} class="hist-ex">
                <strong>{d.name}</strong>
                <div class="mono small">{tg.sets.map((s) => (s ? fmtSet(s, d) : '—')).join('  ·  ')}</div>
                {tg.note && <div class="muted small">{tg.note}</div>}
              </div>
            );
          })}
          {parsed.warnings.length > 0 && (
            <p class="warn small">
              {t('data.warnings')}: {parsed.warnings.join('; ')}
            </p>
          )}
        </div>
      )}
      {pending > 0 && (
        <div class="row-between">
          <span class="accent small">✦ {t('data.activeTargets', { n: pending })}</span>
          <button class="btn small ghost" onClick={clearTargets}>
            {t('data.clearTargets')}
          </button>
        </div>
      )}
    </section>
  );
}

function Backup() {
  return (
    <section class="card">
      <h2>{t('data.backup')}</h2>
      <p class="muted small">{t('data.backupHint')}</p>
      <div class="btn-group wrap">
        <button
          class="btn primary"
          onClick={() =>
            downloadText(`training-aid-backup-${isoDate(Date.now())}.json`, serializeBackup(data.value, Date.now()), 'application/json')
          }
        >
          {t('data.backupDownload')}
        </button>
        <label class="btn">
          {t('data.backupRestore')}
          <input
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const input = e.currentTarget as HTMLInputElement;
              const file = input.files?.[0];
              input.value = '';
              if (!file) return;
              try {
                const next = parseBackup(await file.text());
                if (confirm(t('data.confirmRestore'))) {
                  replaceAll(next);
                  showToast(t('data.restored'));
                }
              } catch (err) {
                alert(t('error.generic', { msg: err instanceof Error ? err.message : String(err) }));
              }
            }}
          />
        </label>
      </div>
    </section>
  );
}

function SettingsCard() {
  const s = data.value.settings;
  const set = <K extends keyof typeof s>(k: K, v: (typeof s)[K]) =>
    update((d) => {
      d.settings[k] = v;
    });
  return (
    <section class="card">
      <h2>{t('data.settings')}</h2>
      <label class="field">
        <span>{t('data.lang')}</span>
        <select value={s.lang} onChange={(e) => set('lang', (e.currentTarget as HTMLSelectElement).value as typeof s.lang)}>
          <option value="auto">{t('data.lang.auto')}</option>
          <option value="en">English</option>
          <option value="pl">Polski</option>
        </select>
      </label>
      <Toggle label={t('data.autoRest')} checked={s.autoRestTimer} onChange={(v) => set('autoRestTimer', v)} />
      <Toggle label={t('data.sound')} checked={s.sound} onChange={(v) => set('sound', v)} />
      <Toggle label={t('data.vibrate')} checked={s.vibrate} onChange={(v) => set('vibrate', v)} />
      <Toggle
        label={t('data.notify')}
        checked={s.notifyRestEnd}
        onChange={async (v) => set('notifyRestEnd', v ? await requestNotifications() : false)}
      />
      <Toggle label={t('data.keepAwake')} checked={s.keepAwake} onChange={(v) => set('keepAwake', v)} />
      <div class="row-gap">
        <label class="field grow">
          <span>{t('data.cardioGoal')}</span>
          <NumInput value={s.weeklyCardioGoalMin} label={t('data.cardioGoal')} onChange={(v) => v && v > 0 && set('weeklyCardioGoalMin', v)} />
        </label>
        <label class="field grow">
          <span>{t('data.weightStep')}</span>
          <NumInput value={s.weightStep} label={t('data.weightStep')} onChange={(v) => v && v > 0 && set('weightStep', v)} />
        </label>
      </div>
      <label class="field">
        <span>{t('data.cardioTypes')}</span>
        <input
          type="text"
          value={s.cardioTypes.join(', ')}
          onChange={(e) =>
            set(
              'cardioTypes',
              (e.currentTarget as HTMLInputElement).value
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean),
            )
          }
        />
      </label>
    </section>
  );
}
