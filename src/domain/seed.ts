import type { AppData, ExerciseDef, LoadMode, Measure, Plan, SetTemplate, Settings } from './types';

export const SCHEMA_VERSION = 2;

/** Light 20 / Moderate 15 / Hard x3 pyramid. */
export function pyramid(hardTarget: string, hardDefault: number, light = 20, mod = 15): SetTemplate[] {
  return [
    { tier: 'L', target: String(light), defaultReps: light },
    { tier: 'M', target: String(mod), defaultReps: mod },
    { tier: 'H', target: hardTarget, defaultReps: hardDefault },
    { tier: 'H', target: hardTarget, defaultReps: hardDefault },
    { tier: 'H', target: hardTarget, defaultReps: hardDefault },
  ];
}

interface ExOpts {
  rest?: number;
  load?: LoadMode;
  measure?: Measure;
  perSide?: boolean;
  group?: string;
  equipment?: string;
  sets?: SetTemplate[];
}

function ex(id: string, name: string, o: ExOpts = {}): ExerciseDef {
  return {
    id,
    name,
    group: o.group,
    equipment: o.equipment,
    restSec: o.rest ?? 90,
    measure: o.measure ?? 'reps',
    load: o.load ?? 'added',
    perSide: o.perSide,
    sets: o.sets ?? pyramid('10-12', 12),
  };
}

/**
 * Public sample plan: a generic 3-day full-body A/B/C split for a home/garage gym.
 * Personal plans and history are never shipped in the repo; users import them as a backup.
 */
export function samplePlan(): Plan {
  const hi = pyramid('12-15', 15);
  return {
    id: 'sample-fb3',
    name: 'Full body A/B/C (sample)',
    kind: 'full-body',
    description: 'Three full-body sessions per week. Light → Moderate → Hard set pyramid.',
    workouts: [
      {
        id: 'A',
        name: 'Workout A',
        subtitle: 'Squat · Row · Bench',
        exercises: [
          ex('sample-a1', 'Barbell back squat', { rest: 150, group: 'Legs', equipment: 'Barbell, rack' }),
          ex('sample-a2', 'Bent-over barbell row', { rest: 120, group: 'Back', equipment: 'Barbell' }),
          ex('sample-a3', 'Lying leg curl', { rest: 90, group: 'Hamstrings', sets: hi }),
          ex('sample-a4', 'Flat bench press', { rest: 120, group: 'Chest', equipment: 'Barbell, bench' }),
          ex('sample-a5', 'Lying leg raise', { rest: 60, group: 'Core', load: 'bodyweight', sets: hi }),
          ex('sample-a6', 'Single-leg calf raise', { rest: 60, group: 'Calves', perSide: true, sets: hi }),
          ex('sample-a7', 'EZ-bar curl', { rest: 60, group: 'Biceps' }),
          ex('sample-a8', 'EZ-bar skull crusher', { rest: 60, group: 'Triceps' }),
        ],
      },
      {
        id: 'B',
        name: 'Workout B',
        subtitle: 'RDL · Overhead press · Laterals',
        exercises: [
          ex('sample-b1', 'Seated leg extension', { rest: 90, group: 'Quads', sets: hi }),
          ex('sample-b2', 'Romanian deadlift', { rest: 150, group: 'Posterior chain', equipment: 'Barbell' }),
          ex('sample-b3', 'One-arm dumbbell row', { rest: 90, group: 'Back', perSide: true }),
          ex('sample-b4', 'Seated dumbbell overhead press', { rest: 120, group: 'Shoulders' }),
          ex('sample-b5', 'Plank', {
            rest: 60,
            group: 'Core',
            load: 'bodyweight',
            measure: 'time',
            sets: [
              { tier: 'L', target: '45s', defaultReps: 45 },
              { tier: 'M', target: '60s', defaultReps: 60 },
              { tier: 'H', target: 'Max', defaultReps: 60 },
              { tier: 'H', target: 'Max', defaultReps: 60 },
              { tier: 'H', target: 'Max', defaultReps: 60 },
            ],
          }),
          ex('sample-b6', 'Seated calf raise', { rest: 60, group: 'Calves', sets: hi }),
          ex('sample-b7', 'Dumbbell lateral raise', { rest: 60, group: 'Shoulders', sets: hi }),
          ex('sample-b8', 'Overhead dumbbell triceps extension', { rest: 60, group: 'Triceps' }),
        ],
      },
      {
        id: 'C',
        name: 'Workout C',
        subtitle: 'Split squat · Incline · Underhand row',
        exercises: [
          ex('sample-c1', 'Dumbbell Bulgarian split squat', { rest: 120, group: 'Legs', perSide: true }),
          ex('sample-c2', 'Incline dumbbell press', { rest: 120, group: 'Chest' }),
          ex('sample-c3', 'Underhand barbell row', { rest: 120, group: 'Back' }),
          ex('sample-c4', 'Dumbbell sumo squat / stiff-leg deadlift', { rest: 90, group: 'Glutes', sets: hi }),
          ex('sample-c5', 'Close-grip bench press', { rest: 90, group: 'Triceps' }),
          ex('sample-c6', 'Single-leg calf raise', { rest: 60, group: 'Calves', perSide: true, sets: hi }),
          ex('sample-c7', 'Incline hammer curl', { rest: 60, group: 'Biceps' }),
          ex('sample-c8', 'Dumbbell shrug (2 s pause)', { rest: 60, group: 'Traps', sets: hi }),
        ],
      },
    ],
  };
}

export function defaultSettings(): Settings {
  return {
    lang: 'auto',
    setCount: 4,
    autoRestTimer: true,
    sound: true,
    vibrate: true,
    notifyRestEnd: false,
    keepAwake: true,
    weeklyCardioGoalMin: 150,
    weightStep: 2.5,
    cardioTypes: ['Walk (incline)', 'Swim', 'Run', 'Bike', 'Other'],
  };
}

export function initialData(): AppData {
  const plan = samplePlan();
  return {
    schemaVersion: SCHEMA_VERSION,
    plans: [plan],
    activePlanId: plan.id,
    settings: defaultSettings(),
    activeSession: null,
    history: [],
    cardio: [],
    targets: {},
    timer: { endAt: null, durationSec: 90, pausedRemainingMs: null },
  };
}
