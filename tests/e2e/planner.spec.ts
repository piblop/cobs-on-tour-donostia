import { expect, test, type Page } from '@playwright/test';
import { SUBPATH } from '../../playwright.config.ts';

async function openPlanner(page: Page) {
  await page.goto('./planner/');
  await expect.poll(() => page.evaluate(() => document.body.dataset.ready), { timeout: 90_000 }).toBe('true');
}

async function skipFilm(page: Page) {
  await page.getByRole('button', { name: 'Skip film' }).click();
  // The fade is 0.7 s on a real GPU; software rendering in CI can stretch it several times over.
  await expect(page.locator('.film')).toHaveCount(0, { timeout: 20_000 });
}

test('planner: opens with the film, then plans days that survive a reload and a share link', async ({ page }) => {
  test.setTimeout(240_000);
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

  // A simple page: Places and My plan tabs, with the map beside them.
  await expect(page.getByRole('heading', { level: 1, name: 'Donostia Planner' })).toBeVisible();
  await expect(page.locator('.item')).toHaveCount(15);
  await expect(page.locator('.item.is-major')).toHaveCount(6);
  await expect(page.locator('.pl-marker.is-major')).toHaveCount(6);
  await expect(page.locator('.item-photo[src^="data:image/jpeg"]')).toHaveCount(15);
  await expect(page.locator('.pl-plan')).toBeHidden();

  // Choose Day 2, add a place to it, then go back to Day 1.
  const picker = page.getByRole('group', { name: 'Day to add places to' });
  await picker.getByRole('button', { name: 'Day 2' }).click();
  await page.locator('.item[data-id="kursaal"] .item-add').click();
  await expect(page.locator('.cobba-says')).toHaveText('Kursaal, Day 2. Noted.');
  await picker.getByRole('button', { name: 'Day 1' }).click();

  // Selecting a place opens its card on the map.
  await page.locator('.item[data-id="peine-del-viento"] .item-main').click();
  await expect(page.locator('.pl-spot h2')).toHaveText('Peine del Viento');
  await expect(page.locator('.pl-spot')).toContainText('Eduardo Chillida');

  // Add it from the card, and another with its plus button.
  await page.locator('.pl-spot').getByRole('button', { name: 'Add to Day 1' }).click();
  await page.locator('.item[data-id="la-concha-railing"] .item-add').click();
  await expect(page.locator('.ticker')).toHaveText(/Day 1\s*2 stops/);
  await expect(page.locator('.item.worn')).toHaveCount(3);

  // The plan tab shows the days. Reorder Day 1, write a note, then move a stop to another day.
  await page.getByRole('button', { name: 'My plan · 3' }).click();
  await expect(page.locator('.rack')).toBeHidden();
  await expect(page.locator('.day')).toHaveCount(3);
  await expect(page.locator('.day[data-day="1"] .pl-body b')).toHaveText(['Kursaal']);
  await page.getByRole('button', { name: 'Move La Concha earlier' }).click();
  await expect(page.locator('.day[data-day="0"] .pl-body b')).toHaveText(['La Concha', 'Peine del Viento']);
  await page.getByLabel('Notes for Day 1').fill('Sunset at the combs');
  await page.getByLabel('Move Kursaal to another day').selectOption('2');
  await expect(page.locator('.day[data-day="2"] .pl-body b')).toHaveText(['Kursaal']);

  // Filters narrow the rack.
  await page.getByRole('button', { name: 'Places', exact: true }).click();
  await page.getByRole('button', { name: 'Beaches' }).click();
  await expect(page.locator('.item')).toHaveCount(2);
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await page.getByRole('button', { name: 'My plan · 3' }).click();

  // The share link carries the plan to someone with nothing saved.
  await page.getByRole('button', { name: 'Copy share link' }).click();
  const link = await page.getByLabel('Share link').inputValue();
  expect(link).toContain('#plan=');
  const guest = await (await page.context().browser()!.newContext()).newPage();
  await guest.goto(link);
  await expect.poll(() => guest.evaluate(() => document.body.dataset.ready), { timeout: 90_000 }).toBe('true');
  await skipFilm(guest);
  await expect(guest.locator('.pl-shared-note')).toBeVisible();
  await expect(guest.locator('.day[data-day="0"] .pl-body b')).toHaveText(['La Concha', 'Peine del Viento']);
  await expect(guest.getByLabel('Notes for Day 1')).toHaveValue('Sunset at the combs');
  expect(await guest.evaluate(() => localStorage.getItem('cobs-planner-plan-v1'))).toBeNull();
  await guest.context().close();

  // The plan is still there after a reload.
  await page.reload();
  await expect.poll(() => page.evaluate(() => document.body.dataset.ready), { timeout: 90_000 }).toBe('true');
  await skipFilm(page);
  await page.getByRole('button', { name: 'My plan · 3' }).click();
  await expect(page.locator('.day[data-day="0"] .pl-body b')).toHaveText(['La Concha', 'Peine del Viento']);
  await expect(page.getByLabel('Notes for Day 1')).toHaveValue('Sunset at the combs');

  expect(errors).toEqual([]);
  expect(badRequests).toEqual([]);
});

test('planner: the film plays through on its own and hands over', async ({ page }) => {
  test.setTimeout(150_000);
  await openPlanner(page);
  await expect(page.locator('.film')).toBeVisible();
  await expect(page.locator('.film')).toHaveCount(0, { timeout: 90_000 });
  await expect(page.locator('body')).not.toHaveClass(/is-film/);
  await expect(page.getByRole('button', { name: 'Places', exact: true })).toBeVisible();
});

test('planner: reduced motion gets a still title card instead of the film', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openPlanner(page);
  await expect(page.locator('.film.is-still')).toBeVisible();
  await page.getByRole('button', { name: 'Start planning' }).click();
  await expect(page.locator('.film')).toHaveCount(0);
  await expect(page.locator('.item').first()).toBeVisible();
});

test.describe('planner on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('three tabs: places, plan and map, one at a time', async ({ page }) => {
    await openPlanner(page);
    await page.evaluate(() => localStorage.removeItem('cobs-planner-plan-v1'));
    await skipFilm(page);
    await expect(page.locator('.mapwrap')).toBeHidden();
    await page.locator('.item[data-id="kursaal"] .item-add').tap();
    await page.getByRole('button', { name: 'My plan · 1' }).tap();
    await expect(page.locator('.rack')).toBeHidden();
    // Choosing a stop opens the map tab on it.
    await page.locator('.day[data-day="0"] .pl-body').tap();
    await expect(page.locator('.mapwrap')).toBeVisible();
    await expect(page.locator('.pl-spot h2')).toHaveText('Kursaal');
    await expect(page.locator('.pl-plan')).toBeHidden();
    await page.getByRole('button', { name: 'Places', exact: true }).tap();
    await expect(page.locator('.rack')).toBeVisible();
    await expect(page.locator('.mapwrap')).toBeHidden();
  });
});
