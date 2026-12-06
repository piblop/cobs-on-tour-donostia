/**
 * France and the Channel Islands trip planner: a sketch map, the route
 * with points of interest for each stop, and a day-by-day plan.
 */
import '@fontsource/big-shoulders-display/latin-700';
import '@fontsource/big-shoulders-display/latin-800';
import '@fontsource/instrument-sans/latin-400';
import '@fontsource/instrument-sans/latin-600';
import '@fontsource/newsreader/latin-400-italic';
import '../styles/france.css';
import { franceStops, FRANCE_MAX_DAYS, type FranceStop } from '../data/france.ts';
import { addStop, dayOf, decodePlan, emptyPlan, encodePlan, MIN_DAYS, moveStop, NOTE_MAX, parseStoredPlan, removeStop, setDayCount, setNote, stopCount, type Plan } from '../planner/plan.ts';
import { button, h, s } from '../planner/dom.ts';
import { ISLANDS, MAINLAND, MAP_H, MAP_LABELS, MAP_W, pathOf, project, RIVERS } from './geo.ts';
import { dayTitle, FRANCE_STORAGE_KEY, plannedIn, poiById, routeLegs, stopOfPoi, stopsOfDay, suggestedPlan, validPoiIds } from './trip.ts';

type View = 'route' | 'plan' | 'map';
const KIND_LABEL = { sight: 'Sight', walk: 'Walk', museum: 'Museum', beach: 'Beach', trip: 'Day trip' } as const;

const root = document.getElementById('app')!;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const legs = routeLegs();
const narrow = matchMedia('(max-width: 860px)');

// --- Saved plan ---------------------------------------------------------------------------------
let storageOk = true;
let plan: Plan = suggestedPlan();
// A plan opened from a share link is not saved over your own until you edit it.
const shared = decodePlan(location.hash, validPoiIds, FRANCE_MAX_DAYS);
let viewingShared = shared !== null;
if (shared) plan = shared;
else {
  try {
    const raw = localStorage.getItem(FRANCE_STORAGE_KEY);
    if (raw) plan = parseStoredPlan(raw, validPoiIds, FRANCE_MAX_DAYS);
  } catch {
    storageOk = false;
  }
}

function save(): void {
  if (viewingShared) {
    viewingShared = false;
    history.replaceState(null, '', location.pathname + location.search);
  }
  try {
    localStorage.setItem(FRANCE_STORAGE_KEY, JSON.stringify(plan));
  } catch {
    storageOk = false;
  }
}

// --- State --------------------------------------------------------------------------------------
let view: View = shared ? 'plan' : 'route';
let activeDay = 0;
let openStop: string | null = null;
let shareLink = '';
let confirmClear = false;
let message = '';

// --- Page skeleton ------------------------------------------------------------------------------
const tabs = h('nav', { class: 'fr-tabs', attrs: { 'aria-label': 'Sections' } });
const routePane = h('section', { class: 'fr-pane fr-route', attrs: { 'aria-label': 'Route and points of interest' } });
const planPane = h('section', { class: 'fr-pane fr-plan', attrs: { 'aria-label': 'My plan' } });
const live = h('p', { class: 'fr-live', attrs: { role: 'status', 'aria-live': 'polite' } });
const mapCaption = h('p', { class: 'fr-map-caption' });
const svg = s('svg', { viewBox: `0 0 ${MAP_W} ${MAP_H}`, class: 'fr-map', role: 'group', 'aria-label': 'Sketch map of the route from Bordeaux to Guernsey' });
const mapPane = h('aside', { class: 'fr-pane fr-mapwrap', attrs: { 'aria-label': 'Map' } }, svg as unknown as Node, mapCaption);

root.append(
  h(
    'header',
    { class: 'fr-hero' },
    h('div', { class: 'fr-stripe' }),
    h(
      'div',
      { class: 'fr-hero-in' },
      h('p', { class: 'fr-eyebrow', text: 'Cobs on Tour · trip planner' }),
      h('h1', { text: 'France and the Channel Islands' }),
      h('p', { class: 'fr-sub', text: 'Bordeaux to Guernsey in nine stops, with things to see at each one.' }),
    ),
    tabs,
  ),
  h('main', { class: 'fr-main' }, mapPane, h('div', { class: 'fr-side' }, routePane, planPane)),
  live,
);

// --- Map ----------------------------------------------------------------------------------------
const markers = new Map<string, { g: SVGGElement; badge: SVGTextElement }>();

function buildMap(): void {
  svg.append(
    s('rect', { x: -200, y: -200, width: MAP_W + 400, height: MAP_H + 400, class: 'fr-sea' }),
    s('path', { d: pathOf(MAINLAND, true), class: 'fr-land' }),
    ...ISLANDS.map((i) => s('path', { d: pathOf(i.shape, true), class: 'fr-land' })),
    ...RIVERS.map((r) => s('path', { d: pathOf(r, false), class: 'fr-river' })),
  );
  for (const l of MAP_LABELS) {
    const p = project(l.lon, l.lat);
    if (l.kind === 'town') svg.append(s('circle', { cx: p.x, cy: p.y, r: 1.4, class: 'fr-town-dot' }));
    const t = s('text', { x: p.x + (l.kind === 'town' ? 4 : 0), y: p.y + (l.kind === 'town' ? 2.5 : 0), class: `fr-label fr-label-${l.kind}` });
    t.textContent = l.text;
    svg.append(t);
  }
  for (const leg of legs) {
    const a = project(leg.from.lon, leg.from.lat);
    const b = project(leg.to.lon, leg.to.lat);
    svg.append(s('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: leg.ferry ? 'fr-leg is-ferry' : 'fr-leg' }));
  }
  // Names sit left or right of the pin so neighbours such as Dinan and Saint-Malo do not collide.
  const side: Record<string, 'l' | 'r' | 'b'> = { dinan: 'l', 'saint-malo': 'l', 'mont-saint-michel': 'r', jersey: 'r', guernsey: 'l', 'le-palais': 'l', vannes: 'r', 'la-rochelle': 'r', bordeaux: 'r' };
  franceStops.forEach((st, i) => {
    const p = project(st.lon, st.lat);
    const where = side[st.id] ?? 'r';
    const name = s('text', { x: where === 'l' ? -11 : 11, y: st.id === 'saint-malo' ? -3.5 : st.id === 'dinan' ? 6 : 3.6, class: 'fr-pin-name', 'text-anchor': where === 'l' ? 'end' : 'start' });
    name.textContent = st.name.split(',')[0];
    const num = s('text', { x: 0, y: 3.4, class: 'fr-pin-num', 'text-anchor': 'middle' });
    num.textContent = String(i + 1);
    const badge = s('text', { x: 0, y: -11, class: 'fr-pin-badge', 'text-anchor': 'middle' });
    const g = s('g', { class: 'fr-pin', transform: `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`, tabindex: 0, role: 'button' }, s('circle', { r: 8, class: 'fr-pin-dot' }), num, name, badge);
    g.addEventListener('click', () => toggleStop(st.id, true));
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleStop(st.id, true);
      }
    });
    svg.append(g);
    markers.set(st.id, { g, badge });
  });
}

/** Ease the map's view box towards a box, or jump when motion is reduced. */
let box = { x: 0, y: 0, w: MAP_W, h: MAP_H };
let zoomRun = 0;
function zoomTo(target: { x: number; y: number; w: number; h: number }): void {
  const from = { ...box };
  const run = ++zoomRun;
  const start = performance.now();
  const step = (now: number): void => {
    if (run !== zoomRun) return;
    const t = reducedMotion ? 1 : Math.min(1, (now - start) / 650);
    const e = 1 - (1 - t) ** 3;
    box = { x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e, w: from.w + (target.w - from.w) * e, h: from.h + (target.h - from.h) * e };
    svg.setAttribute('viewBox', `${box.x.toFixed(2)} ${box.y.toFixed(2)} ${box.w.toFixed(2)} ${box.h.toFixed(2)}`);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function frameFor(stop: FranceStop | null, w = 190): { x: number; y: number; w: number; h: number } {
  if (!stop) return { x: 0, y: 0, w: MAP_W, h: MAP_H };
  const p = project(stop.lon, stop.lat);
  const hgt = (w * MAP_H) / MAP_W;
  return { x: p.x - w / 2, y: p.y - hgt / 2, w, h: hgt };
}

// --- Actions ------------------------------------------------------------------------------------
function say(text: string): void {
  message = text;
  live.textContent = '';
  window.setTimeout(() => (live.textContent = text), 30);
}

function commit(next: Plan, text: string): void {
  if (next === plan) return;
  plan = next;
  activeDay = Math.min(activeDay, plan.days.length - 1);
  shareLink = '';
  confirmClear = false;
  save();
  say(text);
  render();
}

function setView(next: View): void {
  view = next;
  render();
  window.scrollTo(0, 0);
}

function toggleStop(id: string, fromMap: boolean): void {
  openStop = openStop === id ? null : id;
  if (openStop && fromMap && view !== 'route') view = 'route';
  render();
  zoomTo(frameFor(franceStops.find((st) => st.id === openStop) ?? null));
  if (openStop && fromMap) routePane.querySelector(`[data-stop="${CSS.escape(openStop)}"]`)?.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
}

async function copyShareLink(): Promise<void> {
  shareLink = `${location.origin}${location.pathname}#plan=${encodePlan(plan)}`;
  let ok = false;
  try {
    await navigator.clipboard.writeText(shareLink);
    ok = true;
  } catch {
    ok = false;
  }
  say(ok ? 'Share link copied.' : 'Copy the link from the box below.');
  render();
}

// --- Rendering ----------------------------------------------------------------------------------
function keepFocus(region: HTMLElement, draw: () => void): void {
  const active = document.activeElement as HTMLElement | null;
  const key = active && region.contains(active) ? active.dataset.fk : undefined;
  draw();
  if (key) region.querySelector<HTMLElement>(`[data-fk="${CSS.escape(key)}"]`)?.focus();
}

function renderTabs(): void {
  const tab = (id: View, label: string, cls = '') => {
    const b = button(label, () => setView(id), `fr-tab ${cls}`.trim(), { 'data-fk': `tab-${id}` });
    b.setAttribute('aria-pressed', String(view === id));
    return b;
  };
  tabs.replaceChildren(tab('route', 'Route'), tab('plan', `My plan · ${stopCount(plan)}`), tab('map', 'Map', 'fr-tab-map'));
}

function dayPicker(): HTMLElement {
  return h(
    'div',
    { class: 'fr-daypick', attrs: { role: 'group', 'aria-label': 'Day to add to' } },
    h('span', { class: 'fr-daypick-label', text: 'Adding to' }),
    ...plan.days.map((d, i) => {
      const b = button(`Day ${i + 1}`, () => {
        activeDay = i;
        render();
      }, 'fr-chip', { 'data-fk': `pick-${i}` });
      b.setAttribute('aria-pressed', String(i === activeDay));
      if (d.stops.length > 0) b.append(h('span', { class: 'fr-chip-n', text: String(d.stops.length) }));
      return b;
    }),
  );
}

function renderRoute(): void {
  const cards = franceStops.map((st, i) => {
    const open = openStop === st.id;
    const leg = i > 0 ? legs[i - 1] : null;
    const planned = plannedIn(plan, st);
    const head = h(
      'button',
      { class: 'fr-stop-head', attrs: { type: 'button', 'aria-expanded': String(open), 'data-fk': `stop-${st.id}` }, on: { click: () => toggleStop(st.id, false) } },
      h('span', { class: 'fr-stop-no', text: String(i + 1) }),
      h('span', { class: 'fr-stop-title' }, h('b', { text: st.name }), h('span', { class: 'fr-stop-region', text: st.region })),
      h('span', { class: 'fr-stop-count', text: `${planned}/${st.pois.length} planned` }),
    );
    const body = open
      ? h(
          'div',
          { class: 'fr-stop-body' },
          h('p', { class: 'fr-stop-fact', text: st.fact.text }),
          h(
            'ul',
            { class: 'fr-pois' },
            ...st.pois.map((p) => {
              const on = dayOf(plan, p.id);
              return h(
                'li',
                { class: on >= 0 ? 'fr-poi is-planned' : 'fr-poi' },
                h(
                  'div',
                  { class: 'fr-poi-text' },
                  h('b', { text: p.name }),
                  h('span', { class: 'fr-tag', text: KIND_LABEL[p.kind] }),
                  p.onList ? h('span', { class: 'fr-tag is-list', text: 'On your list' }) : null,
                  h('p', { text: p.fact.text }),
                ),
                on >= 0
                  ? button(`Day ${on + 1} ✓`, () => commit(removeStop(plan, p.id), `${p.name} removed from the plan.`), 'fr-add is-on', { 'data-fk': `add-${p.id}`, 'aria-label': `${p.name}: planned on Day ${on + 1}. Remove` })
                  : button('+ Add', () => commit(addStop(plan, activeDay, p.id), `${p.name} added to Day ${activeDay + 1}.`), 'fr-add', { 'data-fk': `add-${p.id}`, 'aria-label': `Add ${p.name} to Day ${activeDay + 1}` }),
              );
            }),
          ),
        )
      : null;
    return h(
      'li',
      { class: open ? 'fr-stop is-open' : 'fr-stop', attrs: { 'data-stop': st.id } },
      leg ? h('p', { class: leg.ferry ? 'fr-leg-note is-ferry' : 'fr-leg-note', text: `${leg.ferry ? '⛴' : '↓'} ${st.arrive} · about ${leg.km} km in a straight line` }) : null,
      head,
      body,
    );
  });
  routePane.replaceChildren(
    h('h2', { class: 'fr-h2', text: 'The route' }),
    h('p', { class: 'fr-lede', text: 'Open a stop to see what is there, then add what you like to a day.' }),
    dayPicker(),
    h('ol', { class: 'fr-stops' }, ...cards),
    h('p', { class: 'fr-fine', text: 'Jersey and Guernsey are not part of France or the EU: take passports, and expect pounds rather than euros. Ferry routes and timetables change by season, so check them before fixing dates.' }),
  );
}

function renderPlan(): void {
  const total = stopCount(plan);
  const days = plan.days.map((d, i) =>
    h(
      'li',
      { class: i === activeDay ? 'fr-day is-active' : 'fr-day', attrs: { 'data-day': String(i) } },
      h(
        'div',
        { class: 'fr-day-head' },
        h('h3', { class: 'fr-day-title', text: dayTitle(plan, i) }),
        (() => {
          const b = button(i === activeDay ? 'On the map' : 'Show on map', () => {
            activeDay = i;
            openStop = null;
            if (narrow.matches) view = 'map';
            render();
            const first = stopsOfDay(plan, i)[0] ?? null;
            zoomTo(first && stopsOfDay(plan, i).length === 1 ? frameFor(first, 260) : frameFor(null));
            if (narrow.matches) window.scrollTo(0, 0);
          }, 'fr-mini', { 'data-fk': `show-${i}` });
          b.setAttribute('aria-pressed', String(i === activeDay));
          return b;
        })(),
      ),
      d.stops.length === 0
        ? h('p', { class: 'fr-empty', text: 'Nothing yet. Add places from the Route tab.' })
        : h(
            'ol',
            { class: 'fr-items' },
            ...d.stops.map((id, n) => {
              const p = poiById.get(id)!;
              const move = h('select', { class: 'fr-move', attrs: { 'aria-label': `Move ${p.name} to another day`, 'data-fk': `mv-${id}` }, on: { change: (e) => commit(addStop(plan, Number((e.target as HTMLSelectElement).value), id), `${p.name} moved.`) } }, ...plan.days.map((_, k) => {
                const o = h('option', { text: `Day ${k + 1}`, attrs: { value: String(k) } });
                o.selected = k === i;
                return o;
              }));
              const up = button('↑', () => commit(moveStop(plan, id, -1), `${p.name} moved earlier.`), 'fr-icon', { 'aria-label': `Move ${p.name} earlier`, 'data-fk': `up-${id}` });
              const down = button('↓', () => commit(moveStop(plan, id, 1), `${p.name} moved later.`), 'fr-icon', { 'aria-label': `Move ${p.name} later`, 'data-fk': `dn-${id}` });
              up.disabled = n === 0;
              down.disabled = n === d.stops.length - 1;
              return h(
                'li',
                { class: 'fr-item' },
                h('div', { class: 'fr-item-text' }, h('b', { text: p.name }), h('span', { class: 'fr-item-where', text: stopOfPoi.get(id)!.name })),
                h('div', { class: 'fr-item-tools' }, up, down, move, button('✕', () => commit(removeStop(plan, id), `${p.name} removed.`), 'fr-icon', { 'aria-label': `Remove ${p.name}`, 'data-fk': `rm-${id}` })),
              );
            }),
          ),
      h('textarea', {
        class: 'fr-note',
        attrs: { rows: '2', maxlength: String(NOTE_MAX), placeholder: 'Notes: where you are staying, ferry times, bookings', 'aria-label': `Notes for Day ${i + 1}`, 'data-fk': `note-${i}` },
        on: {
          change: (e) => {
            plan = setNote(plan, i, (e.target as HTMLTextAreaElement).value);
            shareLink = '';
            save();
          },
        },
      }),
    ),
  );
  days.forEach((li, i) => ((li.querySelector('textarea') as HTMLTextAreaElement).value = plan.days[i].note));

  const stepper = h(
    'div',
    { class: 'fr-stepper', attrs: { role: 'group', 'aria-label': 'Number of days' } },
    (() => {
      const b = button('−', () => commit(setDayCount(plan, plan.days.length - 1, FRANCE_MAX_DAYS), `${plan.days.length - 1} days.`), 'fr-icon', { 'aria-label': 'One day fewer', 'data-fk': 'days-less' });
      b.disabled = plan.days.length <= MIN_DAYS;
      return b;
    })(),
    h('b', { text: `${plan.days.length} ${plan.days.length === 1 ? 'day' : 'days'}` }),
    (() => {
      const b = button('+', () => commit(setDayCount(plan, plan.days.length + 1, FRANCE_MAX_DAYS), `${plan.days.length + 1} days.`), 'fr-icon', { 'aria-label': 'One day more', 'data-fk': 'days-more' });
      b.disabled = plan.days.length >= FRANCE_MAX_DAYS;
      return b;
    })(),
  );

  const linkBox = shareLink ? h('input', { class: 'fr-link', attrs: { type: 'text', readonly: '', 'aria-label': 'Share link' } }) : null;
  if (linkBox) {
    linkBox.value = shareLink;
    linkBox.addEventListener('focus', () => linkBox.select());
  }

  const parts: Array<Node | null> = [
    h('h2', { class: 'fr-h2', text: 'My plan' }),
    viewingShared ? h('p', { class: 'fr-shared', text: 'You are looking at a shared plan. Change anything and it is saved as yours.' }) : null,
    h('p', { class: 'fr-lede', text: `${total} ${total === 1 ? 'place' : 'places'} over ${plan.days.length} ${plan.days.length === 1 ? 'day' : 'days'}. It starts as a suggestion: change whatever you like.` }),
    stepper,
    h('ol', { class: 'fr-days' }, ...days),
    h(
      'div',
      { class: 'fr-tools' },
      button('Copy share link', () => void copyShareLink(), 'fr-btn', { 'data-fk': 'share' }),
      button('Print', () => window.print(), 'fr-btn is-sand', { 'data-fk': 'print' }),
      button('Use suggested plan', () => commit(suggestedPlan(), 'Back to the suggested plan.'), 'fr-btn is-sand', { 'data-fk': 'suggest' }),
      ...(confirmClear
        ? [
            button('Yes, clear it', () => commit(emptyPlan(plan.days.length, FRANCE_MAX_DAYS), 'Plan cleared.'), 'fr-btn is-ink', { 'data-fk': 'clear-yes' }),
            button('Keep it', () => {
              confirmClear = false;
              render();
            }, 'fr-btn is-sand', { 'data-fk': 'clear-no' }),
          ]
        : [
            button('Clear plan', () => {
              confirmClear = true;
              render();
            }, 'fr-btn is-sand', { 'data-fk': 'clear' }),
          ]),
    ),
    linkBox,
    message ? h('p', { class: 'fr-message', text: message }) : null,
    storageOk ? null : h('p', { class: 'fr-fine', text: 'This browser is not letting the page save, so the plan will be lost when you close it. Use the share link to keep it.' }),
    h('p', { class: 'fr-fine', text: 'The notes on each place have not been checked against sources yet. Confirm opening times, tides and ferries before relying on them.' }),
  ];
  planPane.replaceChildren(...parts.filter((n): n is Node => n !== null));
}

function renderMap(): void {
  const today = new Set(stopsOfDay(plan, activeDay).map((st) => st.id));
  for (const st of franceStops) {
    const m = markers.get(st.id)!;
    const n = plannedIn(plan, st);
    m.g.classList.toggle('is-today', today.has(st.id));
    m.g.classList.toggle('is-open', openStop === st.id);
    m.g.setAttribute('aria-pressed', String(openStop === st.id));
    m.g.setAttribute('aria-label', `${st.name}: ${n} of ${st.pois.length} places planned${today.has(st.id) ? `, on Day ${activeDay + 1}` : ''}`);
    m.badge.textContent = today.has(st.id) ? `Day ${activeDay + 1}` : '';
  }
  const names = [...today].map((id) => franceStops.find((st) => st.id === id)!.name);
  mapCaption.textContent = names.length > 0 ? `Day ${activeDay + 1}: ${names.join(' and ')}. Dashed lines are ferries.` : `Day ${activeDay + 1} is empty. Dashed lines are ferries.`;
}

function render(): void {
  document.body.dataset.view = view;
  keepFocus(tabs, renderTabs);
  keepFocus(routePane, renderRoute);
  keepFocus(planPane, renderPlan);
  renderMap();
}

buildMap();
render();
document.body.dataset.ready = 'true';
