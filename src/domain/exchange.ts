/**
 * Data exchange with an external AI (copy/paste, no API calls):
 *  - exportForAi(): Markdown diary + instructions + the exact JSON format to answer with.
 *  - parseTargets(): lenient parser for the AI's answer (JSON anywhere in the text).
 * Format spec: docs/data-formats.md. Keep both in sync.
 */
import { weekCardioMinutes } from './cardio';
import { sessionVolume } from './session';
import type { AppData, ExerciseLog, ExerciseTarget, LoadMode, Plan, SetLog, TargetSet } from './types';
import { fmtNum, formatClock, isoDate } from './util';

export const TARGETS_TYPE = 'training-aid/targets';
export const TARGETS_VERSION = 1;

export function fmtWeight(w: number | null, load: LoadMode): string {
  if (load === 'bodyweight') return w ? `BW+${fmtNum(w)} kg` : 'BW';
  if (w === null) return '?';
  return load === 'added' ? `+${fmtNum(w)} kg` : `${fmtNum(w)} kg`;
}

export function fmtSet(s: SetLog | TargetSet, e: Pick<ExerciseLog, 'load' | 'measure'>): string {
  const reps = s.reps === null ? '?' : e.measure === 'time' ? `${s.reps}s` : String(s.reps);
  return `${fmtWeight(s.weight, e.load)} × ${reps}`;
}

const LOAD_TEXT: Record<LoadMode, string> = {
  total: 'weight = total load',
  added: 'weight = load ADDED to the bar/handle',
  bodyweight: 'bodyweight; weight = extra load',
};

export interface ExportOptions {
  /** Number of most recent sessions to include. */
  sessions: number;
  /** Language the AI should write notes in. */
  replyLang: 'English' | 'Polish';
  now: number;
}

function planSection(plan: Plan): string {
  const lines: string[] = [`## Plan: ${plan.name}`, ''];
  for (const w of plan.workouts) {
    lines.push(`### Workout ${w.id} — ${w.name}${w.subtitle ? ` (${w.subtitle})` : ''}`);
    for (const e of w.exercises) {
      const tiers = e.sets.map((s) => `${s.tier}:${s.target}`).join(' ');
      const flags = [LOAD_TEXT[e.load], e.measure === 'time' ? 'reps are SECONDS' : '', e.perSide ? 'per side' : '']
        .filter(Boolean)
        .join('; ');
      lines.push(`- \`${e.id}\` ${e.name} — rest ${e.restSec}s — sets ${tiers} — ${flags}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

export function exportForAi(data: AppData, opt: ExportOptions): string {
  const plan = data.plans.find((p) => p.id === data.activePlanId) ?? data.plans[0];
  const sessions = [...data.history]
    .filter((s) => s.finishedAt)
    .sort((a, b) => b.startedAt - a.startedAt)
    .slice(0, opt.sessions);

  const out: string[] = [
    '# Training diary export (training-aid)',
    '',
    `Exported: ${isoDate(opt.now)}. Tiers: L = light warm-up, M = moderate, H = hard working set.`,
    '',
    '## Task for the AI',
    '',
    'Analyse the sessions below and suggest weights and reps for the NEXT session of each workout,',
    'following progressive overload within the target rep ranges of the plan.',
    `Write short notes in ${opt.replyLang}.`,
    'Answer with ONE JSON code block in exactly this format (it will be imported by the app):',
    '',
    '```json',
    JSON.stringify(
      {
        type: TARGETS_TYPE,
        version: TARGETS_VERSION,
        targets: [
          {
            exerciseId: '<exercise id in backticks from the plan>',
            sets: [
              { weight: 10, reps: 20 },
              { weight: 12.5, reps: 15 },
              { weight: 17.5, reps: 12 },
            ],
            note: '<optional short coaching note>',
          },
        ],
      },
      null,
      2,
    ),
    '```',
    '',
    'Rules: one entry per exercise you have a suggestion for; `sets` are in order (first = L);',
    'weight follows the exercise load mode (added load stays "added"); use null for "keep as is".',
    '',
    plan ? planSection(plan) : '',
    `## Sessions (${sessions.length} most recent, newest first)`,
    '',
  ];

  if (sessions.length === 0) out.push('_No sessions logged yet._', '');
  for (const s of sessions) {
    const dur = s.finishedAt ? formatClock((s.finishedAt - s.startedAt) / 1000) : '?';
    const meta = [`duration ${dur}`, `volume ${fmtNum(sessionVolume(s))} kg`];
    if (s.bodyWeight) meta.push(`body weight ${fmtNum(s.bodyWeight)} kg`);
    out.push(`### ${isoDate(s.startedAt)} — Workout ${s.workoutId} (${s.workoutName}) — ${meta.join(', ')}`);
    for (const e of s.exercises) {
      const sets = e.sets.map((x) => `${x.tier} ${fmtSet(x, e)}`).join(' | ');
      out.push(`- \`${e.exerciseId}\` ${e.name}: ${sets}${e.note ? ` — note: ${e.note}` : ''}`);
    }
    if (s.note) out.push(`- Session note: ${s.note}`);
    out.push('');
  }

  const recentCardio = [...data.cardio].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
  out.push('## Cardio (most recent)', '');
  if (recentCardio.length === 0) out.push('_None logged._');
  for (const c of recentCardio) out.push(`- ${c.date}: ${c.type}, ${c.minutes} min${c.note ? ` — ${c.note}` : ''}`);
  out.push(
    '',
    `This week: ${weekCardioMinutes(data.cardio, new Date(opt.now))} / ${data.settings.weeklyCardioGoalMin} min goal.`,
    '',
  );
  return out.join('\n');
}

// ---------------------------------------------------------------------------
// Import of AI suggestions
// ---------------------------------------------------------------------------

export interface ParsedTargets {
  targets: ExerciseTarget[];
  /** Entries skipped (unknown exercise id, bad shape), human readable. */
  warnings: string[];
}

/** Find JSON in free text: a ```json fence first, then the whole text, then the outermost {...} or [...]. */
export function extractJson(text: string): unknown {
  const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const candidates: string[] = [];
  if (fence?.[1]) candidates.push(fence[1]);
  candidates.push(text.trim());
  for (const [open, close] of [
    ['{', '}'],
    ['[', ']'],
  ] as const) {
    const a = text.indexOf(open);
    const b = text.lastIndexOf(close);
    if (a >= 0 && b > a) candidates.push(text.slice(a, b + 1));
  }
  for (const c of candidates) {
    try {
      return JSON.parse(c);
    } catch {
      /* try next */
    }
  }
  throw new Error('No valid JSON found in the pasted text.');
}

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.').replace(/[^\d.+-]/g, ''));
  return Number.isFinite(n) ? n : null;
}

/**
 * Parse an AI answer into targets for exercises that exist in `knownIds`.
 * Tolerates: missing `type`, a bare array of targets, string numbers ("12.5 kg").
 */
export function parseTargets(text: string, knownIds: Set<string>, now: number): ParsedTargets {
  const raw = extractJson(text);
  const obj = raw as { type?: unknown; targets?: unknown };
  const list: unknown = Array.isArray(raw) ? raw : obj?.targets;
  if (!Array.isArray(list)) throw new Error('JSON has no "targets" array.');
  if (obj && !Array.isArray(raw) && obj.type !== undefined && obj.type !== TARGETS_TYPE)
    throw new Error(`Unexpected type "${String(obj.type)}" (expected ${TARGETS_TYPE}).`);

  const targets: ExerciseTarget[] = [];
  const warnings: string[] = [];
  list.forEach((item, idx) => {
    const it = item as { exerciseId?: unknown; sets?: unknown; note?: unknown };
    const id = typeof it?.exerciseId === 'string' ? it.exerciseId.replace(/`/g, '').trim() : '';
    if (!id || !knownIds.has(id)) {
      warnings.push(`#${idx + 1}: unknown exercise id "${id || '?'}" — skipped`);
      return;
    }
    if (!Array.isArray(it.sets)) {
      warnings.push(`#${idx + 1} (${id}): no "sets" array — skipped`);
      return;
    }
    const sets = it.sets.map((s): TargetSet | null => {
      if (s === null || typeof s !== 'object') return null;
      const o = s as { weight?: unknown; reps?: unknown };
      const t = { weight: num(o.weight), reps: num(o.reps) };
      return t.weight === null && t.reps === null ? null : t;
    });
    targets.push({
      exerciseId: id,
      sets,
      note: typeof it.note === 'string' && it.note.trim() ? it.note.trim() : undefined,
      importedAt: now,
    });
  });
  return { targets, warnings };
}
