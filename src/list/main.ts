/**
 * The list: every place on the shared list for the 2027 trip, on a sketch map,
 * with chapter and type filters and a shortlist that can be saved and shared.
 */
import '@fontsource/big-shoulders-display/latin-700';
import '@fontsource/big-shoulders-display/latin-800';
import '@fontsource/instrument-sans/latin-400';
import '@fontsource/instrument-sans/latin-600';
import '@fontsource/newsreader/latin-400-italic';
import '../styles/list.css';
import '../styles/spotlight.css';
import { highlightByPlace, highlights } from '../data/highlights.ts';
import { chapters, listKinds, tripList, type ChapterId, type ListKind, type ListPlace } from '../data/tripList.ts';
import { ISLANDS, MAINLAND, pathOf, project, RIVERS } from '../france/geo.ts';
import { button, h, s } from '../planner/dom.ts';
import { boxAround, chapterFromHash, decodePicks, encodePicks, filterPlaces, FULL_BOX, LIST_STORAGE_KEY, parseStoredPicks, placeById, placeFromHash, starIds, togglePick, type Box, type Filter } from './atlas.ts';
import { creditOf, thumbUrl } from './photos.ts';
import { buildSpotlight } from './spotlight.ts';
import { ATLAS_CITIES, ATLAS_H, ATLAS_LABELS, ATLAS_W, BORDER, SOUTH_COAST, SOUTH_LAND } from './coast.ts';

const root = document.getElementById('app')!;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow = matchMedia('(max-width: 900px)');
const home = new URL('../', location.href);
const KIND_LABEL: Record<ListKind, string> = { eat: 'Eat', drink: 'Wine', town: 'Town', sight: 'Sight', stay: 'Stay' };
const chapterOf = (id: ChapterId) => chapters.find((c) => c.id === id)!;

// --- Shortlist ----------------------------------------------------------------------------------
// A shortlist opened from a share link is shown, but not saved over your own until you change it.
const shared = decodePicks(location.hash);
let viewingShared = shared !== null;
let picks: string[] = shared ?? [];
if (!shared) {
  try {
    picks = parseStoredPicks(localStorage.getItem(LIST_STORAGE_KEY));
  } catch {
    // Storage is blocked: the shortlist lasts for this visit only.
  }
}

function savePicks(): void {
  if (viewingShared) {
    viewingShared = false;
    history.replaceState(null, '', location.pathname + location.search);
  }
  try {
    localStorage.setItem(LIST_STORAGE_KEY, JSON.stringify(picks));
  } catch {
    // Nothing to do: see above.
  }
}

// --- State --------------------------------------------------------------------------------------
const filter: Filter = { chapter: chapterFromHash(location.hash) ?? 'all', kind: 'all', picksOnly: shared !== null && shared.length > 0, starsOnly: false, query: '' };
let selected: string | null = placeFromHash(location.hash);
let shareLink = '';
let confirmClear = false;
let shownKey = '';
let justPicked: string | null = null;

// Cards step in as they scroll into view, once per set of places.
const reveal = reducedMotion || !('IntersectionObserver' in window) ? null : new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('is-in');
    reveal?.unobserve(e.target);
  }
}, { rootMargin: '0px 0px -5% 0px' });

/** A title as letters, so each can step in on its own. The text reads the same. */
function lettersOf(text: string): Array<HTMLElement | string> {
  let n = 0;
  return [...text].map((ch) => (ch === ' ' ? ' ' : h('span', { class: `ls-letter is-n${n++ % 8}`, text: ch })));
}

// --- Page skeleton ------------------------------------------------------------------------------
const svg = s('svg', { viewBox: `0 0 ${ATLAS_W} ${ATLAS_H.toFixed(0)}`, class: 'ls-map', role: 'group', 'aria-label': 'Sketch map of the trip, from La Rioja to Guernsey' });
const mapCaption = h('p', { class: 'ls-map-caption' });
const chapterTabs = h('div', { class: 'ls-chapters', attrs: { role: 'group', 'aria-label': 'Chapters' } });
const kindChips = h('div', { class: 'ls-kinds', attrs: { role: 'group', 'aria-label': 'Type of place' } });
const shortBar = h('div', { class: 'ls-short' });
const cards = h('ul', { class: 'ls-cards' });
const search = h('input', { class: 'ls-search-input', id: 'ls-search', attrs: { type: 'search', placeholder: 'Bar Nestor, Biarritz, cheese…', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'search', maxlength: '60' } });
const reset = button('Reset filters', resetFilters, 'ls-reset');
const lucky = button('Surprise me', surprise, 'ls-lucky', { title: 'Open a place at random from the ones showing' });
search.addEventListener('input', () => {
  filter.query = search.value;
  selected = null;
  render();
});
const count = h('p', { class: 'ls-count' });
const live = h('p', { class: 'ls-live', attrs: { role: 'status', 'aria-live': 'polite' } });

root.append(
  h('a', { class: 'ls-skip', text: 'Skip to the places', attrs: { href: '#results' } }),
  h(
    'header',
    { class: 'ls-hero' },
    h('div', { class: 'ls-stripe' }),
    h(
      'div',
      { class: 'ls-hero-in' },
      h('p', { class: 'ls-eyebrow', text: 'Cobs on Tour · 2027' }),
      h('h1', {}, ...lettersOf('The list')),
      h('p', { class: 'ls-sub', text: `${tripList.length} places from La Rioja to Guernsey, in ${chapters.length} chapters.` }),
      h(
        'nav',
        { class: 'ls-nav', attrs: { 'aria-label': 'Other pages' } },
        h('a', { text: 'Watch the film', attrs: { href: new URL('tour/', home).href } }),
        h('a', { text: 'Plan Donostia', attrs: { href: new URL('planner/', home).href } }),
        h('a', { text: 'Plan the France days', attrs: { href: new URL('france/', home).href } }),
      ),
    ),
  ),
  buildSpotlight({ reducedMotion, onOpen: openPlace }) ?? '',
  h(
    'main',
    { class: 'ls-main', id: 'places' },
    h(
      'div',
      { class: 'ls-filters' },
      h('div', { class: 'ls-search' }, h('label', { text: 'Search the list', attrs: { for: 'ls-search' } }), search),
      chapterTabs,
      kindChips,
      shortBar,
    ),
    h('aside', { class: 'ls-mapwrap', attrs: { 'aria-label': 'Map' } }, svg as unknown as Node, mapCaption),
    h('section', { class: 'ls-results', id: 'results', attrs: { 'aria-label': 'Places', tabindex: '-1' } }, h('div', { class: 'ls-countbar' }, count, h('div', { class: 'ls-countbar-actions' }, reset, lucky)), cards),
  ),
  h(
    'footer',
    { class: 'ls-foot' },
    h('p', { text: 'Tips are the list’s own notes, written by friends. They have not been checked, and neither have opening times. Pins are approximate and the map is a sketch, not a chart.' }),
    highlights.length > 0
      ? h(
          'details',
          { class: 'ls-credits' },
          h('summary', { text: `Photo credits · ${highlights.length}` }),
          h('p', { text: 'Photographs are from Wikimedia Commons, resized and cropped for this page, and kept under the licence named beside each one.' }),
          h(
            'ul',
            {},
            ...highlights.map((x) =>
              h(
                'li',
                {},
                `${placeById.get(x.place)?.name ?? x.place}: ${x.photo.shows}. `,
                h('a', { text: `Photo by ${x.photo.author}`, attrs: { href: x.photo.source, rel: 'noopener noreferrer', target: '_blank' } }),
                ', ',
                x.photo.licenceUrl ? h('a', { text: x.photo.licence, attrs: { href: x.photo.licenceUrl, rel: 'noopener noreferrer', target: '_blank' } }) : x.photo.licence,
                '.',
              ),
            ),
          ),
        )
      : null,
  ),
  live,
);

// --- Map ----------------------------------------------------------------------------------------
interface Mark {
  place: ListPlace;
  x: number;
  y: number;
  g: SVGGElement;
  dot: SVGCircleElement;
  ring: SVGCircleElement;
  halo: SVGCircleElement | null;
  label: SVGTextElement;
}
const marks = new Map<string, Mark>();
const cityNames: Array<{ el: SVGTextElement; x: number; y: number }> = [];
/** One ring that beats around whichever pin is chosen. */
const pulse = s('circle', { cx: 0, cy: 0, r: 1, class: 'ls-pulse', visibility: 'hidden' });
/** The place under the pointer or keyboard focus, on the map or in the cards. */
let hot: string | null = null;
let lastVisible: ReadonlySet<string> = new Set();

/** Hovering a pin lights its card, and the other way round. Nothing is filtered or scrolled. */
function setHot(id: string | null): void {
  if (hot === id) return;
  for (const was of hot ? [hot] : []) {
    marks.get(was)?.g.classList.remove('is-hot');
    cards.querySelector(`[data-place="${was}"]`)?.classList.remove('is-hot');
  }
  hot = id;
  if (id) {
    marks.get(id)?.g.classList.add('is-hot');
    cards.querySelector(`[data-place="${id}"]`)?.classList.add('is-hot');
  }
  sizeMarks(lastVisible);
}

function buildMap(): void {
  const north = pathOf(MAINLAND.slice(0, -1), false);
  const sea = s('radialGradient', { id: 'ls-sea-g', cx: '38%', cy: '48%', r: '75%' }, s('stop', { offset: '0', 'stop-color': '#cdeae4' }), s('stop', { offset: '0.55', 'stop-color': '#9fd0cf' }), s('stop', { offset: '1', 'stop-color': '#6fb3bb' }));
  svg.append(
    s('defs', {}, sea),
    s('rect', { x: -300, y: -300, width: ATLAS_W + 600, height: ATLAS_H + 600, fill: 'url(#ls-sea-g)' }),
    // The France sketch stops at its east edge; the land carries on past it.
    s('rect', { x: ATLAS_W - 0.5, y: project(0.4, 49.33).y, width: 300, height: ATLAS_H + 300, class: 'ls-land' }),
    // Spain carries on past the atlas's west and south edges too.
    s('rect', { x: -300, y: ATLAS_H - 0.5, width: ATLAS_W + 600, height: 300, class: 'ls-land' }),
    s('rect', { x: -300, y: project(-5.3, 43.55).y, width: 300.5, height: ATLAS_H, class: 'ls-land' }),
    s('path', { d: pathOf(MAINLAND, true), class: 'ls-land' }),
    s('path', { d: pathOf(SOUTH_LAND, true), class: 'ls-land' }),
    ...ISLANDS.map((i) => s('path', { d: pathOf(i.shape, true), class: 'ls-land ls-coast' })),
    s('path', { d: north, class: 'ls-coast' }),
    s('path', { d: pathOf(SOUTH_COAST, false), class: 'ls-coast' }),
    ...RIVERS.map((r) => s('path', { d: pathOf(r, false), class: 'ls-river' })),
    s('path', { d: pathOf(BORDER, false), class: 'ls-border' }),
  );
  for (const l of ATLAS_LABELS) {
    const at = project(l.lon, l.lat);
    const t = s('text', { x: at.x, y: at.y, class: `ls-label ls-label-${l.kind}`, 'text-anchor': 'middle' });
    t.textContent = l.text;
    svg.append(t);
  }
  const labels = s('g', {});
  for (const c of ATLAS_CITIES) {
    const at = project(c.lon, c.lat);
    const el = s('text', { x: at.x, y: at.y, class: 'ls-city-name', 'text-anchor': 'middle' });
    el.textContent = c.text;
    labels.append(el);
    cityNames.push({ el, x: at.x, y: at.y });
  }
  // Pins land in travelling order, south to north.
  const pinned = tripList.filter((p) => p.lat !== undefined).sort((a, b) => a.lat! - b.lat!);
  const wave = new Map(pinned.map((p, i) => [p.id, Math.floor((i / pinned.length) * 10)] as const));
  svg.append(pulse);
  for (const place of tripList) {
    if (place.lat === undefined || place.lon === undefined) continue;
    const at = project(place.lon, place.lat);
    const ring = s('circle', { cx: at.x, cy: at.y, r: 1, class: 'ls-ring' });
    const dot = s('circle', { cx: at.x, cy: at.y, r: 1, class: `ls-dot is-${place.chapter} is-w${wave.get(place.id) ?? 0}` });
    const halo = starIds.has(place.id) ? s('circle', { cx: at.x, cy: at.y, r: 1, class: 'ls-halo' }) : null;
    const g = s('g', { class: 'ls-mark', tabindex: 0, role: 'button', 'aria-label': `${place.name}, ${place.near}${halo ? ', a highlight' : ''}` }, ring, ...(halo ? [halo] : []), dot);
    g.addEventListener('click', () => select(place.id, 'map'));
    g.addEventListener('pointerenter', () => setHot(place.id));
    g.addEventListener('pointerleave', () => setHot(null));
    g.addEventListener('focus', () => setHot(place.id));
    g.addEventListener('blur', () => setHot(null));
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        select(place.id, 'map');
      }
    });
    const label = s('text', { x: at.x, y: at.y, class: 'ls-pin-name' });
    label.textContent = place.name;
    svg.append(g);
    labels.append(label);
    marks.set(place.id, { place, x: at.x, y: at.y, g, dot, ring, halo, label });
  }
  svg.append(labels);
}

let box: Box = { ...FULL_BOX };
let zoomRun = 0;

/** Dots and names keep the same size on screen whatever the zoom. */
function sizeMarks(visible: ReadonlySet<string>): void {
  lastVisible = visible;
  const unit = Math.max(box.w / ATLAS_W, box.h / ATLAS_H) * ATLAS_W;
  const r = unit * 0.011;
  const zoomedIn = unit < 150;
  svg.classList.toggle('is-zoomed', zoomedIn);
  for (const c of cityNames) {
    c.el.setAttribute('visibility', zoomedIn ? 'visible' : 'hidden');
    c.el.setAttribute('font-size', (unit * 0.034).toFixed(3));
    c.el.setAttribute('y', (c.y - r * 2.6).toFixed(2));
  }
  for (const m of marks.values()) {
    const on = m.place.id === selected;
    const warm = m.place.id === hot;
    m.dot.setAttribute('r', (on ? r * 1.5 : warm ? r * 1.35 : r).toFixed(3));
    m.ring.setAttribute('r', (r * 2.6).toFixed(3));
    m.halo?.setAttribute('r', (r * 1.75).toFixed(3));
    const named = on || warm || (zoomedIn && m.place.kind === 'town' && visible.has(m.place.id));
    m.label.setAttribute('visibility', named ? 'visible' : 'hidden');
    m.label.setAttribute('font-size', (unit * (on ? 0.036 : 0.03)).toFixed(3));
    m.label.setAttribute('x', (m.x + r * 2).toFixed(2));
    m.label.setAttribute('y', (m.y + r * 0.9).toFixed(2));
  }
  const sel = selected ? marks.get(selected) : undefined;
  if (sel) {
    pulse.setAttribute('cx', String(sel.x));
    pulse.setAttribute('cy', String(sel.y));
    pulse.setAttribute('r', (r * 3.4).toFixed(3));
    pulse.setAttribute('class', `ls-pulse is-${sel.place.chapter}`);
  }
  pulse.setAttribute('visibility', sel ? 'visible' : 'hidden');
}

function zoomTo(target: Box, visible: ReadonlySet<string>): void {
  const from = { ...box };
  const run = ++zoomRun;
  const start = performance.now();
  const step = (now: number): void => {
    if (run !== zoomRun) return;
    const t = reducedMotion ? 1 : Math.min(1, (now - start) / 700);
    const e = 1 - (1 - t) ** 3;
    box = { x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e, w: from.w + (target.w - from.w) * e, h: from.h + (target.h - from.h) * e };
    svg.setAttribute('viewBox', `${box.x.toFixed(2)} ${box.y.toFixed(2)} ${box.w.toFixed(2)} ${box.h.toFixed(2)}`);
    sizeMarks(visible);
    if (t < 1) requestAnimationFrame(step);
  };
  if (reducedMotion) step(start);
  else requestAnimationFrame(step);
}

// --- Actions ------------------------------------------------------------------------------------
function say(text: string): void {
  live.textContent = '';
  window.setTimeout(() => (live.textContent = text), 30);
}

function select(id: string | null, from: 'map' | 'card'): void {
  selected = selected === id ? null : id;
  const place = selected ? placeById.get(selected) : undefined;
  if (place && from === 'map' && !filterPlaces(filter, picks).includes(place)) {
    // The pin is outside the current filters: open its chapter so its card can be shown.
    filter.chapter = place.chapter;
    filter.kind = 'all';
    filter.picksOnly = false;
    filter.starsOnly = false;
    filter.query = '';
    search.value = '';
  }
  render();
  if (!place) return;
  say(`${place.name}, ${place.near}`);
  const smooth: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';
  if (from === 'map') cards.querySelector(`[data-place="${place.id}"]`)?.scrollIntoView({ behavior: smooth, block: 'nearest' });
  else if (narrow.matches) svg.scrollIntoView({ behavior: smooth, block: 'start' });
}

/** Open a place from the spotlight or a link: its chapter, its card and its pin. */
function openPlace(id: string): void {
  if (!placeById.has(id)) return;
  selected = null;
  select(id, 'map');
  if (narrow.matches) svg.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
}

function toggle(place: ListPlace): void {
  const had = picks.includes(place.id);
  picks = togglePick(picks, place.id);
  shareLink = '';
  confirmClear = false;
  savePicks();
  say(had ? `${place.name} removed from your shortlist` : `${place.name} added to your shortlist`);
  justPicked = had ? null : place.id;
  render();
  justPicked = null;
}

/** Open one of the places now showing, picked at random. */
function surprise(): void {
  const pool = filterPlaces(filter, picks).filter((p) => marks.has(p.id) && p.id !== selected);
  const pick = pool[Math.floor(Math.random() * pool.length)];
  if (pick) openPlace(pick.id);
}

function resetFilters(): void {
  filter.kind = 'all';
  filter.picksOnly = false;
  filter.starsOnly = false;
  filter.query = '';
  search.value = '';
  selected = null;
  setChapter('all');
}

function setChapter(id: ChapterId | 'all'): void {
  filter.chapter = id;
  selected = null;
  if (!viewingShared) history.replaceState(null, '', id === 'all' ? location.pathname + location.search : `#chapter=${id}`);
  render();
}

function copyShare(): void {
  shareLink = `${location.origin}${location.pathname}${encodePicks(picks)}`;
  // The clipboard can be refused: the link is also shown, ready to copy by hand.
  void navigator.clipboard?.writeText(shareLink).catch(() => undefined);
  say('Share link ready');
  render();
}

// --- Render -------------------------------------------------------------------------------------
function pill(label: string, pressed: boolean, onClick: () => void, cls: string, attrs: Record<string, string> = {}): HTMLButtonElement {
  return button(label, onClick, cls, { 'aria-pressed': String(pressed), ...attrs });
}

function render(): void {
  const shown = filterPlaces(filter, picks);
  const visible = new Set(shown.map((p) => p.id));

  chapterTabs.replaceChildren(
    pill(`All · ${tripList.length}`, filter.chapter === 'all', () => setChapter('all'), 'ls-chapter is-all', { 'data-chapter': 'all' }),
    ...chapters.map((c) => {
      const n = tripList.filter((p) => p.chapter === c.id).length;
      return h(
        'button',
        { class: `ls-chapter is-${c.id}`, attrs: { type: 'button', 'aria-pressed': String(filter.chapter === c.id), 'data-chapter': c.id }, on: { click: () => setChapter(c.id) } },
        h('span', { class: 'ls-chapter-num', text: `${c.number} · ${n}` }),
        h('span', { class: 'ls-chapter-name', text: c.name }),
      );
    }),
  );

  const kindParts: Array<HTMLElement | null> = [
    pill('Everything', filter.kind === 'all', () => ((filter.kind = 'all'), render()), 'ls-kind'),
    ...listKinds.map((k) => pill(k.label, filter.kind === k.id, () => ((filter.kind = k.id), render()), 'ls-kind', { 'data-kind': k.id })),
    starIds.size > 0 ? pill(`★ Highlights · ${starIds.size}`, filter.starsOnly === true, () => ((filter.starsOnly = !filter.starsOnly), (selected = null), render()), 'ls-kind is-star', { 'data-kind': 'star' }) : null,
  ];
  kindChips.replaceChildren(...kindParts.filter((p): p is HTMLElement => p !== null));

  const shortParts: Array<HTMLElement | null> = [
    viewingShared ? h('p', { class: 'ls-shared', text: 'You are looking at a shared shortlist. Change it and it becomes yours.' }) : null,
    pill(`My shortlist · ${picks.length}`, filter.picksOnly, () => ((filter.picksOnly = !filter.picksOnly), (selected = null), render()), 'ls-btn is-heart'),
    picks.length > 0 ? button('Copy share link', copyShare, 'ls-btn') : null,
    picks.length > 0 && !confirmClear ? button('Clear shortlist', () => ((confirmClear = true), render()), 'ls-btn') : null,
    confirmClear
      ? button(
          'Yes, clear it',
          () => {
            picks = [];
            confirmClear = false;
            shareLink = '';
            filter.picksOnly = false;
            savePicks();
            say('Shortlist cleared');
            render();
          },
          'ls-btn is-ink',
        )
      : null,
    confirmClear ? button('Keep it', () => ((confirmClear = false), render()), 'ls-btn') : null,
    shareLink ? h('input', { class: 'ls-link', attrs: { type: 'text', readonly: '', value: shareLink, 'aria-label': 'Share link' }, on: { focus: (e) => (e.target as HTMLInputElement).select() } }) : null,
  ];
  shortBar.replaceChildren(...shortParts.filter((p): p is HTMLElement => p !== null));

  const where = filter.chapter === 'all' ? 'the whole trip' : chapterOf(filter.chapter).name;
  const narrowed = filter.kind !== 'all' || filter.picksOnly || filter.starsOnly === true || (filter.query ?? '').trim() !== '';
  const asked = (filter.query ?? '').trim();
  count.textContent =
    shown.length === 0
      ? filter.picksOnly && !asked
        ? 'Nothing on your shortlist here yet. Tap a heart to add a place.'
        : asked
          ? `Nothing in ${where} matches “${asked}”.`
          : 'Nothing matches those filters.'
      : `${shown.length} ${shown.length === 1 ? 'place' : 'places'} in ${where}${asked ? ` matching “${asked}”` : ''}`;
  reset.hidden = !(narrowed || filter.chapter !== 'all');

  const key = shown.map((p) => p.id).join('.');
  const fresh = key !== shownKey && reveal !== null;
  shownKey = key;
  reveal?.disconnect();
  lucky.hidden = shown.filter((p) => marks.has(p.id)).length < 2;
  cards.replaceChildren(
    ...shown.map((p, index) => {
      const picked = picks.includes(p.id);
      const onMap = marks.has(p.id);
      const star = highlightByPlace.get(p.id);
      const card = h(
        'li',
        { class: `ls-card is-${p.chapter}${star ? ' is-star' : ''}${p.id === selected ? ' is-selected' : ''}${p.id === hot ? ' is-hot' : ''}${fresh ? ` is-wait is-s${index % 4}` : ''}`, attrs: { 'data-place': p.id } },
        star
          ? h(
              'figure',
              { class: 'ls-photo' },
              h('img', { attrs: { src: thumbUrl(star), alt: star.photo.shows, loading: 'lazy', decoding: 'async', width: '360', height: '240' } }),
              h('span', { class: 'ls-star', text: '★ Highlight' }),
              h('figcaption', { text: creditOf(star) }),
            )
          : null,
        h(
          'div',
          { class: 'ls-card-top' },
          h('span', { class: 'ls-tag', text: KIND_LABEL[p.kind] }),
          h('span', { class: 'ls-near', text: p.near }),
          button(picked ? '♥' : '♡', () => toggle(p), picked ? `ls-heart is-on${p.id === justPicked ? ' is-pop' : ''}` : 'ls-heart', { 'aria-pressed': String(picked), 'aria-label': picked ? `Remove ${p.name} from shortlist` : `Add ${p.name} to shortlist`, title: picked ? 'On your shortlist' : 'Add to shortlist' }),
        ),
        h('h3', { text: p.name }),
        p.tip ? h('p', { class: 'ls-tip' }, h('span', { class: 'ls-tip-label', text: 'Tip from the list: ' }), p.tip) : null,
        onMap
          ? button(p.id === selected ? 'Hide on map' : 'Show on map', () => select(p.id, 'card'), 'ls-maplink', { 'aria-label': `${p.id === selected ? 'Hide' : 'Show'} ${p.name} on the map`, 'aria-pressed': String(p.id === selected) })
          : h('span', { class: 'ls-nomap', text: 'Not on the map' }),
      );
      if (onMap) {
        card.addEventListener('pointerenter', () => setHot(p.id));
        card.addEventListener('pointerleave', () => setHot(null));
      }
      if (fresh) reveal?.observe(card);
      return card;
    }),
  );

  for (const m of marks.values()) {
    const cls = ['ls-mark'];
    if (!visible.has(m.place.id)) cls.push('is-dim');
    if (picks.includes(m.place.id)) cls.push('is-picked');
    if (m.place.id === selected) cls.push('is-selected');
    if (m.place.id === hot) cls.push('is-hot');
    m.g.setAttribute('class', cls.join(' '));
  }
  const sel = selected ? placeById.get(selected) : undefined;
  const target = sel ? boxAround([sel], 30) : filter.chapter === 'all' && filter.kind === 'all' && !filter.picksOnly && !filter.starsOnly ? FULL_BOX : boxAround(shown);
  zoomTo(target, visible);
  mapCaption.textContent = sel ? `${sel.name} · ${sel.near}` : `Showing ${where}. Tap a pin for its card.`;
  document.body.dataset.shown = String(shown.length);
}

buildMap();
render();
// Opened from a "#place=" link: bring its card into view.
if (selected) cards.querySelector(`[data-place="${selected}"]`)?.scrollIntoView({ block: 'nearest' });
addEventListener('hashchange', () => {
  const id = chapterFromHash(location.hash);
  if (id && id !== filter.chapter) setChapter(id);
  const place = placeFromHash(location.hash);
  if (place) openPlace(place);
});
// "/" jumps to the search box, as on most lists.
addEventListener('keydown', (e) => {
  const el = e.target as HTMLElement | null;
  if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || el?.closest('input, textarea, select')) return;
  e.preventDefault();
  search.focus();
});
document.body.dataset.ready = 'true';
