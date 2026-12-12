import { expect, test } from '@playwright/test';
import { highlights } from '../../src/data/highlights.ts';
import { tripList } from '../../src/data/tripList.ts';

const nameOf = (id: string): string => tripList.find((p) => p.id === id)!.name;

test('highlights: a spotlight of real photographs that leads to the map, a filter and credits', async ({ page }) => {
  const errors: string[] = [];
  const offSite: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('request', (r) => {
    if (!r.url().startsWith('http://localhost') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) offSite.push(r.url());
  });
  // With reduced motion the slideshow waits to be asked, so the test controls every change.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./list/');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true');

  const first = highlights[0]!;
  const second = highlights[1]!;
  await expect(page.locator('.sp-name')).toHaveText(nameOf(first.place));
  const shown = page.locator('.sp-img.is-on');
  await expect(shown).toHaveAttribute('alt', first.photo.shows);
  await expect.poll(() => shown.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(300);
  await expect(page.locator('.sp-credit')).toHaveText(`Photo: ${first.photo.author} · ${first.photo.licence}`);
  await expect(page.locator('.sp-thumb')).toHaveCount(highlights.length);

  await page.getByRole('button', { name: 'Next highlight' }).click();
  await expect(page.locator('.sp-name')).toHaveText(nameOf(second.place));
  await expect(page.locator('.sp-img.is-on')).toHaveAttribute('alt', second.photo.shows);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.sp-name')).toHaveText(nameOf(first.place));

  // The frame takes the chapter's colour, and a sideways drag turns the page.
  await expect(page.locator('.sp-stage')).toHaveAttribute('data-chapter', tripList.find((p) => p.id === first.place)!.chapter);
  const frame = (await page.locator('.sp-stage').boundingBox())!;
  await page.mouse.move(frame.x + frame.width * 0.7, frame.y + 80);
  await page.mouse.down();
  await page.mouse.move(frame.x + frame.width * 0.3, frame.y + 80, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator('.sp-name')).toHaveText(nameOf(second.place));
  await page.getByRole('button', { name: 'Previous highlight' }).click();
  await expect(page.locator('.sp-name')).toHaveText(nameOf(first.place));

  // From the spotlight to the place's card and pin.
  await page.locator('.sp-btn').click();
  await expect(page.locator('.ls-card.is-selected h3')).toHaveText(nameOf(first.place));
  await expect(page.locator('.ls-card.is-selected .ls-photo img')).toHaveAttribute('alt', first.photo.shows);
  await expect(page.locator('.ls-mark.is-selected .ls-halo')).toHaveCount(1);

  // The highlights filter, and a credit for every photograph.
  await page.locator('.ls-chapter[data-chapter="all"]').click();
  await page.locator('.ls-kind[data-kind="star"]').click();
  await expect(page.locator('.ls-card')).toHaveCount(highlights.length);
  await expect(page.locator('.ls-card .ls-star')).toHaveCount(highlights.length);
  await page.locator('.ls-credits summary').click();
  await expect(page.locator('.ls-credits li')).toHaveCount(highlights.length);

  expect(offSite).toEqual([]);
  expect(errors).toEqual([]);
});

test('highlights: the slideshow moves by itself and can be paused', async ({ page }) => {
  await page.goto('./list/');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('.sp-name')).toHaveText(nameOf(highlights[0]!.place));
  await expect(page.locator('.sp-bar span')).toHaveCount(1);
  await expect(page.locator('.sp-name')).toHaveText(nameOf(highlights[1]!.place), { timeout: 12_000 });
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.locator('.sp-bar span')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
});

test('highlights: a photograph on the tour page opens its place on the list', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./tour/#leg=islands');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true');
  const shot = page.locator('.tr-shot[data-place="jersey"]');
  await expect(shot.locator('img')).toHaveAttribute('alt', highlights.find((x) => x.place === 'jersey')!.photo.shows);
  await shot.click();
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true');
  await expect(page).toHaveURL(/list\/#place=jersey$/);
  await expect(page.locator('.ls-card.is-selected h3')).toHaveText('Jersey');
});
