/**
 * The opening film: about 26 seconds of flyover through the 3D bay, shot by
 * shot, while the light runs from dawn to golden hour. It ends with the
 * beacons igniting over every place and hands over to the planner.
 */
import gsap from 'gsap';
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

interface Shot {
  at: number;
  length: number;
  from: View;
  to: View;
  hours: [number, number];
  ease?: string;
}

const v = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov = 34): View => ({
  position: { x: px, y: py, z: pz },
  target: { x: tx, y: ty, z: tz },
  fov,
});

function areaLine(id: string): { name: string; sub: string } {
  const a = areas.find((x) => x.id === id);
  return { name: a?.name ?? '', sub: a?.subtitle ?? '' };
}

export function playFilm(o: FilmOptions): { finish(): void } {
  const { stage, director, beacons } = o;

  const shots: Shot[] = [
    // Dawn: skimming in over open water towards the island and the sleeping city.
    { at: 0, length: 6.6, from: v(-78, 4.5, -205, -6, 10, -20, 28), to: v(-36, 8, -112, 8, 6, 0, 34), hours: [6.35, 8.3], ease: 'sine.inOut' },
    // Morning: low along the promenade of La Concha.
    { at: 6.6, length: 5, from: v(-60, 7.5, -12, -24, 3, 4, 38), to: v(6, 6.5, -15, 40, 4.5, 6, 38), hours: [9.8, 12.6], ease: 'sine.inOut' },
    // Afternoon: off the iron combs, then craning up over Igueldo to reveal the whole bay.
    { at: 11.6, length: 5, from: v(-75.5, 8.2, -25.6, -87.5, 1.4, -35.4, 40), to: v(-132, 46, -46, -36, 2, -12, 34), hours: [15.4, 17.7], ease: 'power2.inOut' },
    // Golden hour: around the statue on Urgull and down onto the old town.
    { at: 16.6, length: 4.8, from: v(50, 27, -68, 80, 20, -34, 36), to: v(108, 31, -50, 78, 5, 6, 36), hours: [18.2, 19.3], ease: 'sine.inOut' },
    // The pull-back to the planning view.
    { at: 21.4, length: 4.8, from: v(40, 40, -110, 30, 2, 0, 34), to: o.home, hours: [19.3, GOLDEN_HOUR], ease: 'power2.inOut' },
  ];
  const total = 26.6;

  const kicker = h('p', { class: 'film-kicker', text: 'Ongi etorri · Welcome' });
  const titleA = h('span', { class: 'film-title-main', text: 'Donostia' });
  const titleB = h('span', { class: 'film-title-alt', text: 'San Sebastián' });
  const title = h('h2', { class: 'film-title', id: 'film-title' }, titleA, titleB);
  const titles = h('div', { class: 'film-titles' }, kicker, title);
  const lowerName = h('p', { class: 'film-lower-name' });
  const lowerSub = h('p', { class: 'film-lower-sub' });
  const lower = h('div', { class: 'film-lower' }, h('span', { class: 'film-lower-rule' }), lowerName, lowerSub);
  const finale = h('p', { class: 'film-finale' });
  const fade = h('div', { class: 'film-fade' });
  const bar = h('span');
  const progress = h('div', { class: 'film-progress', attrs: { 'aria-hidden': 'true' } }, bar);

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
    fade,
    h('div', { class: 'film-bar top' }),
    h('div', { class: 'film-bar bottom' }),
    titles,
    lower,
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
  gsap.set([kicker, titleA, titleB, lower, finale], { opacity: 0 });
  gsap.set(fade, { opacity: 1 });

  const clock = { h: shots[0].hours[0] };
  stage.dayNight.setTime(clock.h);
  Object.assign(director.state, toState(shots[0].from));

  tl = gsap.timeline({
    onUpdate: () => {
      stage.dayNight.setTime(clock.h);
      if (tl) bar.style.transform = `scaleX(${tl.progress().toFixed(4)})`;
    },
    onComplete: finish,
  });

  shots.forEach((shot, i) => {
    tl!.fromTo(director.state, toState(shot.from), { ...toState(shot.to), duration: shot.length, ease: shot.ease ?? 'sine.inOut', immediateRender: false }, shot.at);
    tl!.fromTo(clock, { h: shot.hours[0] }, { h: shot.hours[1], duration: shot.length, ease: 'none', immediateRender: false }, shot.at);
    // Cuts dip through black.
    if (i === 0) tl!.to(fade, { opacity: 0, duration: 1.6, ease: 'power1.out' }, 0.1);
    else tl!.to(fade, { opacity: 1, duration: 0.22, ease: 'power1.in' }, shot.at - 0.22).to(fade, { opacity: 0, duration: 0.5, ease: 'power1.out' }, shot.at + 0.02);
  });

  // Title over the dawn shot.
  tl.to(kicker, { opacity: 1, duration: 0.9 }, 0.9)
    .fromTo(titleA, { letterSpacing: '0.5em', y: 14 }, { opacity: 1, letterSpacing: '0.14em', y: 0, duration: 2.2, ease: 'power3.out' }, 1.4)
    .fromTo(titleB, { y: 12 }, { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out' }, 2.6)
    .to(titles, { opacity: 0, duration: 0.6, ease: 'power2.in' }, 5.7);

  // Lower thirds name each stop of the flyover, straight from the content tables.
  const third = (at: number, areaId: string, hold: number) => {
    const line = areaLine(areaId);
    tl!
      .call(
        () => {
          lowerName.textContent = line.name;
          lowerSub.textContent = line.sub;
        },
        undefined,
        at,
      )
      .fromTo(lower, { x: -24 }, { opacity: 1, x: 0, duration: 0.5, ease: 'power3.out', immediateRender: false }, at)
      .to(lower, { opacity: 0, duration: 0.3, ease: 'power2.in' }, at + hold);
  };
  third(7.2, 'la-concha', 3.6);
  third(12.0, 'peine', 1.7);
  third(14.3, 'igueldo', 1.7);
  third(17.0, 'urgull', 1.7);
  third(19.3, 'parte-vieja', 1.5);

  // Finale: the beacons ignite, headline places first.
  const order = [...o.places].sort((a, b) => Number(b.major) - Number(a.major));
  order.forEach((p, i) => {
    const lit = { v: 0 };
    tl!.to(lit, { v: 1, duration: 0.5, ease: 'power2.out', onUpdate: () => beacons.setLit(p.id, lit.v) }, 22.4 + i * 0.16);
  });
  tl.call(() => void (finale.textContent = `${o.places.length} places. Your days. Plan them.`), undefined, 22.6)
    .fromTo(finale, { y: 16 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', immediateRender: false }, 22.7)
    .to({}, { duration: 0.01 }, total);

  return { finish };
}
