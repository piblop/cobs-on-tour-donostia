import { expect, test, type Page } from '@playwright/test';
import { SUBPATH } from '../../playwright.config.ts';

async function openPlanner(page: Page) {
  await page.goto('./planner/');
  await expect.poll(() => page.evaluate(() => document.body.dataset.ready), { timeout: 90_000 }).toBe('true');
}

async function skipFilm(page: Page) {
  await page.getByRole('button', { name: 'Skip film' }).click();
  await expect(page.locator('.film')).toHaveCount(0);
}

test('planner: opens with the film, then plans a day that survives a reload', async ({ page }) => {
  const errors: string[] = [];
  const badRequests: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) badRequests.push(`${r.status()} ${r.url()}`);
  });
  page.on('request', (r) => {
    const url = new URL(r.url());
    const local = url.hostname === 'localhost' && url.pathname.startsWith(SUBPATH);
    if (!local && !url.protocol.startsWith('data') && !url.protocol.startsWith('blob')) badRequests.push(`foreign ${r.url()}`);
  });

  await openPlanner(page);
  await page.evaluate(() => localStorage.removeItem('cobs-planner-plan-v1'));

  // The opening film plays first, with its title and a way out.
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('heading', { name: /Donostia\s*San Sebastián/ })).toBeAttached();
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(csp).toContain("default-src 'self'");
  expect(csp).not.toContain('unsafe-eval');
  await skipFilm(page);

  // Headline places are flagged in the strip and on the map.
  await expect(page.locator('.pl-card.is-major')).toHaveCount(6);
  await expect(page.locator('.pl-marker.is-major')).toHaveCount(6);
  await expect(page.locator('.pl-card')).toHaveCount(15);

  // Selecting a place opens its card.
  await page.locator('.pl-card[data-id="peine-del-viento"] .pl-card-main').click();
  await expect(page.locator('.pl-spot h2')).toHaveText('Peine del Viento');
  await expect(page.locator('.pl-spot')).toContainText('Eduardo Chillida');

  // Add it from the card, add another from the strip, and a third to Day 2.
  await page.locator('.pl-spot').getByRole('button', { name: 'Add to Day 1' }).click();
  await page.locator('.pl-card[data-id="la-concha-railing"] .pl-card-add').click();
  await expect(page.getByRole('button', { name: /Your plan · 2/ })).toBeVisible();
  await expect(page.locator('.pl-stop')).toHaveCount(2);
  await page.getByRole('tab', { name: /Day 2/ }).click();
  await page.locator('.pl-card[data-id="kursaal"] .pl-card-add').click();
  await expect(page.locator('.pl-stop')).toHaveText([/Kursaal/]);

  // Reorder Day 1.
  await page.getByRole('tab', { name: /Day 1/ }).click();
  await page.getByRole('button', { name: 'Move La Concha earlier' }).click();
  await expect(page.locator('.pl-stop-name')).toHaveText(['La Concha', 'Peine del Viento']);
  await page.getByLabel('Notes for Day 1').fill('Sunset at the combs');

  // Filters narrow the strip.
  await page.getByRole('button', { name: 'Beaches' }).click();
  await expect(page.locator('.pl-card')).toHaveCount(2);
  await page.getByRole('button', { name: 'All places' }).click();

  // The plan is still there after a reload.
  await page.reload();
  await expect.poll(() => page.evaluate(() => document.body.dataset.ready), { timeout: 90_000 }).toBe('true');
  await skipFilm(page);
  await page.getByRole('button', { name: /Your plan · 3/ }).click();
  await expect(page.locator('.pl-stop-name')).toHaveText(['La Concha', 'Peine del Viento']);
  await expect(page.getByLabel('Notes for Day 1')).toHaveValue('Sunset at the combs');

  expect(errors).toEqual([]);
  expect(badRequests).toEqual([]);
});

test('planner: the film plays through on its own and hands over', async ({ page }) => {
  test.setTimeout(150_000);
  await openPlanner(page);
  await expect(page.locator('.film')).toBeVisible();
  await expect(page.locator('.film')).toHaveCount(0, { timeout: 90_000 });
  await expect(page.locator('.pl-app')).not.toHaveClass(/is-film/);
  await expect(page.getByRole('button', { name: 'Replay film' })).toBeVisible();
});

test('planner: reduced motion gets a still title card instead of the film', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openPlanner(page);
  await expect(page.locator('.film.is-still')).toBeVisible();
  await page.getByRole('button', { name: 'Start planning' }).click();
  await expect(page.locator('.film')).toHaveCount(0);
  await expect(page.locator('.pl-card').first()).toBeVisible();
});
