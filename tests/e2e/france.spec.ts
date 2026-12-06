import { expect, test } from '@playwright/test';

test('france: route, points of interest, plan, reload and share link', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('./france/');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('France and the Channel Islands');
  await expect(page.locator('.fr-stop')).toHaveCount(9);
  await expect(page.locator('.fr-pin')).toHaveCount(9);

  // A first visit starts from the suggested ten days.
  await expect(page.getByRole('button', { name: 'My plan · 36' })).toBeVisible();

  // Open a stop from the map, then add one of its points of interest to Day 2.
  await page.locator('.fr-pin-dot').nth(5).click();
  const saintMalo = page.locator('.fr-stop[data-stop="saint-malo"]');
  await expect(saintMalo.locator('.fr-poi')).toHaveCount(5);
  await expect(saintMalo.getByText('On your list')).toBeVisible();
  await page.getByRole('group', { name: 'Day to add to' }).getByRole('button', { name: /^Day 2/ }).click();
  await page.getByRole('button', { name: 'Add Fort National to Day 2' }).click();
  await expect(page.getByRole('button', { name: 'My plan · 37' })).toBeVisible();

  // The plan shows it, and survives a reload.
  await page.getByRole('button', { name: 'My plan · 37' }).click();
  const day2 = page.locator('.fr-day[data-day="1"]');
  await expect(day2.locator('.fr-day-title')).toHaveText('Day 2 · La Rochelle and Saint-Malo');
  await day2.getByLabel('Notes for Day 2').fill('Ferry at nine');
  await day2.getByLabel('Notes for Day 2').blur();
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true');
  await page.getByRole('button', { name: 'My plan · 37' }).click();
  await expect(page.locator('.fr-day[data-day="1"]').getByLabel('Notes for Day 2')).toHaveValue('Ferry at nine');

  // The share link carries the plan to someone with nothing saved.
  await page.getByRole('button', { name: 'Copy share link' }).click();
  const link = await page.getByLabel('Share link').inputValue();
  expect(link).toContain('#plan=');
  const guest = await (await page.context().browser()!.newContext()).newPage();
  await guest.goto(link);
  await expect(guest.locator('.fr-shared')).toBeVisible();
  await expect(guest.locator('.fr-day[data-day="1"] .fr-item b').last()).toHaveText('Fort National');
  await guest.close();

  // Clearing asks first.
  await page.getByRole('button', { name: 'Clear plan' }).click();
  await page.getByRole('button', { name: 'Yes, clear it' }).click();
  await expect(page.getByRole('button', { name: 'My plan · 0' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('france: on a phone the map is its own tab', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('./france/');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('.fr-mapwrap')).toBeHidden();
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  await expect(page.locator('.fr-mapwrap')).toBeVisible();
  await expect(page.locator('.fr-route')).toBeHidden();
});
