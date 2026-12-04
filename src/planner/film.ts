/**
 * The opening film: about half a minute through the 3D bay. It opens in the
 * dark before dawn, races the sun across nine shots, falls into night over the
 * Kursaal, then spins a whole day past on the pull-back while the beacons
 * ignite over every place. Cuts are flashes, dips and striped wipes.
 */
import gsap from 'gsap';
import { crew } from '../data/crew.ts';
import { areas } from '../data/locations.ts';
import type { Beacons } from './beacons.ts';
import { toState, type Director, type View } from './director.ts';
import { button, h } from './dom.ts';
import type { Place } from './places.ts';
import type { Stage } from './stage.ts';

export const GOLDEN_HOUR = 19.5;

export interface FilmOptions {
  root: HTMLElement;
  stage: Stage;
  director: Director;
  beacons: Beacons;
  places: Place[];
  home: View;
  reducedMotion: boolean;
  onDone: () => void;
}

type Cut = 'open' | 'dip' | 'flash' | 'wipe';

interface Shot {
  at: number;
  length: number;
  from: View;
  to: View;
  hours: [number, number];
  ease?: string;
  cut: Cut;
}

const v = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov = 34): View => ({
  position: { x: px, y: py, z: pz },
  target: { x: tx, y: ty, z: tz },
  fov,
});

/** The same view from further back and higher up, for a descent onto a place. */
function above(view: View, back: number, up: number, fov: number): View {
  const { position: p, target: t } = view;
  return { position: { x: p.x + (p.x - t.x) * back, y: p.y + up, z: p.z + (p.z - t.z) * back }, target: { ...t }, fov };
}

function areaLine(id: string): { name: string; sub: string } {
  const a = areas.find((x) => x.id === id);
  return { name: a?.name ?? '', sub: a?.subtitle ?? '' };
}

export function playFilm(o: FilmOptions): { finish(): void } {
  const { stage, director, beacons } = o;
  const shotOf = (id: string, fallback: View): View => o.places.find((p) => p.id === id)?.shot ?? fallback;
  const plaza = shotOf('plaza-balconies', v(78.5, 28, -14, 78.5, 3, 8.5, 36));
  const kursaal = shotOf('kursaal', v(92, 20, -30, 114, 5, -4, 36));

  const shots: Shot[] = [
    // Before dawn: falling out of a dark sky towards the lights of the bay.
    { at: 0, length: 5, from: v(-30, 170, -360, 10, 0, 0, 30), to: v(-70, 14, -215, -6, 10, -20, 30), hours: [4.7, 7.0], ease: 'power2.inOut', cut: 'open' },
    // Sunrise: skimming the water, faster and faster, at the island and the city.
    { at: 5, length: 3.2, from: v(-78, 4.5, -205, -6, 10, -20, 48), to: v(-30, 5, -92, 8, 6, 0, 36), hours: [7.0, 9.4], ease: 'power2.in', cut: 'flash' },
    // Morning: a low run along the promenade of La Concha.
    { at: 8.2, length: 3.2, from: v(-62, 7.5, -12, -24, 3, 4, 40), to: v(10, 6.2, -15, 44, 4.5, 6, 40), hours: [9.8, 12.4], ease: 'sine.inOut', cut: 'wipe' },
    // Afternoon: off the iron combs, then craning up over Igueldo.
    { at: 11.4, length: 3.4, from: v(-75.5, 8.2, -25.6, -87.5, 1.4, -35.4, 42), to: v(-132, 46, -46, -36, 2, -12, 34), hours: [14.2, 16.4], ease: 'power2.inOut', cut: 'flash' },
    // The plunge: straight down onto the whole shell of the bay.
    { at: 14.8, length: 2.8, from: v(10, 330, -44, 10, 0, 0, 52), to: v(10, 120, -34, 10, 0, 2, 30), hours: [16.4, 18.0], ease: 'power3.out', cut: 'wipe' },
    // Golden hour: around the statue on Urgull.
    { at: 17.6, length: 3.2, from: v(50, 27, -68, 80, 20, -34, 36), to: v(108, 31, -50, 78, 5, 6, 36), hours: [18.2, 19.4], ease: 'sine.inOut', cut: 'dip' },
    // Dusk: dropping onto the old town as its lights come on.
    { at: 20.8, length: 2.8, from: above(plaza, 1.1, 46, 44), to: plaza, hours: [19.6, 21.0], ease: 'power3.out', cut: 'flash' },
    // Night: the Kursaal glowing over the river mouth.
    { at: 23.6, length: 2.8, from: above(kursaal, 0.5, 6, 40), to: kursaal, hours: [21.4, 22.6], ease: 'sine.out', cut: 'wipe' },
    // The pull-back: a whole day spins past and stops at golden hour.
    { at: 26.4, length: 5, from: v(40, 40, -110, 30, 2, 0, 34), to: o.home, hours: [22.6, 24 + GOLDEN_HOUR], ease: 'power2.inOut', cut: 'dip' },
  ];
  const total = 31.6;

  const kicker = h('p', { class: 'film-kicker', text: 'Ongi etorri · Welcome' });
  const letters = [...'Donostia'].map((c) => h('span', { class: 'film-letter', text: c }));
  const titleA = h('span', { class: 'film-title-main', attrs: { 'aria-label': 'Donostia' } }, ...letters);
  const titleRule = h('span', { class: 'film-title-rule', attrs: { 'aria-hidden': 'true' } });
  const titleB = h('span', { class: 'film-title-alt', text: 'San Sebastián' });
  const title = h('h2', { class: 'film-title', id: 'film-title' }, titleA, titleRule, titleB);
  const titles = h('div', { class: 'film-titles' }, kicker, title);
  // The four friends the trip is for, credited like a film's cast.
  const cast = ['huw', 'romy', 'annette', 'paulo'].flatMap((id) => crew.filter((c) => c.id === id));
  const castCards = cast.map((c) => {
    const chip = h('span', { class: 'film-cast-chip', text: c.name.charAt(0), attrs: { 'aria-hidden': 'true' } });
    chip.style.backgroundColor = c.colors.top;
    return h('li', { class: 'film-cast-card' }, chip, h('span', { class: 'film-cast-name', text: c.name }));
  });
  const castKicker = h('p', { class: 'film-cast-kicker', text: 'Featuring' });
  const castEl = h('div', { class: 'film-cast' }, castKicker, h('ul', {}, ...castCards));
  const lowerNo = h('span', { class: 'film-lower-no', attrs: { 'aria-hidden': 'true' } });
  const lowerName = h('p', { class: 'film-lower-name' });
  const lowerSub = h('p', { class: 'film-lower-sub' });
  const lower = h('div', { class: 'film-lower' }, lowerNo, h('div', {}, h('span', { class: 'film-lower-rule' }), lowerName, lowerSub));
  const clockEl = h('p', { class: 'film-clock', attrs: { 'aria-hidden': 'true' } });
  const finaleCount = h('span', { class: 'film-finale-count' });
  const finaleRest = h('span', { text: ' places. Your days. Plan them.' });
  const finale = h('p', { class: 'film-finale' }, finaleCount, finaleRest);
  const fade = h('div', { class: 'film-fade' });
  const flash = h('div', { class: 'film-flash' });
  const leak = h('div', { class: 'film-leak' });
  const bands = Array.from({ length: 6 }, () => h('span'));
  const wipe = h('div', { class: 'film-wipe', attrs: { 'aria-hidden': 'true' } }, ...bands);
  const barTop = h('div', { class: 'film-bar top' });
  const barBottom = h('div', { class: 'film-bar bottom' });
  const bar = h('span');
  const progress = h('div', { class: 'film-progress', attrs: { 'aria-hidden': 'true' } }, bar);
  const canvas = stage.renderer.canvas;

  let done = false;
  let tl: gsap.core.Timeline | null = null;
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') finish();
  };

  function finish(): void {
    if (done) return;
    done = true;
    const early = tl !== null && tl.progress() < 0.98;
    tl?.kill();
    gsap.killTweensOf(canvas);
    gsap.set(canvas, { clearProps: 'transform' });
    document.removeEventListener('keydown', onKey);
    stage.dayNight.setTime(GOLDEN_HOUR);
    beacons.setAllLit(1);
    director.drift = 1;
    if (early || o.reducedMotion) director.jump(o.home);
    gsap.to(el, {
      opacity: 0,
      duration: o.reducedMotion ? 0.01 : 0.7,
      ease: 'power2.inOut',
      onComplete: () => {
        el.remove();
        o.onDone();
      },
    });
  }

  const skip = button(o.reducedMotion ? 'Start planning' : 'Skip film', finish, 'pl-btn film-skip');
  const el = h(
    'div',
    { class: 'film', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'film-title' } },
    h('div', { class: 'film-vignette' }),
    leak,
    fade,
    wipe,
    flash,
    barTop,
    barBottom,
    titles,
    castEl,
    lower,
    clockEl,
    finale,
    skip,
    progress,
  );
  o.root.append(el);
  document.addEventListener('keydown', onKey);
  skip.focus();

  if (o.reducedMotion) {
    // No film: a still of the bay at golden hour, the title, and one button.
    el.classList.add('is-still');
    director.jump(o.home);
    stage.dayNight.setTime(GOLDEN_HOUR);
    beacons.setAllLit(1);
    return { finish };
  }

  director.halt();
  director.drift = 0;
  beacons.setAllLit(0);
  gsap.set([kicker, titleB, lower, finale, flash, leak, clockEl], { opacity: 0 });
  gsap.set(letters, { opacity: 0 });
  gsap.set([castKicker, ...castCards], { opacity: 0 });
  gsap.set(titleRule, { scaleX: 0 });
  gsap.set(bands, { scaleX: 0 });
  gsap.set(fade, { opacity: 1 });
  // The bars start shut and open like a shutter. A little overscan hides the edges when the picture shakes.
  gsap.set([barTop, barBottom], { scaleY: 5.6 });
  gsap.set(canvas, { scale: 1.04 });

  const clock = { h: shots[0].hours[0] };
  stage.dayNight.setTime(clock.h);
  Object.assign(director.state, toState(shots[0].from));

  let shownMinute = -1;
  tl = gsap.timeline({
    onUpdate: () => {
      stage.dayNight.setTime(clock.h);
      const minutes = Math.floor((((clock.h % 24) + 24) % 24) * 6) * 10;
      if (minutes !== shownMinute) {
        shownMinute = minutes;
        clockEl.textContent = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
      }
      if (tl) bar.style.transform = `scaleX(${tl.progress().toFixed(4)})`;
    },
    onComplete: finish,
  });
  const t = tl;

  /** A jolt of the picture, for hits and hard cuts. */
  const shake = (at: number, power: number) =>
    t.fromTo(canvas, { x: -power, y: power * 0.6 }, { x: 0, y: 0, duration: 0.55, ease: 'elastic.out(1.1, 0.28)', immediateRender: false }, at);
  const pop = (at: number, strength: number) =>
    t.fromTo(flash, { opacity: strength }, { opacity: 0, duration: 0.5, ease: 'power2.out', immediateRender: false }, at);

  shots.forEach((shot) => {
    t.fromTo(director.state, toState(shot.from), { ...toState(shot.to), duration: shot.length, ease: shot.ease ?? 'sine.inOut', immediateRender: false }, shot.at);
    t.fromTo(clock, { h: shot.hours[0] }, { h: shot.hours[1], duration: shot.length, ease: 'none', immediateRender: false }, shot.at);
    if (shot.cut === 'open') {
      t.to(fade, { opacity: 0, duration: 2.2, ease: 'power1.out' }, 0.1).to([barTop, barBottom], { scaleY: 1, duration: 1.6, ease: 'power3.inOut' }, 0.2);
    } else if (shot.cut === 'dip') {
      t.to(fade, { opacity: 1, duration: 0.2, ease: 'power1.in' }, shot.at - 0.2).to(fade, { opacity: 0, duration: 0.45, ease: 'power1.out' }, shot.at + 0.02);
    } else if (shot.cut === 'flash') {
      pop(shot.at - 0.04, 0.9);
      shake(shot.at, 9);
    } else {
      // Striped wipe in the page's colours: bands shoot in from the left, then leave to the right.
      t.set(bands, { transformOrigin: 'left center' }, shot.at - 0.34)
        .to(bands, { scaleX: 1, duration: 0.24, ease: 'power3.in', stagger: 0.02 }, shot.at - 0.34)
        .set(bands, { transformOrigin: 'right center' }, shot.at + 0.02)
        .to(bands, { scaleX: 0, duration: 0.3, ease: 'power3.out', stagger: 0.025 }, shot.at + 0.04);
    }
  });

  // Title: the letters drop in one by one and land with a jolt.
  t.to(kicker, { opacity: 1, duration: 0.7 }, 1.0)
    .fromTo(letters, { y: -90, rotation: -8 }, { opacity: 1, y: 0, rotation: 0, duration: 0.6, ease: 'back.out(2.2)', stagger: 0.07, immediateRender: false }, 1.5)
    .to(titleRule, { scaleX: 1, duration: 0.5, ease: 'power3.out' }, 2.25)
    .fromTo(titleB, { y: 18 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, 2.45)
    .to(titles, { scale: 1.06, duration: 2.6, ease: 'none' }, 2.2)
    .to(titles, { opacity: 0, duration: 0.35, ease: 'power2.in' }, 4.6);
  pop(2.1, 0.5);
  shake(2.1, 7);

  // The cast: each friend's name slams in over the run across the water.
  t.fromTo(castKicker, { letterSpacing: '1.2em' }, { opacity: 1, letterSpacing: '0.42em', duration: 0.5, ease: 'power3.out', immediateRender: false }, 5.2);
  castCards.forEach((card, i) => {
    const at = 5.45 + i * 0.5;
    t.fromTo(card, { scale: 2.4, y: 30, rotation: i % 2 ? 5 : -5 }, { opacity: 1, scale: 1, y: 0, rotation: 0, duration: 0.32, ease: 'power4.out', immediateRender: false }, at);
    shake(at + 0.1, 4);
  });
  t.to(castEl, { opacity: 0, y: -24, duration: 0.3, ease: 'power2.in' }, 7.5);

  // The clock in the corner races with the light.
  t.to(clockEl, { opacity: 1, duration: 0.5 }, 5.2).to(clockEl, { opacity: 0, duration: 0.4 }, total - 4.4);

  // A warm light leak crosses the frame at golden hour.
  t.fromTo(leak, { xPercent: -120, opacity: 0.85 }, { xPercent: 120, duration: 2.6, ease: 'sine.inOut', immediateRender: false }, 17.9).set(leak, { opacity: 0 }, 20.6);

  // Lower thirds number and name each stop of the flyover.
  let stop = 0;
  const third = (at: number, name: string, sub: string, hold: number) => {
    const no = String(++stop).padStart(2, '0');
    t.call(
      () => {
        lowerNo.textContent = no;
        lowerName.textContent = name;
        lowerSub.textContent = sub;
      },
      undefined,
      at,
    )
      .fromTo(lower, { x: -60, skewX: -8 }, { opacity: 1, x: 0, skewX: 0, duration: 0.45, ease: 'power4.out', immediateRender: false }, at)
      .to(lower, { opacity: 0, x: 30, duration: 0.25, ease: 'power2.in' }, at + hold);
  };
  const area = (at: number, id: string, hold: number) => {
    const line = areaLine(id);
    third(at, line.name, line.sub, hold);
  };
  const place = (at: number, id: string, hold: number) => {
    const p = o.places.find((x) => x.id === id);
    if (p) third(at, p.name, p.tagline || p.areaName, hold);
  };
  area(8.5, 'la-concha', 2.2);
  area(11.7, 'peine', 1.2);
  area(13.3, 'igueldo', 1.1);
  area(17.9, 'urgull', 2.2);
  area(21.1, 'parte-vieja', 1.9);
  place(23.9, 'kursaal', 1.9);

  // Finale: the beacons ignite, headline places first, and the count runs up.
  const order = [...o.places].sort((a, b) => Number(b.major) - Number(a.major));
  order.forEach((p, i) => {
    const lit = { v: 0 };
    t.to(lit, { v: 1, duration: 0.45, ease: 'power2.out', onUpdate: () => beacons.setLit(p.id, lit.v) }, 28.0 + i * 0.13);
  });
  pop(28.0, 0.55);
  shake(28.0, 6);
  const count = { n: 0 };
  finaleCount.textContent = '0';
  t.fromTo(finale, { scale: 1.5 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'power4.out', immediateRender: false }, 28.1)
    .to(count, { n: o.places.length, duration: 1.9, ease: 'power1.out', onUpdate: () => void (finaleCount.textContent = String(Math.round(count.n))) }, 28.1)
    .to({}, { duration: 0.01 }, total);

  // Dev only: ?filmAt=6.9 freezes the film at that second, for checking a single frame.
  if (import.meta.env.DEV) {
    const at = Number(new URLSearchParams(location.search).get('filmAt'));
    if (at > 0) t.pause(at);
  }

  return { finish };
}
