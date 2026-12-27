/**
 * Core domain model. Everything persisted lives under {@link AppData}.
 * Changing a persisted shape requires a schema bump + migration (see store/migrations.ts).
 */

/** Intensity tier of a set in the Light / Moderate / Hard pyramid. */
export type Tier = 'L' | 'M' | 'H';

/** How the weight number of an exercise is interpreted and displayed. */
export type LoadMode =
  /** Weight is the full load (e.g. 60 kg on the bar incl. bar). */
  | 'total'
  /** Weight is what was added on top of a bar/handle (displayed as "+5 kg"). */
  | 'added'
  /** Bodyweight exercise; weight is optional extra load. */
  | 'bodyweight';

/** What the "reps" number means. */
export type Measure = 'reps' | 'time';

export interface SetTemplate {
  tier: Tier;
  /** Human target, e.g. "10-12", "20", "Max". */
  target: string;
  /** Reps (or seconds) prefilled when there is no history. */
  defaultReps: number;
}

export interface ExerciseDef {
  /** Stable id, unique across the whole app. History and targets reference it. */
  id: string;
  name: string;
  /** English name for finding technique videos; empty = derived from `name` (see technique.ts). */
  nameEn?: string;
  group?: string;
  equipment?: string;
  restSec: number;
  measure: Measure;
  load: LoadMode;
  /** Reps are per side (single-leg / single-arm). */
  perSide?: boolean;
  notes?: string;
  /** Set pyramid template. Sessions use the first N sets. */
  sets: SetTemplate[];
}

export interface WorkoutDef {
  id: string;
  name: string;
  subtitle?: string;
  exercises: ExerciseDef[];
}

export type PlanKind = 'full-body';

export interface Plan {
  id: string;
  name: string;
  kind: PlanKind;
  description?: string;
  workouts: WorkoutDef[];
}

export interface SetLog {
  tier: Tier;
  /** kg; null = not entered. For 'added' load this is the added amount. */
  weight: number | null;
  /** reps or seconds; null = not entered. */
  reps: number | null;
  done: boolean;
  /** Epoch ms when ticked as done. */
  doneAt?: number;
}

export interface ExerciseLog {
  exerciseId: string;
  /** Snapshot of the definition at session time, so history survives plan edits. */
  name: string;
  load: LoadMode;
  measure: Measure;
  perSide?: boolean;
  restSec: number;
  sets: SetLog[];
  note: string;
}

export interface Session {
  id: string;
  planId: string;
  workoutId: string;
  workoutName: string;
  startedAt: number;
  finishedAt?: number;
  exercises: ExerciseLog[];
  bodyWeight?: number;
  note: string;
}

export interface CardioEntry {
  id: string;
  /** Local calendar date, YYYY-MM-DD. */
  date: string;
  type: string;
  minutes: number;
  note?: string;
}

/** A suggested set (typically from an AI) for the next session of an exercise. */
export interface TargetSet {
  weight: number | null;
  reps: number | null;
}

export interface ExerciseTarget {
  exerciseId: string;
  /** Positional: sets[i] applies to set i. A null entry means "no suggestion". */
  sets: (TargetSet | null)[];
  note?: string;
  /** Epoch ms. A target is only applied if newer than the last logged session of the exercise. */
  importedAt: number;
}

export type Lang = 'en' | 'pl';

export interface Settings {
  lang: Lang | 'auto';
  /** Default number of sets per exercise for a new session (week phase: 3, 4, 5). */
  setCount: number;
  autoRestTimer: boolean;
  sound: boolean;
  vibrate: boolean;
  notifyRestEnd: boolean;
  keepAwake: boolean;
  weeklyCardioGoalMin: number;
  /** Rounding step for weight +/- buttons, kg. */
  weightStep: number;
  cardioTypes: string[];
}

export interface RestTimerState {
  /** Epoch ms when rest ends; null when idle. */
  endAt: number | null;
  durationSec: number;
  /** When paused, remaining ms is kept here and endAt is null. */
  pausedRemainingMs: number | null;
  label?: string;
}

export interface AppData {
  schemaVersion: number;
  plans: Plan[];
  activePlanId: string;
  settings: Settings;
  activeSession: Session | null;
  history: Session[];
  cardio: CardioEntry[];
  targets: Record<string, ExerciseTarget>;
  timer: RestTimerState;
}
