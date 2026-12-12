/**
 * The advert page for the whole 2027 trip: a short film, then the three legs
 * to pick from, each leading into the game or one of the planners.
 */
import '@fontsource/big-shoulders-display/latin-700';
import '@fontsource/big-shoulders-display/latin-800';
import '@fontsource/instrument-sans/latin-400';
import '@fontsource/instrument-sans/latin-600';
import '@fontsource/newsreader/latin-400-italic';
import '../styles/tour.css';
import { highlights } from '../data/highlights.ts';
import { placeById } from '../list/atlas.ts';
import { creditOf, thumbUrl } from '../list/photos.ts';
import { LIST_PLACES, tourLegs, type LegId, type TourLeg } from '../data/tour.ts';
import { button, h } from '../planner/dom.ts';
import { buildFilm } from './film.ts';
import { legById, legFromHash, listedIn, tallyOf, tilesOf } from './legs.ts';
import { clock, DURATION, sceneAt, SCENES } from './timeline.ts';

const root = document.getElementById('app')!;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The site root, from this page at <base>/tour/. */
// The film is the site's landing page, so the other pages sit beside it.
const home = new URL('./', location.href);

// --- Film -----------------------------------------------------------------------------------
const film = buildFilm();
let time = 0;
let playing = false;
let last = 0;
let frame = 0;

const playBtn = button('Play', () => (playing ? pause() : play()), 'tr-btn is-ink');
const replayBtn = button('Replay', () => {
  time = 0;
  play();
});
replayBtn.className = 'tr-btn';
const scrub = h('input', { class: 'tr-scrub', attrs: { type: 'range', min: '0', max: String(DURATION), step: '0.1', value: '0', 'aria-label': 'Film position' } });
const readout = h('span', { class: 'tr-time', attrs: { 'aria-hidden': 'true' } });
const stageEl = h('div', { class: 'tr-stage' }, film.svg as unknown as Node);
const live = h('p', { class: 'tr-live', attrs: { role: 'status', 'aria-live': 'polite' } });

const SCENE_NAME = { open: 'Opening titles', spain: 'Spain: Donostia', france: 'France: Bordeaux to Mont Saint-Michel', islands: 'Channel Islands: Jersey and Guernsey', finale: 'Pick your coast' } as const;
let announced = '';

function draw(): void {
  film.render(time);
  scrub.value = time.toFixed(1);
  scrub.setAttribute('aria-valuetext', `${clock(time)} of ${clock(DURATION)}, ${SCENE_NAME[sceneAt(time)]}`);
  readout.textContent = `${clock(time)} / ${clock(DURATION)}`;
  document.body.dataset.scene = sceneAt(time);
  const scene = SCENE_NAME[sceneAt(time)];
  if (playing && scene !== announced) {
    announced = scene;
    live.textContent = scene;
  }
}

function tick(now: number): void {
  if (!playing) return;
  // A long gap means the tab was in the background: do not jump ahead.
  time = Math.min(DURATION, time + Math.min(0.1, (now - last) / 1000));
  last = now;
  draw();
  if (time >= DURATION) pause();
  else frame = requestAnimationFrame(tick);
}

function play(): void {
  if (time >= DURATION) time = 0;
  playing = true;
  last = performance.now();
  playBtn.textContent = 'Pause';
  document.body.dataset.film = 'playing';
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(tick);
}

function pause(): void {
  playing = false;
  cancelAnimationFrame(frame);
  playBtn.textContent = time >= DURATION ? 'Play again' : 'Play';
  document.body.dataset.film = time >= DURATION ? 'ended' : 'paused';
  draw();
}

scrub.addEventListener('input', () => {
  time = Number(scrub.value) || 0;
  if (playing) last = performance.now();
  else pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing) pause();
});

// --- Legs -----------------------------------------------------------------------------------
let active: LegId = legFromHash(location.hash) ?? 'spain';
const legTabs = h('div', { class: 'tr-legs', attrs: { role: 'group', 'aria-label': 'Legs of the trip' } });
const legPane = h('div', { class: 'tr-leg' });
let copied = '';

function pick(id: LegId, jump: boolean): void {
  active = id;
  copied = '';
  history.replaceState(null, '', `#leg=${id}`);
  renderLegs();
  if (jump) legPane.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest' });
}

function shareLeg(leg: TourLeg): void {
  const link = `${location.origin}${location.pathname}#leg=${leg.id}`;
  copied = link;
  // The clipboard can be refused: the link is also shown, ready to copy by hand.
  void navigator.clipboard?.writeText(link).catch(() => undefined);
  renderLegs();
  live.textContent = `Link to the ${leg.name} leg is ready to share`;
}

function renderLegs(): void {
  legTabs.replaceChildren(
    ...tourLegs.map((l) =>
      h(
        'button',
        { class: `tr-legtab is-${l.id}`, attrs: { type: 'button', 'aria-pressed': String(l.id === active), 'data-leg': l.id }, on: { click: () => pick(l.id, false) } },
        h('span', { class: 'tr-legtab-num', text: l.number }),
        h('span', { class: 'tr-legtab-name', text: l.name }),
        h('span', { class: 'tr-legtab-where', text: l.where }),
      ),
    ),
  );
  const leg = legById(active)!;
  const tiles = tilesOf(leg);
  const listed = listedIn(leg);
  const FIRST = 10;
  const shots = highlights.filter((x) => {
    const place = placeById.get(x.place);
    return place !== undefined && leg.chapters.includes(place.chapter);
  });
  legPane.className = `tr-leg is-${leg.id}`;
  const parts: Array<HTMLElement | null> = [
    h(
      'div',
      { class: 'tr-leg-head' },
      h('p', { class: 'tr-eyebrow', text: `Leg ${leg.number} · ${tallyOf(leg)}` }),
      h('h3', { text: leg.where }),
      h('p', { class: 'tr-pitch', text: leg.pitch }),
      h(
        'div',
        { class: 'tr-actions' },
        ...leg.links.map((l, i) => h('a', { class: i === 0 ? 'tr-btn is-ink' : 'tr-btn', text: l.label, attrs: { href: new URL(l.page, home).href + (l.chapter ? `#chapter=${l.chapter}` : '') } })),
        button('Share this leg', () => shareLeg(leg), 'tr-btn'),
      ),
      copied ? h('input', { class: 'tr-link', attrs: { type: 'text', readonly: '', value: copied, 'aria-label': 'Share link' }, on: { focus: (e) => (e.target as HTMLInputElement).select() } }) : null,
    ),
    shots.length > 0
      ? h(
          'div',
          { class: 'tr-shots' },
          h('h4', { text: 'Best of this coast' }),
          h(
            'ul',
            { class: 'tr-shotlist' },
            ...shots.map((x) => {
              const place = placeById.get(x.place)!;
              return h(
                'li',
                {},
                h(
                  'a',
                  { class: 'tr-shot', attrs: { href: `${new URL('list/', home).href}#place=${x.place}`, 'data-place': x.place } },
                  h('img', { attrs: { src: thumbUrl(x), alt: x.photo.shows, loading: 'lazy', decoding: 'async', width: '360', height: '240' } }),
                  h('span', { class: 'tr-shot-name', text: place.name }),
                  h('span', { class: 'tr-shot-credit', text: creditOf(x) }),
                ),
              );
            }),
          ),
          h('p', { class: 'tr-note', text: 'Real photographs from Wikimedia Commons, credited on each one. Tap one to find the place on the map.' }),
        )
      : null,
    listed.length > 0
      ? h(
          'div',
          { class: 'tr-listed' },
          h('h4', { text: 'On the shared list' }),
          h('ul', { class: 'tr-chips' }, ...listed.slice(0, FIRST).map((p) => h('li', { text: p.name })), listed.length > FIRST ? h('li', { class: 'is-more', text: `and ${listed.length - FIRST} more` }) : null),
          h('p', { class: 'tr-note', text: 'Names as they appear on the list. Every one is on the map page, with the list’s tips. Check that each is open before you go.' }),
        )
      : null,
    h(
      'ul',
      { class: 'tr-tiles' },
      ...tiles.map((t, i) =>
        h(
          'li',
          { class: 'tr-tile', attrs: { 'data-tile': t.id } },
          h('span', { class: 'tr-tile-num', text: String(i + 1).padStart(2, '0') }),
          h('h4', { text: t.title }),
          h('p', { class: 'tr-tile-sub', text: t.sub }),
          h('p', { class: 'tr-tile-text', text: t.text }),
          t.chips.length > 0 ? h('ul', { class: 'tr-chips is-small' }, ...t.chips.map((c) => h('li', { text: c }))) : null,
        ),
      ),
    ),
  ];
  legPane.replaceChildren(...parts.filter((p): p is HTMLElement => p !== null));
}

// --- Page -----------------------------------------------------------------------------------
root.append(
  h(
    'header',
    { class: 'tr-hero' },
    h('div', { class: 'tr-stripe' }),
    h(
      'div',
      { class: 'tr-hero-in' },
      h('p', { class: 'tr-eyebrow', text: 'Cobs on Tour · 2027' }),
      h('h1', { text: 'Spain, France and the Channel Islands' }),
      h('p', { class: 'tr-sub', text: `Three coasts, four friends and ${LIST_PLACES} places on the list.` }),
    ),
  ),
  h(
    'main',
    { class: 'tr-main' },
    h(
      'section',
      { class: 'tr-film', attrs: { 'aria-label': 'Advert film' } },
      stageEl,
      h('div', { class: 'tr-controls' }, playBtn, replayBtn, scrub, readout, h('a', { class: 'tr-btn', text: 'Skip to the trip', attrs: { href: '#legs' } })),
      h(
        'p',
        { class: 'tr-transcript' },
        `The film in words: a title card for 2027, then ${SCENES.length - 2} legs in order. Spain is Donostia and its pintxos bars. France is the route from Bordeaux to Mont Saint-Michel, drawn on a map. The Channel Islands are Jersey and Guernsey, reached by ferry. It ends on all three side by side.`,
      ),
    ),
    h('section', { class: 'tr-pick', id: 'legs', attrs: { 'aria-label': 'Pick your coast' } }, h('h2', { text: 'Pick your coast' }), legTabs, legPane),
  ),
  h('footer', { class: 'tr-foot' }, h('p', { text: 'Place notes come from the game and the planners and are still waiting for a human check. The map is a sketch, not a chart.' })),
  live,
);

renderLegs();
addEventListener('hashchange', () => {
  const id = legFromHash(location.hash);
  if (id && id !== active) pick(id, false);
});

// With reduced motion the film waits on its last frame as a poster; otherwise it starts by itself.
if (reducedMotion) {
  time = DURATION;
  pause();
  playBtn.textContent = 'Play film';
} else {
  draw();
  play();
}
// Squeezed text is measured against the real fonts once they arrive.
void document.fonts?.ready.then(() => draw());
document.body.dataset.ready = 'true';
