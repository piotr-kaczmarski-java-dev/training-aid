import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'en-US' });

const nav = (page: Page, name: string) =>
  page.getByRole('navigation').getByRole('button', { name }).click();

async function startWorkout(page: Page, letter = 'A') {
  await page.goto('./');
  await page.getByRole('button', { name: new RegExp(`^${letter}\\b`) }).click();
  await page.getByRole('button', { name: '3', exact: true }).click();
  await page.getByRole('button', { name: /^Start / }).click();
}

test('log a workout: prefill, tick sets with rest timer, finish into history', async ({ page }) => {
  await startWorkout(page);
  const first = page.locator('section.exercise').first();
  await expect(first).toContainText('Barbell back squat');
  const weights = first.getByLabel('Weight');
  const reps = first.getByLabel('Reps');
  await expect(reps.first()).toHaveValue('20');

  // Weight typed into set 1 (comma decimal) carries to later sets of the same tier only.
  await weights.nth(0).fill('7,5');
  await weights.nth(2).fill('20');
  await first.getByRole('button', { name: 'Set done' }).first().click();

  // Rest timer starts automatically and floats above the nav.
  await expect(page.locator('.rest-timer.active')).toBeVisible();

  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByText(/sets are not ticked/)).toBeVisible();
  await page.getByRole('button', { name: 'Save session' }).click();

  await nav(page, 'History');
  await page.locator('.card .exercise-head').first().click();
  await expect(page.locator('.hist-ex').first()).toContainText('+7.5 kg × 20');

  // Next session of A prefills from history.
  await nav(page, 'Workout');
  await startWorkout(page);
  await expect(page.locator('section.exercise').first().getByLabel('Weight').first()).toHaveValue('7.5');
});

test('technique link: opens a YouTube search, English name is editable in the plan', async ({ page }) => {
  await page.goto('./');
  await nav(page, 'Plan');
  await page.getByRole('button', { name: /^Barbell back squat/ }).click();
  await page.getByLabel('English name (for YouTube)').fill('High bar squat');
  await page.getByRole('button', { name: 'Save' }).click();

  await nav(page, 'Workout');
  await startWorkout(page);
  const link = page.locator('section.exercise').first().getByRole('link', { name: /YouTube/ });
  await expect(link).toContainText('High bar squat');
  await expect(link).toHaveAttribute('href', /youtube\.com\/results\?search_query=High%20bar%20squat/);
  await expect(link).toHaveAttribute('target', '_blank');
});

test('state survives a reload mid-session', async ({ page }) => {
  await startWorkout(page, 'B');
  const w = page.locator('section.exercise').first().getByLabel('Weight').first();
  await w.fill('12.5');
  await page.waitForTimeout(400); // debounced save
  await page.reload();
  await expect(page.locator('section.exercise').first().getByLabel('Weight').first()).toHaveValue('12.5');
});

test('cardio calendar: add minutes and see weekly progress', async ({ page }) => {
  await page.goto('./');
  await nav(page, 'Calendar');
  await page.getByRole('button', { name: 'Swim' }).click();
  await page.getByRole('button', { name: '45', exact: true }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('.list-row')).toContainText('Swim');
  await expect(page.getByText('45 / 150 min')).toBeVisible();
});

test('AI round trip: export contains format, imported targets prefill next session', async ({ page }) => {
  await page.goto('./');
  await nav(page, 'Data');
  await page.getByRole('button', { name: 'Preview' }).click();
  await expect(page.locator('pre.preview')).toContainText('training-aid/targets');

  const answer =
    'Here are my suggestions:\n```json\n' +
    JSON.stringify({
      type: 'training-aid/targets',
      version: 1,
      targets: [{ exerciseId: 'sample-a1', sets: [null, null, { weight: 22.5, reps: 12 }], note: 'Add weight' }],
    }) +
    '\n```';
  await page.getByPlaceholder(/training-aid\/targets/).fill(answer);
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('.import-preview')).toContainText('+22.5 kg × 12');
  await page.getByRole('button', { name: 'Import 1 targets' }).click();

  await nav(page, 'Workout');
  await expect(page.getByText('1 AI targets ready')).toBeVisible();
  await startWorkout(page, 'A');
  const first = page.locator('section.exercise').first();
  await expect(first).toContainText('Add weight');
  await expect(first.getByLabel('Weight').nth(2)).toHaveValue('22.5');
});
