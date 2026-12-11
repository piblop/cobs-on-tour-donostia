import { expect, test } from '@playwright/test';
import { SUBPATH } from '../../playwright.config.ts';

test('tour: the film plays and can be scrubbed, and each leg leads somewhere', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('./tour/');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Spain, France and the Channel Islands');

  // The film starts by itself, pauses, and jumps to any scene from the slider.
  await expect(page.locator('body')).toHaveAttribute('data-film', 'playing');
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-film', 'paused');
  const scrub = page.getByLabel('Film position');
  await scrub.fill('14');
  await expect(page.locator('body')).toHaveAttribute('data-scene', 'france');
  await expect(page.locator('.tf-count')).toHaveText(/^STOP \d OF 7$/);
  await scrub.fill('22');
  await expect(page.locator('body')).toHaveAttribute('data-scene', 'islands');
  await scrub.fill('31');
  await expect(page.locator('body')).toHaveAttribute('data-film', 'ended');
  await expect(page.getByRole('button', { name: 'Play again' })).toBeVisible();

  // Three legs. Spain is first and shows the first ten of its places from the list.
  await expect(page.locator('.tr-legtab')).toHaveCount(3);
  await expect(page.locator('.tr-legtab[data-leg="spain"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.tr-listed .tr-chips li')).toHaveCount(11);
  await expect(page.getByRole('link', { name: 'See them on the map' })).toHaveAttribute('href', new RegExp(`${SUBPATH}list/#chapter=basque-spain$`));
  await expect(page.getByRole('link', { name: 'Plan Donostia' })).toHaveAttribute('href', new RegExp(`${SUBPATH}planner/$`));
  await expect(page.getByRole('link', { name: 'Play the game' })).toHaveAttribute('href', new RegExp(`${SUBPATH}$`));

  await page.locator('.tr-legtab[data-leg="france"]').click();
  await expect(page.locator('.tr-tile')).toHaveCount(7);
  await expect(page.getByRole('link', { name: 'Plan the France days' })).toHaveAttribute('href', new RegExp(`${SUBPATH}france/$`));

  await page.locator('.tr-legtab[data-leg="islands"]').click();
  await expect(page.locator('.tr-tile')).toHaveCount(2);
  await page.getByRole('button', { name: 'Share this leg' }).click();
  const link = await page.getByLabel('Share link').inputValue();
  expect(link).toMatch(/\/tour\/#leg=islands$/);

  // The link opens on that leg, and a nonsense leg falls back to the first.
  await page.goto(link);
  await page.reload();
  await expect(page.locator('.tr-legtab[data-leg="islands"]')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('./tour/#leg=atlantis');
  await page.reload();
  await expect(page.locator('.tr-legtab[data-leg="spain"]')).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('tour: with reduced motion the film waits as a poster', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./tour/');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('body')).toHaveAttribute('data-film', 'ended');
  await expect(page.locator('body')).toHaveAttribute('data-scene', 'finale');
  await page.getByRole('button', { name: 'Play film' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-film', 'playing');
});

test('tour: on a phone the legs stack and nothing overflows', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('./tour/');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
