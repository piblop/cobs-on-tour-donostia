/**
 * Donostia / San Sebastián trip planner.
 * A second page of the site: the game's 3D bay as a living map, an opening
 * film, and a day-by-day plan saved in this browser.
 */
import '../styles/planner.css';
import * as THREE from 'three';
import gsap from 'gsap';
import { placeKinds, type PlaceKind } from '../data/planner.ts';
import type { QualityPreset } from '../engine/renderer.ts';
import { Beacons, type BeaconMode } from './beacons.ts';
import { Director, type View } from './director.ts';
import { button, h } from './dom.ts';
import { GOLDEN_HOUR, playFilm } from './film.ts';
import { resolvePlaces } from './places.ts';
import {
  MAX_DAYS,
  MIN_DAYS,
  NOTE_MAX,
  STORAGE_KEY,
  addStop,
  dayOf,
  emptyPlan,
  moveStop,
  parseStoredPlan,
  planToText,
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
  { id: 'golden', label: 'Golden hour', hour: GOLDEN_HOUR },
  { id: 'night', label: 'Night', hour: 22.6 },
];

/** The planning view: the whole bay from out at sea. Narrow screens stand further back. */
function homeView(): View {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const k = THREE.MathUtils.clamp(2.2 / aspect, 1, 1.9);
  return { position: { x: 10, y: 104 * k, z: 5 - 250 * k }, target: { x: 10, y: 0, z: 5 }, fov: aspect < 1 ? 44 : 34 };
}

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

async function boot(): Promise<void> {
  const root = document.getElementById('planner')!;
  const stageEl = document.getElementById('stage')!;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!webglAvailable()) {
    root.append(
      h(
        'div',
        { class: 'pl-fatal' },
        h('h1', { text: 'Donostia / San Sebastián trip planner' }),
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
  const nameOf = (id: string) => byId.get(id)?.name ?? id;

  let storageOk = true;
  let plan: Plan = emptyPlan();
  try {
    plan = parseStoredPlan(localStorage.getItem(STORAGE_KEY), validIds);
  } catch {
    storageOk = false;
  }
  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
    } catch {
      storageOk = false;
    }
  };

  let activeDay = 0;
  let focusId: string | null = null;
  let filter: PlaceKind | 'all' = 'all';
  let planOpen = false;
  let touring = 0;
  let filmPlaying = false;

  // --- 3D world -----------------------------------------------------------------
  const stage = new Stage(stageEl, pickQuality(), GOLDEN_HOUR);
  const director = new Director(stage.camera, homeView());
  director.reducedMotion = reducedMotion;
  const beacons = new Beacons(places);
  stage.overlay.add(beacons.group);

  // --- Interface skeleton ---------------------------------------------------------
  const live = h('div', { class: 'pl-sr', attrs: { 'aria-live': 'polite' } });
  const announce = (text: string) => {
    live.textContent = '';
    window.setTimeout(() => (live.textContent = text), 30);
  };

  const markerLayer = h('div', { class: 'pl-markers' });
  const markers = new Map<string, { el: HTMLButtonElement; dot: HTMLElement }>();
  for (const p of places) {
    const dot = h('span', { class: 'pl-marker-dot' });
    const el = h(
      'button',
      { class: `pl-marker${p.major ? ' is-major' : ''}`, attrs: { type: 'button', 'data-id': p.id }, on: { click: () => focusPlace(p.id) } },
      dot,
      h('span', { class: 'pl-marker-name', text: p.name }),
    );
    markers.set(p.id, { el, dot });
    markerLayer.append(el);
  }

  const todBar = h('div', { class: 'pl-tod', attrs: { role: 'group', 'aria-label': 'Time of day' } });
  let todId = 'golden';
  for (const t of TIMES) {
    todBar.append(button(t.label, () => setTimeOfDay(t.id), 'pl-chip', { 'data-tod': t.id, 'aria-pressed': String(t.id === todId) }));
  }

  const planToggle = button('Your plan', () => setPlanOpen(!planOpen), 'pl-btn primary pl-plan-toggle');
  const replayBtn = button('Replay film', () => startFilm(), 'pl-btn ghost');
  const top = h(
    'header',
    { class: 'pl-top' },
    h('div', { class: 'pl-brand' }, h('h1', { text: 'Donostia' }), h('p', { text: 'San Sebastián trip planner' })),
    todBar,
    h('div', { class: 'pl-top-actions' }, replayBtn, planToggle),
  );

  const spot = h('section', { class: 'pl-spot', attrs: { 'aria-label': 'Selected place' } });
  const filterBar = h('div', { class: 'pl-filters', attrs: { role: 'group', 'aria-label': 'Filter places' } });
  const strip = h('ul', { class: 'pl-strip' });
  const dock = h('nav', { class: 'pl-dock', attrs: { 'aria-label': 'Places' } }, filterBar, strip);
  const planPanel = h('aside', { class: 'pl-plan', attrs: { 'aria-label': 'Your plan' } });
  const printArea = h('section', { class: 'pl-print' });
  const app = h('div', { class: 'pl-app' }, top, markerLayer, spot, dock, planPanel);
  root.append(app, printArea, live);

  /** Re-render a region without losing the keyboard focus inside it. */
  function keepFocus(region: HTMLElement, render: () => void): void {
    const active = document.activeElement as HTMLElement | null;
    const key = active && region.contains(active) ? active.dataset.fk : undefined;
    render();
    if (key) region.querySelector<HTMLElement>(`[data-fk="${CSS.escape(key)}"]`)?.focus();
  }

  // --- Actions ----------------------------------------------------------------------
  function commit(next: Plan, message?: string): void {
    plan = next;
    if (activeDay >= plan.days.length) activeDay = plan.days.length - 1;
    save();
    renderAll();
    if (message) announce(message);
  }

  function toggleStop(id: string): void {
    const d = dayOf(plan, id);
    if (d >= 0) commit(removeStop(plan, id), `Removed ${nameOf(id)} from Day ${d + 1}.`);
    else {
      // The first stop opens the plan on roomy screens, so it is obvious where it went.
      if (stopCount(plan) === 0 && window.innerWidth >= 1100) planOpen = true;
      commit(addStop(plan, activeDay, id), `Added ${nameOf(id)} to Day ${activeDay + 1}.`);
      revealRoute();
    }
  }

  function revealRoute(): void {
    const handle = beacons.setRoute(plan.days[activeDay].stops);
    if (reducedMotion) {
      handle.value = 1;
      return;
    }
    gsap.killTweensOf(handle);
    handle.value = 0;
    gsap.to(handle, { value: 1, duration: 1.4, ease: 'power2.inOut' });
  }

  function focusPlace(id: string | null, fromTour = false): Promise<void> {
    if (!fromTour) touring++;
    focusId = id;
    renderAll();
    const place = id ? byId.get(id) : undefined;
    if (place && !fromTour) {
      strip.querySelector<HTMLElement>(`[data-id="${CSS.escape(place.id)}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reducedMotion ? 'auto' : 'smooth' });
    }
    return director.flyTo(place ? place.shot : homeView());
  }

  function setActiveDay(day: number): void {
    activeDay = day;
    renderAll();
    revealRoute();
  }

  function setPlanOpen(open: boolean): void {
    planOpen = open;
    renderAll();
  }

  function setTimeOfDay(id: string): void {
    const t = TIMES.find((x) => x.id === id);
    if (!t) return;
    todId = id;
    for (const b of todBar.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.tod === id));
    const dn = stage.dayNight;
    gsap.killTweensOf(dn);
    if (reducedMotion) {
      dn.setTime(t.hour);
      return;
    }
    // Always run the clock forwards, so changing the time is a little time-lapse.
    const clock = { h: dn.hour };
    const end = t.hour > dn.hour ? t.hour : t.hour + 24;
    gsap.to(clock, { h: end, duration: 2.6, ease: 'power2.inOut', onUpdate: () => dn.setTime(clock.h) });
    announce(`${t.label}.`);
  }

  /** Fly the day's stops in order, pausing at each. */
  async function playDay(): Promise<void> {
    const stops = [...plan.days[activeDay].stops];
    if (stops.length === 0) return;
    const run = ++touring;
    if (window.innerWidth < 1100) planOpen = false;
    app.classList.add('is-touring');
    for (const id of stops) {
      if (run !== touring) break;
      await focusPlace(id, true);
      if (run !== touring) break;
      await new Promise((r) => window.setTimeout(r, reducedMotion ? 2200 : 3200));
    }
    app.classList.remove('is-touring');
    if (run === touring) void focusPlace(null, true);
    renderAll();
  }

  function startFilm(): void {
    if (filmPlaying) return;
    filmPlaying = true;
    touring++;
    focusId = null;
    renderAll();
    app.classList.add('is-film');
    app.inert = true;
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
        app.classList.remove('is-film');
        app.inert = false;
        todId = 'golden';
        for (const b of todBar.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.tod === todId));
        (strip.querySelector('button') as HTMLElement | null)?.focus();
      },
    });
  }

  // --- Rendering ------------------------------------------------------------------------
  function toggleLabel(id: string): string {
    const d = dayOf(plan, id);
    return d >= 0 ? `Remove from Day ${d + 1}` : `Add to Day ${activeDay + 1}`;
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
        button(toggleLabel(place.id), () => toggleStop(place.id), `pl-btn ${planned >= 0 ? '' : 'primary'}`, { 'data-fk': 'spot-toggle', 'aria-pressed': String(planned >= 0) }),
        button('Back to the bay', () => void focusPlace(null), 'pl-btn ghost', { 'data-fk': 'spot-back' }),
      ),
      ),
    );
  }

  function renderDock(): void {
    filterBar.replaceChildren(
      ...[{ id: 'all' as const, label: 'All places' }, ...placeKinds].map((k) =>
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
    const shown = places.filter((p) => filter === 'all' || p.kinds.includes(filter));
    strip.replaceChildren(
      ...shown.map((p) => {
        const d = dayOf(plan, p.id);
        const cls = ['pl-card', p.major ? 'is-major' : '', focusId === p.id ? 'is-focus' : '', d >= 0 ? 'is-planned' : ''].filter(Boolean).join(' ');
        return h(
          'li',
          { class: cls, attrs: { 'data-id': p.id } },
          h(
            'button',
            { class: 'pl-card-main', attrs: { type: 'button', 'data-fk': `card:${p.id}`, 'aria-pressed': String(focusId === p.id) }, on: { click: () => void focusPlace(p.id) } },
            p.major ? h('span', { class: 'pl-card-star', text: 'Must-see' }) : null,
            h('span', { class: 'pl-card-name', text: p.name }),
            h('span', { class: 'pl-card-area', text: p.tagline }),
          ),
          button(d >= 0 ? `Day ${d + 1} ✓` : `+ Day ${activeDay + 1}`, () => toggleStop(p.id), 'pl-card-add', {
            'data-fk': `add:${p.id}`,
            'aria-label': `${toggleLabel(p.id)}: ${p.name}`,
            'aria-pressed': String(d >= 0),
          }),
        );
      }),
    );
  }

  let confirmClear = false;
  let shareText: string | null = null;
  let shareStatus = '';

  function renderPlan(): void {
    planPanel.classList.toggle('is-open', planOpen);
    planToggle.textContent = `Your plan · ${stopCount(plan)}`;
    planToggle.setAttribute('aria-expanded', String(planOpen));
    if (!planOpen) {
      planPanel.replaceChildren();
      return;
    }
    const day = plan.days[activeDay];
    const n = plan.days.length;

    const stepper = h(
      'div',
      { class: 'pl-stepper' },
      h('span', { class: 'pl-label', text: 'Trip length' }),
      button('−', () => commit(setDayCount(plan, n - 1), `Trip is now ${n - 1} ${n - 1 === 1 ? 'day' : 'days'}. Nothing was removed.`), 'pl-round', {
        'aria-label': 'One day fewer',
        'data-fk': 'days-less',
        ...(n <= MIN_DAYS ? { disabled: '' } : {}),
      }),
      h('strong', { text: `${n} ${n === 1 ? 'day' : 'days'}` }),
      button('+', () => commit(setDayCount(plan, n + 1), `Trip is now ${n + 1} days.`), 'pl-round', {
        'aria-label': 'One day more',
        'data-fk': 'days-more',
        ...(n >= MAX_DAYS ? { disabled: '' } : {}),
      }),
    );

    const tabs = h(
      'div',
      { class: 'pl-tabs', attrs: { role: 'tablist', 'aria-label': 'Days' } },
      ...plan.days.map((d, i) =>
        h(
          'button',
          {
            class: 'pl-tab',
            attrs: { type: 'button', role: 'tab', 'aria-selected': String(i === activeDay), 'data-fk': `tab:${i}`, 'aria-label': `Day ${i + 1}, ${d.stops.length} ${d.stops.length === 1 ? 'stop' : 'stops'}` },
            on: { click: () => setActiveDay(i) },
          },
          h('span', { text: `Day ${i + 1}` }),
          h('span', { class: 'pl-tab-count', text: String(d.stops.length) }),
        ),
      ),
    );

    const list =
      day.stops.length === 0
        ? h('p', { class: 'pl-empty', text: `Nothing planned for Day ${activeDay + 1} yet. Pick a place on the map or in the strip below and add it.` })
        : h(
            'ol',
            { class: 'pl-stops' },
            ...day.stops.map((id, i) => {
              const move =
                n > 1
                  ? h(
                      'select',
                      {
                        class: 'pl-move',
                        attrs: { 'aria-label': `Move ${nameOf(id)} to another day`, 'data-fk': `move:${id}` },
                        on: {
                          change: (e) => {
                            const to = Number((e.target as HTMLSelectElement).value);
                            if (Number.isInteger(to)) commit(addStop(plan, to, id), `Moved ${nameOf(id)} to Day ${to + 1}.`);
                          },
                        },
                      },
                      h('option', { text: 'Move…', attrs: { value: '' } }),
                      ...plan.days.map((_, di) => (di === activeDay ? null : h('option', { text: `Day ${di + 1}`, attrs: { value: String(di) } }))),
                    )
                  : null;
              return h(
                'li',
                { class: `pl-stop${focusId === id ? ' is-focus' : ''}` },
                h('span', { class: 'pl-stop-num', text: String(i + 1) }),
                button(nameOf(id), () => void focusPlace(id), 'pl-stop-name', { 'data-fk': `stop:${id}` }),
                h(
                  'span',
                  { class: 'pl-stop-tools' },
                  button('↑', () => commit(moveStop(plan, id, -1), `${nameOf(id)} moved earlier.`), 'pl-round small', {
                    'aria-label': `Move ${nameOf(id)} earlier`,
                    'data-fk': `up:${id}`,
                    ...(i === 0 ? { disabled: '' } : {}),
                  }),
                  button('↓', () => commit(moveStop(plan, id, 1), `${nameOf(id)} moved later.`), 'pl-round small', {
                    'aria-label': `Move ${nameOf(id)} later`,
                    'data-fk': `down:${id}`,
                    ...(i === day.stops.length - 1 ? { disabled: '' } : {}),
                  }),
                  move,
                  button('✕', () => commit(removeStop(plan, id), `Removed ${nameOf(id)} from Day ${activeDay + 1}.`), 'pl-round small', {
                    'aria-label': `Remove ${nameOf(id)}`,
                    'data-fk': `del:${id}`,
                  }),
                ),
              );
            }),
          );

    const noteId = 'pl-note';
    const note = h('textarea', {
      class: 'pl-note',
      id: noteId,
      attrs: { rows: '3', maxlength: String(NOTE_MAX), placeholder: 'Bookings, timings, who wants what…', 'data-fk': 'note' },
      on: {
        input: (e) => {
          plan = setNote(plan, activeDay, (e.target as HTMLTextAreaElement).value);
          save();
          renderPrint();
        },
      },
    });
    note.value = day.note;

    const actions = h(
      'div',
      { class: 'pl-plan-actions' },
      button('▶ Play this day', () => void playDay(), 'pl-btn primary', { 'data-fk': 'play', ...(day.stops.length === 0 ? { disabled: '' } : {}) }),
      button('Copy as text', () => void copyPlan(), 'pl-btn', { 'data-fk': 'copy' }),
      button('Print', () => window.print(), 'pl-btn', { 'data-fk': 'print' }),
      confirmClear
        ? h(
            'span',
            { class: 'pl-confirm' },
            h('span', { text: 'Clear every day?' }),
            button(
              'Yes, clear',
              () => {
                confirmClear = false;
                commit(emptyPlan(plan.days.length), 'Plan cleared.');
                revealRoute();
              },
              'pl-btn danger',
              { 'data-fk': 'clear-yes' },
            ),
            button(
              'Keep it',
              () => {
                confirmClear = false;
                renderAll();
              },
              'pl-btn',
              { 'data-fk': 'clear' },
            ),
          )
        : button(
            'Clear plan',
            () => {
              confirmClear = true;
              renderAll();
            },
            'pl-btn ghost',
            { 'data-fk': 'clear', ...(stopCount(plan) === 0 ? { disabled: '' } : {}) },
          ),
    );

    let share: HTMLElement | null = null;
    if (shareText !== null) {
      const box = h('textarea', { class: 'pl-share-text', attrs: { readonly: '', rows: '8', 'aria-label': 'Your plan as text', 'data-fk': 'share' } });
      box.value = shareText;
      share = h('div', { class: 'pl-share' }, h('p', { class: 'pl-share-status', text: shareStatus }), box);
    }

    planPanel.replaceChildren(
      ...nodes(
      h(
        'div',
        { class: 'pl-plan-head' },
        h('h2', { text: 'Your plan' }),
        button('Close', () => setPlanOpen(false), 'pl-btn ghost pl-plan-close', { 'data-fk': 'plan-close' }),
      ),
      stepper,
      tabs,
      h('div', { class: 'pl-day', attrs: { role: 'tabpanel', 'aria-label': `Day ${activeDay + 1}` } }, list, h('label', { class: 'pl-label', text: `Notes for Day ${activeDay + 1}`, attrs: { for: noteId } }), note),
      actions,
      share,
      h(
        'p',
        { class: 'pl-fineprint', text: storageOk ? 'Saved in this browser on this device only. Place notes are still being checked against sources, so confirm opening times, boats and the funicular locally.' : 'This browser is blocking storage, so the plan will not be kept after you close the page. Place notes are still being checked against sources.' },
      ),
      ),
    );
  }

  async function copyPlan(): Promise<void> {
    shareText = planToText(plan, nameOf);
    try {
      await navigator.clipboard.writeText(shareText);
      shareStatus = 'Copied. Paste it anywhere.';
    } catch {
      shareStatus = 'Select the text below and copy it.';
    }
    renderAll();
    announce(shareStatus);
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
  }

  function renderAll(): void {
    if (shareText !== null) shareText = planToText(plan, nameOf);
    keepFocus(spot, renderSpot);
    keepFocus(dock, renderDock);
    keepFocus(planPanel, renderPlan);
    renderPrint();
    renderWorld();
  }

  // --- Frame loop -----------------------------------------------------------------------------
  const anchor = new THREE.Vector3();
  function placeMarkers(): void {
    const w = window.innerWidth;
    const hgt = window.innerHeight;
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
  let shift = 0;
  let lift = 0;
  let appliedShift = '';
  let appliedSize = '';
  function tick(now: number): void {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    time += dt;
    // Slide the picture aside while the plan drawer is open, so the bay stays in view beside it.
    const w = window.innerWidth;
    const hgt = window.innerHeight;
    const wantShift = planOpen && !filmPlaying && w >= 1100 ? 170 : 0;
    // On phones the place card covers the middle, so the subject is lifted above it.
    const wantLift = focusId && !filmPlaying && w < 760 ? hgt * 0.2 : 0;
    shift += (wantShift - shift) * Math.min(1, dt * 4);
    lift += (wantLift - lift) * Math.min(1, dt * 4);
    const key = `${Math.round(shift)},${Math.round(lift)}`;
    const size = `${w}x${hgt}`;
    if (key !== appliedShift || size !== appliedSize) {
      appliedShift = key;
      appliedSize = size;
      if (key === '0,0') stage.camera.clearViewOffset();
      else stage.camera.setViewOffset(w, hgt, Math.round(shift), Math.round(lift), w, hgt);
    }
    director.update(time);
    stage.lightFocus.copy(director.target);
    stage.update(dt, reducedMotion);
    beacons.update(dt, time, stage.camera.position);
    placeMarkers();
    stage.render();
    requestAnimationFrame(tick);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !filmPlaying && focusId) void focusPlace(null);
  });
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (!focusId && !filmPlaying) director.jump(homeView());
    }, 150);
  });

  renderAll();
  beacons.setRoute(plan.days[activeDay].stops);
  director.update(0);
  await stage.warmUp();
  requestAnimationFrame(tick);
  loading.classList.add('is-done');
  window.setTimeout(() => loading.remove(), 900);
  document.body.dataset.ready = 'true';
  startFilm();
}

boot().catch((err: unknown) => {
  console.error(err);
  const root = document.getElementById('planner');
  root?.replaceChildren(
    h('div', { class: 'pl-fatal' }, h('h1', { text: 'Something went wrong' }), h('p', { text: 'The planner could not start. Reloading usually fixes it.' })),
  );
});
