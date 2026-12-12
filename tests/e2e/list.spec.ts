import { expect, test } from '@playwright/test';
import { tripList } from '../../src/data/tripList.ts';

test('list: chapters, filters, map pins and a shortlist that survives a reload and a share link', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('./list/');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The list');
  await expect(page.locator('.ls-card')).toHaveCount(tripList.length);
  await expect(page.locator('.ls-mark')).toHaveCount(tripList.filter((p) => p.lat !== undefined).length);

  // A chapter, then a type within it.
  await page.locator('.ls-chapter[data-chapter="rioja"]').click();
  await expect(page.locator('.ls-card')).toHaveCount(7);
  await page.locator('.ls-kind[data-kind="drink"]').click();
  await expect(page.locator('.ls-card')).toHaveCount(1);
  await expect(page.locator('.ls-card h3')).toHaveText('Bodegas Muga');
  await page.getByRole('button', { name: 'Everything' }).click();

  // Search narrows the cards, forgives accents, and resets cleanly.
  await page.locator('.ls-chapter[data-chapter="all"]').click();
  await page.getByLabel('Search the list').fill('saint emilion');
  await expect(page.locator('.ls-card h3')).toHaveText(['Saint-Émilion']);
  await page.getByLabel('Search the list').fill('zzzz');
  await expect(page.locator('.ls-count')).toContainText('Nothing in the whole trip matches');
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(page.locator('.ls-card')).toHaveCount(tripList.length);
  await expect(page.getByRole('button', { name: 'Reset filters' })).toBeHidden();
  await page.locator('.ls-chapter[data-chapter="rioja"]').click();

  // A card under the pointer lights its pin and names it; "/" goes to the search box.
  await page.locator('.ls-card[data-place="haro"]').hover();
  await expect(page.locator('.ls-mark.is-hot')).toHaveAttribute('aria-label', /^Haro/);
  await expect(page.locator('.ls-mark.is-hot')).toHaveCount(1);
  await page.mouse.move(0, 0);
  await expect(page.locator('.ls-mark.is-hot')).toHaveCount(0);
  await page.keyboard.press('/');
  await expect(page.getByLabel('Search the list')).toBeFocused();

  // "Surprise me" opens one of the places showing.
  await page.getByRole('button', { name: 'Surprise me' }).click();
  await expect(page.locator('.ls-card.is-selected')).toHaveCount(1);
  await expect(page.locator('.ls-card.is-selected')).toHaveClass(/is-rioja/);
  await page.locator('.ls-card.is-selected .ls-maplink').click();
  await expect(page.locator('.ls-card.is-selected')).toHaveCount(0);

  // Shortlist two places; one from a card, one after picking its pin on the map.
  await page.getByRole('button', { name: 'Add Haro to shortlist' }).click();
  await page.locator('.ls-chapter[data-chapter="all"]').click();
  await page.locator('.ls-mark[aria-label^="Guernsey"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.ls-card.is-selected h3')).toHaveText('Guernsey');
  await page.getByRole('button', { name: 'Add Guernsey to shortlist' }).click();
  await expect(page.getByRole('button', { name: 'My shortlist · 2' })).toBeVisible();

  // It survives a reload.
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true');
  await page.getByRole('button', { name: 'My shortlist · 2' }).click();
  await expect(page.locator('.ls-card')).toHaveCount(2);

  // The share link carries it to someone with nothing saved.
  await page.getByRole('button', { name: 'Copy share link' }).click();
  const link = await page.getByLabel('Share link').inputValue();
  expect(link).toMatch(/#picks=haro\.guernsey$/);
  const guest = await (await page.context().browser()!.newContext()).newPage();
  await guest.goto(link);
  await expect(guest.locator('.ls-shared')).toBeVisible();
  await expect(guest.locator('.ls-card h3')).toHaveText(['Haro', 'Guernsey']);
  await guest.close();

  // Clearing asks first.
  await page.getByRole('button', { name: 'Clear shortlist' }).click();
  await page.getByRole('button', { name: 'Yes, clear it' }).click();
  await expect(page.getByRole('button', { name: 'My shortlist · 0' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('list: opens on a chapter from a link, and fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('./list/#chapter=islands');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('.ls-chapter[data-chapter="islands"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.ls-card')).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
