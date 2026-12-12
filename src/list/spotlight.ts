/**
 * The spotlight: a slow slideshow of the highlights, one real photograph each.
 * It moves by itself unless the visitor asks for less motion, and always stops for a pointer,
 * for keyboard focus, and when the tab is hidden.
 */
import { highlights, type Highlight } from '../data/highlights.ts';
import { chapters } from '../data/tripList.ts';
import { button, h } from '../planner/dom.ts';
import { placeById } from './atlas.ts';
import { creditOf, photoUrl, thumbUrl } from './photos.ts';

export const SLIDE_MS = 6500;
const MOVES = 4;
const WIPES = 4;
const SWIPE_PX = 48;

export interface SpotlightOptions {
  reducedMotion: boolean;
  /** Open this place's card and pin. */
  onOpen: (placeId: string) => void;
}

/** "Highlight 03 of 12 · Bordeaux to Brittany". */
export function eyebrowOf(x: Highlight, index: number, total: number): string {
  const place = placeById.get(x.place);
  const chapter = chapters.find((c) => c.id === place?.chapter);
  return `Highlight ${String(index + 1).padStart(2, '0')} of ${String(total).padStart(2, '0')}${chapter ? ` · ${chapter.name}` : ''}`;
}

export function buildSpotlight(opts: SpotlightOptions): HTMLElement | null {
  const slides = highlights.filter((x) => placeById.has(x.place));
  if (slides.length === 0) return null;

  const layers = [h('img', { class: 'sp-img', attrs: { alt: '', decoding: 'async', draggable: 'false' } }), h('img', { class: 'sp-img', attrs: { alt: '', decoding: 'async', draggable: 'false' } })];
  const text = h('div', { class: 'sp-text' });
  const credit = h('a', { class: 'sp-credit', attrs: { rel: 'noopener noreferrer', target: '_blank' } });
  const bar = h('div', { class: 'sp-bar', attrs: { 'aria-hidden': 'true' } });
  const strip = h('ul', { class: 'sp-strip' });
  const stage = h('div', { class: 'sp-stage' }, ...layers, h('div', { class: 'sp-shade' }), text, credit, bar);
  const playBtn = button('Pause', () => setPlaying(!playing), 'sp-ctl is-play');
  const el = h(
    'section',
    { class: 'sp', attrs: { 'aria-roledescription': 'carousel', 'aria-label': 'Best of the trip' } },
    h(
      'div',
      { class: 'sp-head' },
      h('h2', { text: 'Best of the trip' }),
      h(
        'div',
        { class: 'sp-ctls' },
        button('‹', () => step(-1), 'sp-ctl', { 'aria-label': 'Previous highlight' }),
        playBtn,
        button('›', () => step(1), 'sp-ctl', { 'aria-label': 'Next highlight' }),
      ),
    ),
    stage,
    strip,
  );

  let index = -1;
  let front = 0;
  let playing = !opts.reducedMotion;
  let held = false;
  let timer = 0;
  let run = 0;

  const thumbs = slides.map((x, i) => {
    const name = placeById.get(x.place)!.name;
    const b = h(
      'button',
      { class: 'sp-thumb', attrs: { type: 'button', 'aria-label': `Show ${name}`, 'data-place': x.place }, on: { click: () => show(i, true) } },
      h('img', { attrs: { src: thumbUrl(x), alt: '', loading: 'lazy', decoding: 'async', width: '360', height: '240' } }),
      h('span', { text: name }),
    );
    strip.append(h('li', {}, b));
    return b;
  });

  function schedule(): void {
    window.clearTimeout(timer);
    bar.replaceChildren();
    if (!playing || held || document.hidden || slides.length < 2) return;
    // A fresh element restarts the progress animation.
    bar.append(h('span', {}));
    timer = window.setTimeout(() => show((index + 1) % slides.length, false), SLIDE_MS);
  }

  function setPlaying(on: boolean): void {
    playing = on;
    playBtn.textContent = on ? 'Pause' : 'Play';
    el.dataset.playing = String(on);
    schedule();
  }

  function step(by: number): void {
    show((index + by + slides.length) % slides.length, true);
  }

  function show(i: number, byHand: boolean): void {
    if (i === index) return;
    index = i;
    const x = slides[i]!;
    const place = placeById.get(x.place)!;
    const mine = ++run;
    const back = layers[1 - front]!;
    const swap = (): void => {
      if (mine !== run) return;
      layers[front]!.alt = '';
      layers[front]!.className = 'sp-img is-out';
      back.className = `sp-img is-on is-move-${(i % MOVES) + 1} is-wipe-${(i % WIPES) + 1}`;
      back.alt = x.photo.shows;
      front = 1 - front;
      // The next photograph is fetched while this one is on screen.
      const next = slides[(i + 1) % slides.length]!;
      new Image().src = photoUrl(next);
    };
    back.className = 'sp-img';
    back.src = photoUrl(x);
    // Wait for the picture so the fade never shows an empty frame; a failed decode still swaps.
    if (typeof back.decode === 'function') back.decode().then(swap, swap);
    else swap();

    text.replaceChildren(
      h('p', { class: 'sp-eyebrow', text: eyebrowOf(x, i, slides.length) }),
      h('h3', { class: 'sp-name' }, ...place.name.split(' ').flatMap((word, n) => [n > 0 ? ' ' : null, h('span', { class: `sp-word is-n${Math.min(n, 5)}`, text: word })])),
      h('p', { class: 'sp-line', text: x.line }),
      h('div', { class: 'sp-actions' }, button('Find it on the map', () => opts.onOpen(x.place), 'sp-btn', { 'aria-label': `Find ${place.name} on the map` })),
    );
    credit.textContent = creditOf(x);
    credit.href = x.photo.source;
    thumbs.forEach((b, n) => {
      if (n === i) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    if (byHand) thumbs[i]!.scrollIntoView({ behavior: opts.reducedMotion ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
    el.dataset.place = x.place;
    stage.dataset.chapter = place.chapter;
    schedule();
  }

  const hold = (on: boolean) => (): void => {
    held = on;
    schedule();
  };
  stage.addEventListener('pointerenter', hold(true));
  stage.addEventListener('pointerleave', hold(false));
  el.addEventListener('focusin', hold(true));
  el.addEventListener('focusout', hold(false));
  document.addEventListener('visibilitychange', schedule);
  // A sideways swipe or drag turns the page.
  let downX: number | null = null;
  stage.addEventListener('pointerdown', (e) => {
    downX = (e.target as HTMLElement).closest('button, a') ? null : e.clientX;
  });
  stage.addEventListener('pointerup', (e) => {
    if (downX === null) return;
    const dx = e.clientX - downX;
    downX = null;
    if (Math.abs(dx) >= SWIPE_PX) step(dx < 0 ? 1 : -1);
  });
  stage.addEventListener('pointercancel', () => (downX = null));
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
  });

  setPlaying(playing);
  show(0, false);
  return el;
}
