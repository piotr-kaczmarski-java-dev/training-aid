import { test, type Page } from '@playwright/test';

// Generates README screenshots into docs/screenshots. Run: npm run screenshots
test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to generate screenshots');
test.use({ locale: 'en-US' });

const dir = 'docs/screenshots';
const nav = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name }).click();
const shot = (page: Page, name: string) => page.screenshot({ path: `${dir}/${name}.png` });

test('screenshots', async ({ page }) => {
  // Seed a little history so screens are not empty. Must run before the app boots:
  // the app flushes its in-memory state on pagehide, which would overwrite a later seed.
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    const day = 86_400_000;
    const now = Date.now();
    // A partial object is fine: the app's migrate() fills in plans and settings.
    const raw: Record<string, unknown> = JSON.parse(localStorage.getItem('training-aid:data') ?? '{"schemaVersion":1}');
    const mk = (id: string, workoutId: string, daysAgo: number, exId: string, name: string, w: number[]) => ({
      id,
      planId: 'sample-fb3',
      workoutId,
      workoutName: `Workout ${workoutId}`,
      startedAt: now - daysAgo * day,
      finishedAt: now - daysAgo * day + 55 * 60_000,
      note: '',
      exercises: [
        {
          exerciseId: exId,
          name,
          load: 'added',
          measure: 'reps',
          restSec: 150,
          note: '',
          sets: w.map((x, i) => ({ tier: ['L', 'M', 'H', 'H'][i], weight: x, reps: [20, 15, 12, 11][i], done: true })),
        },
      ],
    });
    raw.history = [
      mk('s1', 'A', 5, 'sample-a1', 'Barbell back squat', [5, 5, 7.5, 7.5]),
      mk('s2', 'B', 3, 'sample-b2', 'Romanian deadlift', [0, 7.5, 15, 15]),
      mk('s3', 'C', 1, 'sample-c1', 'Dumbbell Bulgarian split squat', [0, 2, 4, 6]),
    ];
    const iso = (d: number) => new Date(now - d * day).toISOString().slice(0, 10);
    raw.cardio = [
      { id: 'c1', date: iso(4), type: 'Swim', minutes: 60 },
      { id: 'c2', date: iso(2), type: 'Walk (incline)', minutes: 30 },
      { id: 'c3', date: iso(0), type: 'Walk (incline)', minutes: 30 },
    ];
    localStorage.setItem('training-aid:data', JSON.stringify(raw));
  });
  await page.goto('./');
  await shot(page, '1-pick-workout');

  await page.getByRole('button', { name: /^Start / }).click();
  const first = page.locator('section.exercise').first();
  await first.getByRole('button', { name: 'Set done' }).first().click();
  await first.getByRole('button', { name: 'Set done' }).nth(1).click();
  await page.waitForTimeout(1200);
  await shot(page, '2-session');

  await page.locator('.rest-fab').click();
  await shot(page, '3-rest-timer');
  await page.locator('.rest-fab').click();

  await nav(page, 'Calendar');
  await shot(page, '4-calendar');
  await nav(page, 'History');
  await page.locator('.card .exercise-head').first().click();
  await shot(page, '5-history');
  await nav(page, 'Plan');
  await shot(page, '6-plan');
  await nav(page, 'Data');
  await shot(page, '7-data');
});
