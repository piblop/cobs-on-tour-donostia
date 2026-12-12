/**
 * Donostia / San Sebastián trip planner.
 * A planning page first: a rack of places, a plan of days you drag them onto,
 * and the game's 3D bay as the map beside it. An opening film plays on arrival.
 */
import '@fontsource/big-shoulders-display/latin-700';
import '@fontsource/big-shoulders-display/latin-800';
import '@fontsource/instrument-sans/latin-400';
import '@fontsource/instrument-sans/latin-600';
import '@fontsource/newsreader/latin-400-italic';
import '../styles/planner.css';
import * as THREE from 'three';
import gsap from 'gsap';
import { placeKinds, type PlaceKind } from '../data/planner.ts';
import type { QualityPreset } from '../engine/renderer.ts';
import { Beacons, type BeaconMode } from './beacons.ts';
import { cobbaSays, type CobbaEvent } from './cobba.ts';
import { Director, type View } from './director.ts';
import { button, h, s } from './dom.ts';
import { GOLDEN_HOUR, playFilm } from './film.ts';
import { resolvePlaces } from './places.ts';
import {
  MAX_DAYS,
  MIN_DAYS,
  NOTE_MAX,
  STORAGE_KEY,
  addStop,
  dayOf,
  decodePlan,
  emptyPlan,
  encodePlan,
  moveStop,
  parseStoredPlan,
  removeStop,
  setDayCount,
  setNote,
  stopCount,
  type Plan,
} from './plan.ts';
import { Stage } from './stage.ts';

const TIMES: Array<{ id: string; label: string; hour: number }> = [
  { id: 'dawn', label: 'Dawn', hour: 7.1 },
  { id: 'day', label: 'Day', hour: 12.5 },
  { id: 'golden', label: 'Golden', hour: GOLDEN_HOUR },
  { id: 'night', label: 'Night', hour: 22.6 },
];

function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
}

function pickQuality(): QualityPreset {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const coarse = matchMedia('(pointer: coarse)').matches;
  if (small && coarse) return 'low';
  return coarse ? 'medium' : 'high';
}

const nodes = (...list: Array<Node | null>): Node[] => list.filter((n): n is Node => n !== null);
const frame = (): Promise<void> => new Promise((r) => requestAnimationFrame(() => r()));

/** Cobba the clam: a small original drawing made for this page. */
function drawCobba(): SVGSVGElement {
  return s(
    'svg',
    { viewBox: '0 0 120 96', class: 'cobba-art', 'aria-hidden': 'true' },
    s('ellipse', { cx: 60, cy: 86, rx: 46, ry: 7, class: 'cobba-shadow' }),
    s('path', { d: 'M14 58 q46 24 92 0 q3 14 -9 20 q-37 12 -74 0 q-12 -6 -9 -20Z', class: 'cobba-shell' }),
    s('path', { d: 'M16 58 q44 20 88 0 q-44 12 -88 0Z', class: 'cobba-mouth' }),
    s('path', { d: 'M12 56 q4 -44 48 -46 q44 2 48 46 q-48 20 -96 0Z', class: 'cobba-shell' }),
    s('path', { d: 'M60 12 v50 M40 16 q-8 22 -6 44 M80 16 q8 22 6 44 M24 30 q-6 14 -4 28 M96 30 q6 14 4 28', class: 'cobba-ridge' }),
    s('circle', { cx: 46, cy: 44, r: 8, class: 'cobba-eye' }),
    s('circle', { cx: 74, cy: 44, r: 8, class: 'cobba-eye' }),
    s('circle', { cx: 48, cy: 45, r: 3.4, class: 'cobba-pupil' }),
    s('circle', { cx: 76, cy: 45, r: 3.4, class: 'cobba-pupil' }),
  );
}

async function boot(): Promise<void> {
  const root = document.getElementById('planner')!;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!webglAvailable()) {
    root.append(
      h(
        'div',
        { class: 'pl-fatal' },
        h('h1', { text: 'Donostia planner' }),
        h('p', { text: 'This planner draws the bay in 3D and needs WebGL. Try a current browser, or turn on hardware acceleration.' }),
      ),
    );
    return;
  }

  const loading = h('div', { class: 'pl-loading', attrs: { role: 'status' } }, h('p', { class: 'pl-loading-title', text: 'Donostia' }), h('p', { text: 'Raising the bay…' }));
  root.append(loading);
  await frame();
  await frame();

  // --- Content and saved plan -------------------------------------------------
  const places = resolvePlaces();
  const byId = new Map(places.map((p) => [p.id, p]));
  const validIds = new Set(byId.keys());
  const majorIds = places.filter((p) => p.major).map((p) => p.id);
  const nameOf = (id: string) => byId.get(id)?.name ?? id;

  let storageOk = true;
  let plan: Plan = emptyPlan();
  // A plan opened from a share link is not saved over your own until you edit it.
  const shared = decodePlan(location.hash, validIds);
  let viewingShared = shared !== null;
  if (shared) plan = shared;
  else {
    try {
      plan = parseStoredPlan(localStorage.getItem(STORAGE_KEY), validIds);
    } catch {
      storageOk = false;
    }
  }
  const save = () => {
    if (viewingShared) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
    } catch {
      storageOk = false;
    }
  };

  let activeDay = 0;
  let focusId: string | null = null;
  let filter: PlaceKind | 'all' = 'all';
  let touring = 0;
  let filmPlaying = false;
  let confirmClear = false;
  // Someone opening a share link came to see the plan.
  let view: 'places' | 'plan' | 'map' = shared ? 'plan' : 'places';
  const narrow = matchMedia('(max-width: 860px)');
  let shareLink: string | null = null;
  const thumbs = new Map<string, string>();

  // --- Skeleton: feed on the left, the 3D bay on the right ---------------------
  const stageEl = h('div', { class: 'pl-stage', id: 'stage' });
  const markerLayer = h('div', { class: 'pl-markers' });
  const ticker = h('div', { class: 'ticker' });
  const todBar = h('div', { class: 'pl-tod', attrs: { role: 'group', 'aria-label': 'Time of day' } });
  const spot = h('section', { class: 'pl-spot', attrs: { 'aria-label': 'Selected place' } });
  const mapwrap = h('aside', { class: 'mapwrap', attrs: { 'aria-label': 'Map of the bay' } }, stageEl, markerLayer, ticker, todBar, spot);

  const cobbaBubble = h('p', { class: 'cobba-says', attrs: { 'aria-hidden': 'true' } });
  const cobba = h('div', { class: 'cobba' }, cobbaBubble, drawCobba());
  const heroActions = h('div', { class: 'hero-actions' });
  const shareBox = h('div', { class: 'pl-share' });
  const tabs = h('nav', { class: 'tabs', attrs: { 'aria-label': 'Planner sections' } });
  const hero = h(
    'header',
    { class: 'hero' },
    h('div', { class: 'stripe', attrs: { 'aria-hidden': 'true' } }),
    h('div', { class: 'hero-row' }, h('h1', { text: 'Donostia Planner' }), h('a', { class: 'hero-game', text: 'The game', attrs: { href: `${import.meta.env.BASE_URL}play/` } })),
    tabs,
  );

  const dayPick = h('div', { class: 'pl-daypick', attrs: { role: 'group', 'aria-label': 'Day to add places to' } });
  const filterBar = h('div', { class: 'pl-filters', attrs: { role: 'group', 'aria-label': 'Filter places' } });
  const rackItems = h('ul', { class: 'rack-items' });
  const rack = h(
    'section',
    { class: 'rack view-places', attrs: { 'aria-labelledby': 'rack-title' } },
    h('h2', { id: 'rack-title', text: 'Places' }),
    h('p', { class: 'rack-help', text: 'Press + to add a place to your plan. Press a picture to see it on the map.' }),
    dayPick,
    filterBar,
    rackItems,
  );

  const planHead = h('div', { class: 'pl-plan-head' });
  const dayList = h('ol', { class: 'days' });
  const tools = h('div', { class: 'pl-tools' }, heroActions, shareBox);
  const fineprint = h('p', { class: 'outro-small' });
  const planSection = h(
    'section',
    { class: 'pl-plan view-plan', attrs: { 'aria-labelledby': 'plan-title' } },
    planHead,
    dayList,
    tools,
    h('div', { class: 'hero-beach' }, cobba),
    h('p', { class: 'outro-small', text: 'Your plan is saved in this browser. Copy the share link before switching devices.' }),
    fineprint,
  );
  const feed = h('main', { class: 'feed' }, hero, rack, planSection);

  const live = h('div', { class: 'pl-sr', attrs: { 'aria-live': 'polite' } });
  const printArea = h('section', { class: 'pl-print' });
  const layout = h('div', { class: 'layout' }, feed, mapwrap);
  root.append(layout, printArea, live);

  const announce = (text: string) => {
    live.textContent = '';
    window.setTimeout(() => (live.textContent = text), 30);
  };
  let bubbleTimer = 0;
  const cobbaSay = (event: CobbaEvent) => {
    const line = cobbaSays(event, plan, majorIds);
    cobbaBubble.textContent = line;
    cobba.classList.add('is-talking');
    window.clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(() => cobba.classList.remove('is-talking'), 1400);
    if (event.kind !== 'hello') announce(line);
  };

  // --- 3D world -----------------------------------------------------------------
  /** The planning view: the whole bay from out at sea. Narrow panes stand further back. */
  function homeView(): View {
    const aspect = stageEl.clientWidth / Math.max(1, stageEl.clientHeight);
    const k = THREE.MathUtils.clamp(2.2 / aspect, 1, 1.9);
    return { position: { x: 10, y: 104 * k, z: 5 - 250 * k }, target: { x: 10, y: 0, z: 5 }, fov: aspect < 1 ? 44 : 34 };
  }

  const stage = new Stage(stageEl, pickQuality(), GOLDEN_HOUR);
  const director = new Director(stage.camera, homeView());
  director.reducedMotion = reducedMotion;
  const beacons = new Beacons(places);
  stage.overlay.add(beacons.group);

  const markers = new Map<string, { el: HTMLButtonElement; dot: HTMLElement }>();
  for (const p of places) {
    const dot = h('span', { class: 'pl-marker-dot' });
    const el = h(
      'button',
      { class: `pl-marker${p.major ? ' is-major' : ''}`, attrs: { type: 'button', 'data-id': p.id }, on: { click: () => void focusPlace(p.id) } },
      dot,
      h('span', { class: 'pl-marker-name', text: p.name }),
    );
    markers.set(p.id, { el, dot });
    markerLayer.append(el);
  }

  let todId = 'golden';
  for (const t of TIMES) {
    todBar.append(button(t.label, () => setTimeOfDay(t.id), 'pl-chip', { 'data-tod': t.id, 'aria-pressed': String(t.id === todId) }));
  }

  /** Re-render a region without losing the keyboard focus inside it. */
  function keepFocus(region: HTMLElement, render: () => void): void {
    const active = document.activeElement as HTMLElement | null;
    const key = active && region.contains(active) ? active.dataset.fk : undefined;
    render();
    if (key) region.querySelector<HTMLElement>(`[data-fk="${CSS.escape(key)}"]`)?.focus();
  }

  // --- Actions ----------------------------------------------------------------------
  /** One thing on screen at a time: places, the plan, or (on small screens) the map. */
  function setView(next: 'places' | 'plan' | 'map'): void {
    view = next;
    document.body.dataset.view = next;
    window.scrollTo(0, 0);
    renderAll();
    if (next === 'map') {
      stage.renderer.resize();
      if (!focusId) director.jump(homeView());
    }
  }

  function commit(next: Plan, event?: CobbaEvent): void {
    plan = next;
    viewingShared = false;
    shareLink = null;
    if (activeDay >= plan.days.length) activeDay = plan.days.length - 1;
    save();
    renderAll();
    if (event) cobbaSay(event);
  }

  /** Put a place on a day (moving it if it is already planned). */
  function planOn(id: string, day: number): void {
    const was = dayOf(plan, id);
    if (was === day) return;
    activeDay = day;
    commit(addStop(plan, day, id), was >= 0 ? { kind: 'moved', name: nameOf(id), day } : { kind: 'added', name: nameOf(id), day });
    revealRoute();
  }

  function toggleStop(id: string): void {
    if (dayOf(plan, id) >= 0) {
      commit(removeStop(plan, id), { kind: 'removed', name: nameOf(id) });
      revealRoute();
    } else planOn(id, activeDay);
  }

  function revealRoute(): void {
    const handle = beacons.setRoute(plan.days[activeDay].stops);
    gsap.killTweensOf(handle);
    if (reducedMotion) {
      handle.value = 1;
      return;
    }
    handle.value = 0;
    gsap.to(handle, { value: 1, duration: 1.4, ease: 'power2.inOut' });
  }

  function focusPlace(id: string | null, fromTour = false): Promise<void> {
    if (!fromTour) touring++;
    focusId = id;
    if (id && narrow.matches && view !== 'map') setView('map');
    else renderAll();
    const place = id ? byId.get(id) : undefined;
    return director.flyTo(place ? place.shot : homeView());
  }

  function setActiveDay(day: number): void {
    if (day === activeDay) return;
    activeDay = day;
    renderAll();
    revealRoute();
  }

  const clock = { h: GOLDEN_HOUR };
  function setTimeOfDay(id: string): void {
    const t = TIMES.find((x) => x.id === id);
    if (!t) return;
    todId = id;
    for (const b of todBar.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.tod === id));
    const dn = stage.dayNight;
    gsap.killTweensOf(clock);
    if (reducedMotion) {
      dn.setTime(t.hour);
      return;
    }
    // Always run the clock forwards, so changing the time is a little time-lapse.
    clock.h = dn.hour;
    gsap.to(clock, { h: t.hour > dn.hour ? t.hour : t.hour + 24, duration: 2.6, ease: 'power2.inOut', onUpdate: () => dn.setTime(clock.h) });
    announce(`${t.label}.`);
  }

  /** Fly a day's stops in order, pausing at each. */
  async function playDay(day: number): Promise<void> {
    const stops = [...plan.days[day].stops];
    if (stops.length === 0) return;
    activeDay = day;
    revealRoute();
    const run = ++touring;
    for (const id of stops) {
      if (run !== touring) break;
      await focusPlace(id, true);
      if (run !== touring) break;
      await new Promise((r) => window.setTimeout(r, reducedMotion ? 2200 : 3200));
    }
    if (run === touring) void focusPlace(null, true);
  }

  function startFilm(): void {
    if (filmPlaying) return;
    filmPlaying = true;
    touring++;
    focusId = null;
    renderAll();
    // The film takes the whole window; the map pane goes back to its place afterwards.
    document.body.classList.add('is-film');
    feed.inert = true;
    window.scrollTo(0, 0);
    stage.renderer.resize();
    playFilm({
      root,
      stage,
      director,
      beacons,
      places,
      home: homeView(),
      reducedMotion,
      onDone: () => {
        filmPlaying = false;
        document.body.classList.remove('is-film');
        feed.inert = false;
        stage.renderer.resize();
        director.jump(homeView());
        todId = 'golden';
        for (const b of todBar.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.tod === todId));
        cobbaSay({ kind: 'hello' });
        if (view === 'map') setView('places');
      },
    });
  }

  async function copyShareLink(): Promise<void> {
    const url = new URL(location.href);
    url.hash = `plan=${encodePlan(plan)}`;
    shareLink = url.toString();
    let ok = true;
    try {
      await navigator.clipboard.writeText(shareLink);
    } catch {
      ok = false;
    }
    renderAll();
    cobbaSay({ kind: 'shared', ok });
  }

  // --- Rendering ------------------------------------------------------------------------
  function toggleLabel(id: string): string {
    const d = dayOf(plan, id);
    return d >= 0 ? `Remove from Day ${d + 1}` : `Add to Day ${activeDay + 1}`;
  }

  function renderTabs(): void {
    const total = stopCount(plan);
    const tab = (id: 'places' | 'plan' | 'map', label: string) =>
      button(label, () => setView(id), `tab tab-${id}`, { 'data-fk': `tab:${id}`, 'aria-pressed': String(view === id) });
    tabs.replaceChildren(tab('places', 'Places'), tab('plan', total ? `My plan · ${total}` : 'My plan'), tab('map', 'Map'));
  }

  function renderHero(): void {
    heroActions.replaceChildren(
      button('Replay film', () => startFilm(), 'summary-open', { 'data-fk': 'film' }),
      button('Copy share link', () => void copyShareLink(), 'summary-open alt-olive', { 'data-fk': 'share' }),
      button('Print', () => window.print(), 'summary-open alt-sand', { 'data-fk': 'print' }),
      ...(confirmClear
        ? [
            button(
              'Yes, clear it',
              () => {
                confirmClear = false;
                commit(emptyPlan(plan.days.length), { kind: 'cleared' });
                revealRoute();
              },
              'summary-open alt-ink',
              { 'data-fk': 'clear-yes' },
            ),
            button(
              'Keep it',
              () => {
                confirmClear = false;
                renderAll();
              },
              'summary-open alt-sand',
              { 'data-fk': 'clear' },
            ),
          ]
        : [
            button(
              'Clear plan',
              () => {
                confirmClear = true;
                renderAll();
              },
              'summary-open alt-ink',
              { 'data-fk': 'clear', ...(stopCount(plan) === 0 ? { disabled: '' } : {}) },
            ),
          ]),
    );
    if (shareLink) {
      const box = h('input', { class: 'pl-share-link', attrs: { type: 'text', readonly: '', 'aria-label': 'Share link', 'data-fk': 'share-link' } });
      box.value = shareLink;
      box.addEventListener('focus', () => box.select());
      shareBox.replaceChildren(box);
    } else if (viewingShared) {
      shareBox.replaceChildren(h('p', { class: 'pl-shared-note', text: 'You are looking at a shared plan. It becomes yours, and is saved here, as soon as you change it.' }));
    } else shareBox.replaceChildren();
  }

  function renderRack(): void {
    filterBar.replaceChildren(
      ...[{ id: 'all' as const, label: 'All' }, ...placeKinds].map((k) =>
        button(
          k.label,
          () => {
            filter = k.id;
            renderAll();
          },
          'pl-chip',
          { 'aria-pressed': String(filter === k.id), 'data-fk': `filter:${k.id}` },
        ),
      ),
    );
    dayPick.replaceChildren(
      h('span', { class: 'pl-daypick-label', text: 'Adding to' }),
      ...plan.days.map((_, i) => button(`Day ${i + 1}`, () => setActiveDay(i), 'pl-chip', { 'aria-pressed': String(i === activeDay), 'data-fk': `pick:${i}` })),
    );
    const shown = places.filter((p) => filter === 'all' || p.kinds.includes(filter));
    rackItems.replaceChildren(
      ...shown.map((p) => {
        const d = dayOf(plan, p.id);
        const cls = ['item', p.major ? 'is-major' : '', focusId === p.id ? 'is-focus' : '', d >= 0 ? 'worn' : ''].filter(Boolean).join(' ');
        const thumb = thumbs.get(p.id);
        const main = h(
          'button',
          {
            class: 'item-main',
            attrs: { type: 'button', 'data-fk': `card:${p.id}`, 'aria-pressed': String(focusId === p.id), 'aria-label': `Show ${p.name} on the map` },
            on: { click: () => void focusPlace(focusId === p.id ? null : p.id) },
          },
          thumb ? h('img', { class: 'item-photo', attrs: { src: thumb, alt: '', draggable: 'false' } }) : h('span', { class: 'item-photo' }),
          p.major ? h('span', { class: 'item-star', text: '★ Must-see' }) : null,
          h('span', { class: 'item-name', text: p.name }),
        );
        return h(
          'li',
          { class: cls, attrs: { 'data-id': p.id } },
          main,
          button(d >= 0 ? `Day ${d + 1} ✓` : '+ Add', () => toggleStop(p.id), 'item-add', {
            'data-fk': `add:${p.id}`,
            'aria-label': `${toggleLabel(p.id)}: ${p.name}`,
            'aria-pressed': String(d >= 0),
          }),
        );
      }),
    );
  }

  function renderPlan(): void {
    const n = plan.days.length;
    const total = stopCount(plan);
    planHead.replaceChildren(
      h('h2', { id: 'plan-title' }, 'The plan ', h('span', { class: 'pl-count', text: total ? `· ${total} ${total === 1 ? 'stop' : 'stops'}` : '' })),
      h(
        'div',
        { class: 'pl-stepper' },
        button('−', () => commit(setDayCount(plan, n - 1), { kind: 'days', count: n - 1 }), 'pl-round', { 'aria-label': 'One day fewer', 'data-fk': 'days-less', ...(n <= MIN_DAYS ? { disabled: '' } : {}) }),
        h('strong', { text: `${n} ${n === 1 ? 'day' : 'days'}` }),
        button('+', () => commit(setDayCount(plan, n + 1), { kind: 'days', count: n + 1 }), 'pl-round', { 'aria-label': 'One day more', 'data-fk': 'days-more', ...(n >= MAX_DAYS ? { disabled: '' } : {}) }),
      ),
    );

    dayList.replaceChildren(
      ...plan.days.map((day, di) => {
        const stops =
          day.stops.length === 0
            ? h('p', { class: 'pl-empty', text: 'Nothing yet. Add places from the Places tab.' })
            : h(
                'ol',
                { class: 'pl-list' },
                ...day.stops.map((id, i) => {
                  const place = byId.get(id);
                  const body = h(
                    'button',
                    { class: 'pl-body', attrs: { type: 'button', 'data-fk': `stop:${id}`, 'aria-label': `Show ${nameOf(id)} on the map` }, on: { click: () => void focusPlace(id) } },
                    h('b', { text: nameOf(id) }),
                    h('small', { text: place?.areaName ?? '' }),
                  );
                  const move =
                    n > 1
                      ? h(
                          'select',
                          {
                            class: 'pl-move',
                            attrs: { 'aria-label': `Move ${nameOf(id)} to another day`, 'data-fk': `move:${id}` },
                            on: {
                              change: (e) => {
                                const v = (e.target as HTMLSelectElement).value;
                                if (v !== '') planOn(id, Number(v));
                              },
                            },
                          },
                          h('option', { text: 'Move…', attrs: { value: '' } }),
                          ...plan.days.map((_, to) => (to === di ? null : h('option', { text: `Day ${to + 1}`, attrs: { value: String(to) } }))),
                        )
                      : null;
                  return h(
                    'li',
                    { class: `pl-item${focusId === id ? ' is-focus' : ''}`, attrs: { 'data-id': id } },
                    h('span', { class: 'pl-no', text: String(i + 1) }),
                    body,
                    h(
                      'span',
                      { class: 'pl-btns' },
                      button('↑', () => commit(moveStop(plan, id, -1)), '', { 'aria-label': `Move ${nameOf(id)} earlier`, 'data-fk': `up:${id}`, ...(i === 0 ? { disabled: '' } : {}) }),
                      button('↓', () => commit(moveStop(plan, id, 1)), '', { 'aria-label': `Move ${nameOf(id)} later`, 'data-fk': `down:${id}`, ...(i === day.stops.length - 1 ? { disabled: '' } : {}) }),
                      move,
                      button(
                        '✕',
                        () => {
                          commit(removeStop(plan, id), { kind: 'removed', name: nameOf(id) });
                          revealRoute();
                        },
                        '',
                        { 'aria-label': `Remove ${nameOf(id)}`, 'data-fk': `del:${id}` },
                      ),
                    ),
                  );
                }),
              );

        const noteId = `pl-note-${di}`;
        const note = h('textarea', {
          class: 'pl-note',
          id: noteId,
          attrs: { rows: '2', maxlength: String(NOTE_MAX), placeholder: 'Bookings, timings, who wants what…', 'data-fk': `note:${di}` },
          on: {
            input: (e) => {
              plan = setNote(plan, di, (e.target as HTMLTextAreaElement).value);
              viewingShared = false;
              shareLink = null;
              save();
              renderPrint();
            },
          },
        });
        note.value = day.note;

        return h(
          'li',
          { class: `day${di === activeDay ? ' is-active' : ''}`, attrs: { 'data-day': String(di) } },
          h(
            'div',
            { class: 'day-head' },
            button(`Day ${di + 1}`, () => setActiveDay(di), 'day-title', { 'data-fk': `day:${di}`, 'aria-pressed': String(di === activeDay), 'aria-label': `Day ${di + 1}, ${day.stops.length} ${day.stops.length === 1 ? 'stop' : 'stops'}. Show its route.` }),
            h('span', { class: 'day-count', text: di === activeDay ? 'on the map' : '' }),
            button('▶ Play', () => void playDay(di), 'day-play', { 'data-fk': `play:${di}`, 'aria-label': `Play Day ${di + 1} on the map`, ...(day.stops.length === 0 ? { disabled: '' } : {}) }),
          ),
          stops,
          h('label', { class: 'pl-label', text: `Notes for Day ${di + 1}`, attrs: { for: noteId } }),
          note,
        );
      }),
    );

    fineprint.textContent = storageOk
      ? 'Place notes come from the game’s content tables and are still being checked against sources: confirm opening times, boats and the funicular locally. Bars are made up, and say which real places inspired them.'
      : 'This browser is blocking storage, so the plan will not be kept after you close the page. Place notes are still being checked against sources.';
  }

  function renderSpot(): void {
    const place = focusId ? byId.get(focusId) : undefined;
    spot.classList.toggle('is-open', Boolean(place));
    if (!place) {
      spot.replaceChildren();
      return;
    }
    const planned = dayOf(plan, place.id);
    spot.replaceChildren(
      ...nodes(
        h('p', { class: 'pl-spot-kicker', text: place.tagline ? `${place.areaName} · ${place.tagline}` : place.areaName }),
        h('h2', { text: place.name }),
        h('p', { class: 'pl-spot-text', text: place.text }),
        place.inspiredBy ? h('p', { class: 'pl-spot-note', text: `A made-up bar for this planner, inspired by ${place.inspiredBy}.` }) : null,
        place.menu.length > 0 ? h('p', { class: 'pl-spot-note', text: `Look for: ${place.menu.join(', ')}.` }) : null,
        h('p', { class: 'pl-spot-idea' }, h('span', { text: 'Idea' }), place.idea),
        h(
          'div',
          { class: 'pl-spot-actions' },
          button(toggleLabel(place.id), () => toggleStop(place.id), `summary-open${planned >= 0 ? ' alt-ink' : ''}`, { 'data-fk': 'spot-toggle', 'aria-pressed': String(planned >= 0) }),
          button('Back to the bay', () => void focusPlace(null), 'summary-open alt-sand', { 'data-fk': 'spot-back' }),
        ),
      ),
    );
  }

  function renderPrint(): void {
    printArea.replaceChildren(
      h('h1', { text: 'Donostia / San Sebastián trip plan' }),
      ...plan.days.map((d, i) =>
        h(
          'section',
          {},
          h('h2', { text: `Day ${i + 1}` }),
          d.stops.length === 0 ? h('p', { text: 'Nothing planned yet.' }) : h('ol', {}, ...d.stops.map((id) => h('li', {}, h('strong', { text: nameOf(id) }), ` (${byId.get(id)?.areaName ?? ''})`))),
          d.note.trim() ? h('p', { text: `Notes: ${d.note.trim()}` }) : null,
        ),
      ),
    );
  }

  function renderWorld(): void {
    const modes = new Map<string, BeaconMode>();
    plan.days.forEach((d, i) => d.stops.forEach((id) => modes.set(id, i === activeDay ? 'today' : 'other')));
    beacons.setState(modes, focusId);
    const today = plan.days[activeDay].stops;
    for (const p of places) {
      const m = markers.get(p.id)!;
      const n = today.indexOf(p.id);
      const mode = modes.get(p.id);
      m.el.classList.toggle('is-today', mode === 'today');
      m.el.classList.toggle('is-other', mode === 'other');
      m.el.classList.toggle('is-focus', focusId === p.id);
      m.el.classList.toggle('is-dim', filter !== 'all' && !p.kinds.includes(filter) && focusId !== p.id);
      m.dot.textContent = n >= 0 ? String(n + 1) : mode === 'other' ? '✓' : '';
      m.el.setAttribute('aria-label', `${p.name}${n >= 0 ? `, stop ${n + 1} on Day ${activeDay + 1}` : mode === 'other' ? ', planned on another day' : ''}`);
      m.el.setAttribute('aria-pressed', String(focusId === p.id));
    }
    ticker.replaceChildren(h('span', { class: 'ticker-stop', text: `Day ${activeDay + 1}` }), h('span', { class: 'ticker-km', text: `${today.length} ${today.length === 1 ? 'stop' : 'stops'}` }));
  }

  function renderAll(): void {
    keepFocus(hero, renderTabs);
    keepFocus(tools, renderHero);
    keepFocus(rack, renderRack);
    keepFocus(planSection, renderPlan);
    keepFocus(spot, renderSpot);
    renderPrint();
    renderWorld();
  }

  // --- Frame loop -----------------------------------------------------------------------------
  const anchor = new THREE.Vector3();
  function placeMarkers(): void {
    const w = stageEl.clientWidth;
    const hgt = stageEl.clientHeight;
    for (const [id, m] of markers) {
      beacons.anchor(id, anchor).project(stage.camera);
      const on = anchor.z > -1 && anchor.z < 1 && Math.abs(anchor.x) < 1.05 && Math.abs(anchor.y) < 1.05;
      m.el.classList.toggle('is-off', !on);
      if (!on) continue;
      m.el.style.transform = `translate3d(${((anchor.x * 0.5 + 0.5) * w).toFixed(1)}px, ${((-anchor.y * 0.5 + 0.5) * hgt).toFixed(1)}px, 0)`;
      m.el.style.zIndex = String(Math.round((1 - anchor.z) * 100000));
    }
  }

  let last = performance.now();
  let time = 0;
  let skipped = false;
  function tick(now: number): void {
    requestAnimationFrame(tick);
    // When nothing is flying the bay only drifts gently: half the frame rate is plenty, and kinder to batteries.
    const busy = filmPlaying || director.flying || gsap.isTweening(clock);
    skipped = !busy && !skipped;
    if (skipped) return;
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    time += dt;
    director.update(time);
    stage.lightFocus.copy(director.target);
    stage.update(dt, reducedMotion);
    beacons.update(dt, time, stage.camera.position);
    // On a small screen the map is its own tab: nothing to draw while it is hidden.
    if (!narrow.matches || view === 'map' || filmPlaying) {
      placeMarkers();
      stage.render();
    }
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !filmPlaying && focusId) void focusPlace(null);
  });
  let resizeTimer = 0;
  new ResizeObserver(() => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (!focusId && !filmPlaying) director.jump(homeView());
    }, 150);
  }).observe(stageEl);

  // --- Start: photograph every place for the rack, then roll the film ------------------------------
  document.body.dataset.view = view;
  renderAll();
  await stage.warmUp();
  beacons.group.visible = false;
  director.drift = 0;
  // The pictures never change between visits, so they are kept from last time. Bump the key when the town's look changes.
  const THUMBS_KEY = 'cobs-planner-thumbs-v1';
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(THUMBS_KEY) ?? 'null');
    if (kept && typeof kept === 'object') {
      for (const p of places) {
        const v = (kept as Record<string, unknown>)[p.id];
        if (typeof v === 'string' && v.startsWith('data:image/jpeg;base64,')) thumbs.set(p.id, v);
      }
    }
  } catch {
    // No storage, or an unreadable cache: just take the pictures again.
  }
  if (thumbs.size < places.length) {
    // The pictures are tiny, so draw them on a tiny canvas instead of the full-size one.
    const fullSize = stage.renderer.viewport;
    stage.renderer.viewport = () => ({ w: 288, h: 180 });
    stage.renderer.resize();
    for (const p of places) {
      director.jump(p.shot);
      director.update(0);
      stage.lightFocus.copy(director.target);
      stage.update(0, true);
      const still = stage.still(288, 180);
      if (still) thumbs.set(p.id, still);
    }
    stage.renderer.viewport = fullSize;
    stage.renderer.resize();
    try {
      if (thumbs.size === places.length) localStorage.setItem(THUMBS_KEY, JSON.stringify(Object.fromEntries(thumbs)));
    } catch {
      // Storage full or blocked: the pictures are simply retaken next visit.
    }
  }
  beacons.group.visible = true;
  director.drift = 1;
  director.jump(homeView());
  // Draw one frame behind the loading card, so the film's first frame is not the one that uploads the town.
  director.update(0);
  stage.update(0, true);
  stage.render();
  renderAll();
  beacons.setRoute(plan.days[activeDay].stops);
  requestAnimationFrame(tick);
  loading.classList.add('is-done');
  window.setTimeout(() => loading.remove(), 900);
  document.body.dataset.ready = 'true';
  startFilm();
}

boot().catch((err: unknown) => {
  console.error(err);
  const root = document.getElementById('planner');
  root?.replaceChildren(h('div', { class: 'pl-fatal' }, h('h1', { text: 'Something went wrong' }), h('p', { text: 'The planner could not start. Reloading usually fixes it.' })));
});
