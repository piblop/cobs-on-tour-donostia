/**
 * The advert film: 31 seconds, five scenes, drawn as one SVG.
 * Every frame is a pure function of time (see ./timeline.ts), set through
 * SVG attributes only, so it can be paused, scrubbed and replayed, and it
 * needs no inline styles. The map is the France page's own sketch.
 *
 * The look is a lit poster: gradients for sky, sea and light, scenery in
 * layers that move at different speeds, and small seeded particles (stars,
 * gulls, sparkles, confetti) that are identical on every visit.
 */
import { crew } from '../data/crew.ts';
import { LIST_PLACES, tourLegs } from '../data/tour.ts';
import { ISLANDS, MAINLAND, MAP_H, MAP_W, pathOf, project, RIVERS } from '../france/geo.ts';
import { s, seeded } from '../planner/dom.ts';
import { legById, listedIn, stopsOf, tallyOf } from './legs.ts';
import { backOut, easeInOut, easeOut, lengthsOf, lerp, pointAlong, sceneAt, sceneStart, span, wipeAt, type Pt, type SceneId } from './timeline.ts';

export const FILM_W = 1600;
export const FILM_H = 900;

type Attrs = Record<string, string | number>;
const set = (el: SVGElement, attrs: Attrs): void => {
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, typeof v === 'number' ? v.toFixed(2) : v);
};
const show = (el: SVGElement, opacity: number): void => {
  el.setAttribute('visibility', opacity <= 0.001 ? 'hidden' : 'visible');
  el.setAttribute('opacity', opacity.toFixed(3));
};
const move = (el: SVGElement, x: number, y: number, scale = 1, rotate = 0): void => {
  el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rotate.toFixed(1)}) scale(${scale.toFixed(3)})`);
};
/** A slow pulse between 0 and 1. */
const pulse = (u: number, speed: number, phase = 0): number => 0.5 + 0.5 * Math.sin(u * speed + phase);

const INK = '#1e2a28';
const NAVY = '#14222b';
const PAPER = '#f7f1e3';
const GOLD = '#ffd27a';
const LEG = { spain: '#c4513f', france: '#2f7f86', islands: '#e9a23b' } as const;

function text(str: string, x: number, y: number, cls: string, extra: Attrs = {}): SVGTextElement {
  const t = s('text', { x, y, class: cls, ...extra });
  t.textContent = str;
  return t;
}

/** A group, so that what is inside can slide and scale while keeping its own x and y. */
function mover(...children: SVGElement[]): SVGGElement {
  return s('g', {}, ...children);
}

/** Text with a soft offset shadow under it, as one group. */
function lit(str: string, x: number, y: number, cls: string, extra: Attrs = {}, depth = 7): SVGGElement {
  return s('g', {}, text(str, x + depth, y + depth, `${cls} tf-shadow`, extra), text(str, x, y, cls, extra));
}

/** Squeeze a line into a width when the font makes it too long. */
function fit(el: SVGTextElement, max: number): void {
  el.removeAttribute('textLength');
  try {
    if (el.getComputedTextLength() > max) set(el, { textLength: max, lengthAdjust: 'spacingAndGlyphs' });
  } catch {
    // Not rendered yet: leave it at its natural width.
  }
}

function wavePath(y: number): string {
  let d = `M-400 ${y}`;
  for (let i = 0; i < 12; i++) d += 'q50 -12 100 0q50 12 100 0';
  return d;
}

/** The shell-shaped beach: where the sand meets the sea at a given x. */
const shoreY = (x: number): number => 640 + 480 * (x / FILM_W) * (1 - x / FILM_W);

/**
 * The sketch map, lit: a pale band of shallow water, a soft shadow, then the land.
 * The sketch stops at its east and south edges; the film looks past them, so the land carries on.
 */
function mapLand(shallow: string): SVGElement[] {
  const east = project(0.4, 49.33);
  const south = project(-1.28, 44.4);
  const shapes = [pathOf(MAINLAND, true), ...ISLANDS.map((i) => pathOf(i.shape, true))];
  return [
    ...shapes.map((d) => s('path', { d, fill: 'none', stroke: shallow, 'stroke-width': 7, 'stroke-linejoin': 'round', opacity: 0.55 })),
    ...shapes.map((d) => s('path', { d, fill: INK, opacity: 0.22, transform: 'translate(1.6 2.2)' })),
    s('rect', { x: east.x - 1, y: -1400, width: 1400, height: MAP_H + 2800, class: 'tf-landfill' }),
    s('rect', { x: south.x, y: south.y - 1, width: 1400, height: 1400, class: 'tf-landfill' }),
    ...shapes.map((d) => s('path', { d, class: 'tf-land' })),
    ...RIVERS.map((r) => s('path', { d: pathOf(r, false), class: 'tf-river' })),
  ];
}

const leg = (id: 'spain' | 'france' | 'islands') => legById(id)!;

export interface Film {
  svg: SVGSVGElement;
  render(t: number): void;
}

export function buildFilm(): Film {
  const svg = s('svg', { viewBox: `0 0 ${FILM_W} ${FILM_H}`, class: 'tf-svg', role: 'img', 'aria-label': 'Advert film for the 2027 trip: Spain, France and the Channel Islands' });
  const defs = s('defs');
  type Stop = [offset: number, colour: string, opacity?: number];
  const stopsOfGrad = (stops: Stop[]): SVGElement[] => stops.map(([o, c, a]) => s('stop', { offset: o, 'stop-color': c, 'stop-opacity': a ?? 1 }));
  /** A top-to-bottom gradient unless told otherwise. Returns the paint to use as a fill. */
  const linear = (id: string, stops: Stop[], x2 = 0, y2 = 1): string => {
    defs.append(s('linearGradient', { id, x1: 0, y1: 0, x2, y2 }, ...stopsOfGrad(stops)));
    return `url(#${id})`;
  };
  const radial = (id: string, stops: Stop[], cx = 0.5, cy = 0.5, r = 0.5): string => {
    defs.append(s('radialGradient', { id, cx, cy, r }, ...stopsOfGrad(stops)));
    return `url(#${id})`;
  };
  const full = (fill: string): SVGRectElement => s('rect', { x: 0, y: 0, width: FILM_W, height: FILM_H, fill });
  const rand = seeded(2027);

  const goldPaint = linear('tf-g-gold', [[0, '#fff6d8'], [0.45, GOLD], [1, '#e9a23b']]);

  // --- Scene: cold open ---------------------------------------------------------------------
  const oStars = Array.from({ length: 110 }, () => ({ el: s('circle', { cx: rand() * FILM_W, cy: rand() * 760, r: 0.8 + rand() * 2.2, fill: '#fdf6e3' }), speed: 1.5 + rand() * 3.5, phase: rand() * 6.3 }));
  const oGlow = s('ellipse', { cx: 800, cy: 960, rx: 1250, ry: 420, fill: radial('tf-g-horizon', [[0, '#ff9d5c', 0.75], [0.5, '#c4513f', 0.28], [1, '#c4513f', 0]]) });
  // Three ribbons, one per leg, sweep round two corners.
  const ribbonColours = [LEG.spain, LEG.france, LEG.islands];
  const oRibbons = ribbonColours.flatMap((c, i) => {
    const r = 210 + i * 58;
    const common = { fill: 'none', stroke: c, 'stroke-width': 34, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 };
    return [s('path', { d: `M${FILM_W - r} ${FILM_H}A${r} ${r} 0 0 1 ${FILM_W} ${FILM_H - r}`, ...common }), s('path', { d: `M${r} 0A${r} ${r} 0 0 1 0 ${r}`, ...common })];
  });
  const oEyebrow = text('COBS ON TOUR', 800, 240, 'tf-eyebrow', { 'text-anchor': 'middle' });
  const oHalo = s('ellipse', { cx: 800, cy: 430, rx: 620, ry: 250, fill: radial('tf-g-halo', [[0, GOLD, 0.34], [1, GOLD, 0]]) });
  const oDigits = [...'2027'].map((d, i) => {
    const x = 800 + (i - 1.5) * 190;
    return mover(text(d, x + 10, 572, 'tf-year tf-shadow', { 'text-anchor': 'middle' }), text(d, x, 560, 'tf-year', { 'text-anchor': 'middle', fill: goldPaint }));
  });
  const oRule = s('rect', { x: 800, y: 612, width: 0, height: 8, fill: goldPaint });
  const oPhrases = ['FOUR FRIENDS', 'THREE COASTS', 'ONE TRIP'].map((p, i) =>
    mover(s('rect', { x: 800 + (i - 1) * 410 - 30, y: 736, width: 60, height: 7, fill: ribbonColours[i] }), text(p, 800 + (i - 1) * 410, 716, 'tf-phrase', { 'text-anchor': 'middle' })),
  );
  const gOpen = s('g', {}, full(linear('tf-g-night', [[0, '#070d16'], [0.55, NAVY], [1, '#2a3550']])), oGlow, ...oStars.map((st) => st.el), ...oRibbons, oHalo, oEyebrow, ...oDigits, oRule, ...oPhrases);

  // --- Scene: Spain -------------------------------------------------------------------------
  const spain = leg('spain');
  const SUN_X = 1330;
  const sSunGlow = s('circle', { cx: SUN_X, cy: 620, r: 430, fill: radial('tf-g-sunglow', [[0, '#fff4c4', 0.95], [0.28, '#ffc56b', 0.5], [1, '#ffb347', 0]]) });
  const sRays = s('g', {}, ...Array.from({ length: 14 }, (_, i) => s('path', { d: 'M0 -96L26 -520L-26 -520Z', fill: '#fff4c4', opacity: 0.16, transform: `rotate(${(i * 360) / 14})` })));
  const sSun = s('circle', { cx: SUN_X, cy: 620, r: 74, fill: radial('tf-g-sun', [[0, '#fffbe6'], [0.6, '#ffd27a'], [1, '#ffab3d']]) });
  const cloud = (x: number, y: number, k: number): SVGGElement =>
    s('g', { transform: `translate(${x} ${y}) scale(${k})` }, s('ellipse', { cx: 0, cy: 0, rx: 120, ry: 26, fill: '#fff8ec', opacity: 0.8 }), s('ellipse', { cx: -44, cy: -18, rx: 56, ry: 28, fill: '#fff8ec', opacity: 0.8 }), s('ellipse', { cx: 34, cy: -24, rx: 70, ry: 34, fill: '#fff8ec', opacity: 0.8 }));
  const sClouds = [mover(cloud(980, 150, 1)), mover(cloud(520, 90, 0.7)), mover(cloud(1420, 110, 0.6)), mover(cloud(200, 210, 0.5))];
  const sFar = s('path', { d: 'M0 470L0 424Q120 384 260 412Q420 352 560 422Q700 392 860 432Q1040 382 1180 416Q1400 362 1600 412L1600 470Z', fill: '#9db3bd', opacity: 0.85 });
  const hillPaint = linear('tf-g-hill', [[0, '#5d8a63'], [1, '#27402f']]);
  const houseColours = ['#f2e2c4', '#e9c9a0', '#d9a577', '#c96f4a', '#f7efe0'];
  const houses = (from: number, to: number): SVGElement[] => {
    const out: SVGElement[] = [];
    for (let x = from; x < to; ) {
      const w = 16 + rand() * 16;
      const hgt = 22 + rand() * 40;
      out.push(s('rect', { x, y: 470 - hgt, width: w, height: hgt, fill: houseColours[Math.floor(rand() * houseColours.length)] }), s('rect', { x: x - 1, y: 470 - hgt - 5, width: w + 2, height: 6, fill: '#a8503a' }));
      x += w + 1;
    }
    return out;
  };
  const sLamp = s('circle', { cx: 818, cy: 396, r: 7, fill: GOLD });
  const sHills = s(
    'g',
    {},
    ...houses(486, 736),
    ...houses(912, 1160),
    s('path', { d: 'M-20 470Q140 238 330 322Q430 366 480 470Z', fill: hillPaint }),
    s('rect', { x: 222, y: 262, width: 14, height: 40, fill: '#e9d9b8' }),
    s('path', { d: 'M1150 470Q1290 292 1440 336Q1560 372 1620 430L1620 470Z', fill: hillPaint }),
    s('rect', { x: 1352, y: 286, width: 9, height: 36, fill: '#e9d9b8' }),
    s('circle', { cx: 1356.5, cy: 280, r: 7, fill: '#e9d9b8' }),
    s('path', { d: 'M742 470Q820 404 906 470Z', fill: hillPaint }),
    s('rect', { x: 812, y: 400, width: 12, height: 34, fill: PAPER }),
    sLamp,
  );
  const sGlitter = Array.from({ length: 16 }, (_, i) => {
    const w = 46 + i * 15 + rand() * 30;
    return s('rect', { x: SUN_X - w / 2 + (rand() - 0.5) * 40, y: 480 + i * 10.5, width: w, height: 4.5, rx: 2.2, fill: '#fff4c4' });
  });
  const sWaves = [520, 580, 650].map((y) => s('path', { d: wavePath(y), class: 'tf-wave' }));
  const sBoat = s(
    'g',
    {},
    s('path', { d: 'M-46 0L46 0L32 20L-34 20Z', fill: '#8f3a2c' }),
    s('rect', { x: -2, y: -96, width: 4, height: 96, fill: INK }),
    s('path', { d: 'M4 -92L4 -8L52 -8Z', fill: '#fffaf0' }),
    s('path', { d: 'M-4 -78L-4 -8L-40 -8Z', fill: '#f2e2c4' }),
  );
  const sFoam = s('path', { d: 'M-20 628Q800 868 1620 628', fill: 'none', stroke: '#ffffff', 'stroke-width': 16, opacity: 0.75, 'stroke-linecap': 'round' });
  const sWet = s('path', { d: 'M-20 640Q800 880 1620 640', fill: 'none', stroke: '#c9b384', 'stroke-width': 26, opacity: 0.7 });
  const parasolColours = [LEG.spain, LEG.france, LEG.islands, '#fffaf0', LEG.spain];
  const sParasols = [170, 330, 1210, 1360, 1500].map((x, i) => {
    const g = s('g', {}, s('rect', { x: -2, y: -44, width: 4, height: 46, fill: INK }), s('path', { d: 'M-34 -40A34 30 0 0 1 34 -40Z', fill: parasolColours[i] }), s('ellipse', { cx: 14, cy: 4, rx: 30, ry: 6, fill: INK, opacity: 0.18 }));
    return { g, x, y: shoreY(x) + 78 };
  });
  const sGulls = Array.from({ length: 4 }, (_, i) => ({ el: s('path', { d: 'M-16 0Q-8 -10 0 0Q8 -10 16 0', class: 'tf-gull' }), y: 180 + i * 46 + rand() * 30, speed: 120 + rand() * 60, lead: i * 190 + rand() * 80, phase: rand() * 6 }));
  const sArt = s(
    'g',
    {},
    full(linear('tf-g-dawn', [[0, '#8fb9cf'], [0.34, '#f6c9a0'], [0.52, '#ffe2b0'], [1, '#ffe2b0']])),
    sSunGlow,
    sRays,
    sSun,
    ...sClouds,
    sFar,
    sHills,
    s('rect', { x: -40, y: 470, width: FILM_W + 80, height: 470, fill: linear('tf-g-sea', [[0, '#2f8088'], [0.45, '#55a8a4'], [1, '#9ad8c8']]) }),
    ...sGlitter,
    ...sWaves,
    sBoat,
    s('path', { d: 'M-20 640Q800 880 1620 640L1620 940L-20 940Z', fill: linear('tf-g-sand', [[0, '#f6e8c6'], [1, '#d9bf8b']]) }),
    sWet,
    sFoam,
    s('path', { d: 'M0 700Q800 940 1600 700', class: 'tf-rail' }),
    ...sParasols.map((p) => p.g),
    ...sGulls.map((g) => g.el),
  );
  const sKicker = mover(text(`${spain.number} · SPAIN · BASQUE COUNTRY`, 90, 130, 'tf-kicker tf-ink'));
  const sTitle = mover(lit('DONOSTIA', 84, 330, 'tf-title tf-ink', { textLength: 760, lengthAdjust: 'spacingAndGlyphs' }));
  const sSub = mover(text('SAN SEBASTIÁN', 92, 412, 'tf-sub tf-ink'));
  const stampWords = ['PINTXOS', 'LA CONCHA', `${listedIn(spain).length} ON THE LIST`];
  const sStamps = stampWords.map((w) => mover(text(w, 0, 0, 'tf-stamp', w.length > 10 ? { 'text-anchor': 'middle', textLength: 800, lengthAdjust: 'spacingAndGlyphs' } : { 'text-anchor': 'middle' })));
  // The ticker names the Donostia food stops: the first chapter's places to eat.
  const tickerNames = listedIn(spain).filter((p) => p.kind === 'eat' && p.near === 'Donostia').map((p) => p.name);
  const tickerLine = `${tickerNames.join('  ·  ')}  ·  `.toUpperCase();
  const sTickerText = mover(text(tickerLine + tickerLine, 0, 866, 'tf-ticker'));
  const sTicker = s('g', {}, s('rect', { x: 0, y: 812, width: FILM_W, height: 88, fill: NAVY }), s('rect', { x: 0, y: 806, width: FILM_W, height: 6, fill: goldPaint }), sTickerText);
  const gSpain = s('g', {}, sArt, sKicker, sTitle, sSub, ...sStamps, sTicker);

  // --- Scene: France ------------------------------------------------------------------------
  const france = leg('france');
  const fStops = stopsOf(france);
  const fPts: Pt[] = fStops.map((st) => project(st.lon, st.lat));
  const fLens = lengthsOf(fPts);
  const fTotal = fLens[fLens.length - 1];
  const DRAW_FROM = 0.9;
  const DRAW_FOR = 6.1;
  const fReach = fLens.map((l) => DRAW_FROM + (l / fTotal) * DRAW_FOR);
  const routeD = fPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
  const fRouteGlow = s('path', { d: routeD, class: 'tf-route-glow', 'stroke-dasharray': fTotal.toFixed(1) });
  const fRoute = s('path', { d: routeD, class: 'tf-route', 'stroke-dasharray': fTotal.toFixed(1) });
  const fHeadRing = s('circle', { r: 4, class: 'tf-ring' });
  const fHead = s('g', {}, fHeadRing, s('circle', { r: 2.6, fill: '#fffaf0', stroke: LEG.spain, 'stroke-width': 1.4 }));
  const labelLeft = new Set(['dinan', 'saint-malo', 'le-palais']);
  const fRipples = fStops.map(() => s('circle', { r: 6, class: 'tf-ring' }));
  const fPins = fStops.map((st, i) => {
    const left = labelLeft.has(st.id);
    return s(
      'g',
      {},
      s('circle', { r: 6, class: 'tf-pin' }),
      text(String(i + 1), 0, 2.6, 'tf-pin-num', { 'text-anchor': 'middle' }),
      text(st.name.split(',')[0], left ? -9 : 9, st.id === 'saint-malo' ? -3 : st.id === 'dinan' ? 7 : 3, 'tf-pin-name', { 'text-anchor': left ? 'end' : 'start' }),
    );
  });
  // Little wave marks on the open sea. Land is drawn over the ones that fall ashore.
  const seaTicks = (n: number, cls: string): SVGElement[] => Array.from({ length: n }, () => s('path', { d: `M${(-120 + rand() * 470).toFixed(1)} ${(rand() * MAP_H).toFixed(1)}q2 -1.6 4 0q2 1.6 4 0`, class: cls }));
  const fMap = s(
    'g',
    {},
    s('rect', { x: -1200, y: -1200, width: MAP_W + 2400, height: MAP_H + 2400, fill: '#c3dedb' }),
    s('ellipse', { cx: 60, cy: 250, rx: 420, ry: 520, fill: radial('tf-g-mapsea', [[0, '#e6f4f1', 0.9], [1, '#e6f4f1', 0]]) }),
    ...seaTicks(150, 'tf-seatick'),
    ...mapLand('#eef8f5'),
    fRouteGlow,
    fRoute,
    ...fRipples,
    fHead,
    ...fPins,
  );
  const fCompass = s(
    'g',
    {},
    s('circle', { r: 58, fill: PAPER, stroke: INK, 'stroke-width': 3, opacity: 0.92 }),
    s('path', { d: 'M0 -48L10 0L0 48L-10 0Z', fill: INK }),
    s('path', { d: 'M-48 0L0 -10L48 0L0 10Z', fill: LEG.spain }),
    s('circle', { r: 6, fill: PAPER, stroke: INK, 'stroke-width': 2 }),
    text('N', 0, -64, 'tf-compass', { 'text-anchor': 'middle' }),
  );
  const fWater = text('', 300, 852, 'tf-watermark', { 'text-anchor': 'middle' });
  const fKicker = text(`${france.number} · FRANCE · ${fStops.length} STOPS`, 50, 130, 'tf-kicker tf-accent');
  const fTitle = lit('FRANCE', 42, 318, 'tf-title tf-ink', { textLength: 470, lengthAdjust: 'spacingAndGlyphs' });
  const fCount = text('', 50, 462, 'tf-count tf-accent');
  const fName = text('', 0, 0, 'tf-stopname tf-ink');
  const fNameG = mover(fName);
  const fRegion = text('', 50, 604, 'tf-region tf-ink');
  const fDots = fStops.map((_, i) => s('rect', { x: 50 + i * 44, y: 680, width: 30, height: 30, class: 'tf-dot' }));
  const gFrance = s(
    'g',
    {},
    full(PAPER),
    fMap,
    fCompass,
    s('rect', { x: 566, y: 0, width: 70, height: FILM_H, fill: linear('tf-g-panelshade', [[0, INK, 0.3], [1, INK, 0]], 1, 0) }),
    s('rect', { x: 0, y: 0, width: 560, height: FILM_H, fill: linear('tf-g-panel', [[0, '#f3e6c8'], [1, '#dcc798']]) }),
    s('rect', { x: 560, y: 0, width: 8, height: FILM_H, fill: INK }),
    s('rect', { x: 0, y: 0, width: 560, height: 14, fill: LEG.france }),
    fWater,
    fKicker,
    fTitle,
    fCount,
    fNameG,
    fRegion,
    ...fDots,
  );
  let fShown = -2;

  // --- Scene: Channel Islands ---------------------------------------------------------------
  const islands = leg('islands');
  const port = fStops.find((st) => st.id === 'saint-malo') ?? fStops[fStops.length - 1];
  const iStops = [port, ...stopsOf(islands)];
  const iPts: Pt[] = iStops.map((st) => project(st.lon, st.lat));
  const iLens = lengthsOf(iPts);
  const iFirst = iLens[1] / iLens[iLens.length - 1];
  const iReach = [0.2, 2.8, 4.6];
  const iLine = s('path', { d: '', class: 'tf-ferry' });
  const iWake = s('path', { d: '', class: 'tf-wake' });
  const iBoat = s('path', { d: 'M-3.4 -1.7L2 -1.7L4.2 0L2 1.7L-3.4 1.7Z', class: 'tf-boat' });
  const iRings = [1, 2].flatMap((n) => [0, 1, 2].map((k) => ({ el: s('circle', { r: 4, class: 'tf-ring tf-ring-gold' }), stop: n, k })));
  const light = project(-2.25, 49.18);
  const iBeam = s('path', { d: 'M0 0L74 -11L74 11Z', fill: linear('tf-g-beam', [[0, '#fff4c4', 0.7], [1, '#fff4c4', 0]], 1, 0) });
  const iPins = iStops.map((st, i) =>
    s('g', {}, s('circle', { r: i === 0 ? 2.2 : 3.2, class: i === 0 ? 'tf-pin-port' : 'tf-pin-isle' }), text(st.name.toUpperCase(), i === 2 ? -6 : 6, 1.8, 'tf-isle-name', { 'text-anchor': i === 2 ? 'end' : 'start' })),
  );
  const iMap = s('g', {}, ...seaTicks(90, 'tf-seatick tf-seatick-deep'), iBeam, ...mapLand('#58b3ad'), ...iRings.map((r) => r.el), iLine, iWake, ...iPins, iBoat);
  const iWaves = [250, 430, 610, 760].map((y) => s('path', { d: wavePath(y), class: 'tf-wave tf-wave-deep' }));
  const iSparkles = Array.from({ length: 60 }, () => ({ el: s('path', { d: 'M0 -7L1.6 -1.6L7 0L1.6 1.6L0 7L-1.6 1.6L-7 0L-1.6 -1.6Z', fill: '#fff8e0', transform: `translate(${(rand() * FILM_W).toFixed(0)} ${(rand() * FILM_H).toFixed(0)}) scale(${(0.5 + rand()).toFixed(2)})` }), speed: 1.2 + rand() * 3, phase: rand() * 6.3 }));
  const iKicker = mover(text(`${islands.number} · CHANNEL ISLANDS · BY FERRY`, 90, 130, 'tf-kicker tf-goldtext'));
  const iTitleA = mover(lit('CHANNEL', 84, 330, 'tf-title tf-papertext', { textLength: 600, lengthAdjust: 'spacingAndGlyphs' }, 9));
  const iTitleB = mover(lit('ISLANDS', 84, 520, 'tf-title tf-papertext', { textLength: 600, lengthAdjust: 'spacingAndGlyphs' }, 9));
  const iSub = text('JERSEY, THEN GUERNSEY', 90, 600, 'tf-sub tf-papertext');
  const iNote = s('g', {}, s('rect', { x: 0, y: 756, width: 980, height: 82, fill: NAVY }), s('rect', { x: 0, y: 756, width: 14, height: 82, fill: goldPaint }), text('OUTSIDE THE EU. PACK THE PASSPORTS.', 90, 814, 'tf-phrase tf-goldtext'));
  const gIslands = s(
    'g',
    {},
    full('#0f2f3a'),
    s('ellipse', { cx: 1080, cy: 470, rx: 1150, ry: 800, fill: radial('tf-g-deep', [[0, '#3c93a0'], [0.5, '#1d5560'], [1, '#0f2f3a', 0]]) }),
    ...iWaves,
    iMap,
    ...iSparkles.map((sp) => sp.el),
    s('rect', { x: 0, y: 0, width: 900, height: FILM_H, fill: linear('tf-g-titleshade', [[0, '#0b222b', 0.8], [1, '#0b222b', 0]], 1, 0) }),
    iKicker,
    iTitleA,
    iTitleB,
    iSub,
    iNote,
  );

  // --- Scene: finale ------------------------------------------------------------------------
  const panelW = FILM_W / tourLegs.length;
  const panelPaint: Record<string, string> = {
    spain: linear('tf-g-p-spain', [[0, '#dd6a50'], [1, '#9c382b']]),
    france: linear('tf-g-p-france', [[0, '#42a3ab'], [1, '#1d5a63']]),
    islands: linear('tf-g-p-islands', [[0, '#f8c15a'], [1, '#d5821f']]),
  };
  // One small picture per leg, in the corner of its panel: a sunrise, the Mont, a lighthouse.
  const emblem: Record<string, SVGElement[]> = {
    spain: [s('path', { d: 'M-70 0A70 70 0 0 1 70 0Z' }), ...[24, 48, 72].map((y) => s('path', { d: `M-96 ${y}q24 -14 48 0q24 14 48 0q24 -14 48 0q24 14 48 0`, fill: 'none', stroke: '#fff', 'stroke-width': 9, 'stroke-linecap': 'round' }))],
    france: [s('path', { d: 'M-110 70L-70 28L-44 30L-22 -14L-8 -18L0 -78L8 -18L22 -14L44 30L70 28L110 70Z' })],
    islands: [s('path', { d: 'M-22 78L-13 -30L13 -30L22 78Z' }), s('rect', { x: -19, y: -56, width: 38, height: 22 }), s('path', { d: 'M-12 -60L0 -80L12 -60Z' }), s('path', { d: 'M22 -46L120 -74L120 -18Z', opacity: 0.55 })],
  };
  const pPanels = tourLegs.map((l) => {
    const words = l.name.toUpperCase().split(' ');
    const names = words.map((w, n) => text(w, 40, 340 + n * 118, 'tf-panel-name'));
    const below = 340 + (words.length - 1) * 118;
    return s(
      'g',
      {},
      s('rect', { x: 0, y: 0, width: panelW + 1, height: FILM_H, fill: panelPaint[l.id], class: `tf-panel-${l.id}` }),
      s('rect', { x: 0, y: 0, width: 26, height: FILM_H, fill: linear(`tf-g-edge-${l.id}`, [[0, '#000', 0.22], [1, '#000', 0]], 1, 0) }),
      s('g', { transform: 'translate(392 150)', fill: '#fff', opacity: 0.26 }, ...(emblem[l.id] ?? [])),
      text(l.number, 40, 200, 'tf-panel-num'),
      ...names,
      text(tallyOf(l), 40, below + 70, 'tf-panel-tally'),
      text(l.where, 40, below + 114, 'tf-panel-where'),
    );
  });
  const confettiColours = [LEG.spain, LEG.france, LEG.islands, PAPER, GOLD];
  const pConfetti = Array.from({ length: 90 }, () => ({
    el: s('rect', { x: -7, y: -4, width: 14, height: 8, fill: confettiColours[Math.floor(rand() * confettiColours.length)] }),
    x: rand() * FILM_W,
    fall: 190 + rand() * 230,
    sway: 20 + rand() * 50,
    spin: 120 + rand() * 300,
    delay: rand() * 2.4,
    phase: rand() * 6.3,
  }));
  const cast = ['huw', 'romy', 'annette', 'paulo'].flatMap((id) => crew.filter((c) => c.id === id).map((c) => c.name.toUpperCase()));
  const pBand = s('rect', { x: 0, y: 703, width: FILM_W, height: 0, fill: NAVY });
  const pBandTop = s('rect', { x: 0, y: 703, width: FILM_W, height: 5, fill: goldPaint });
  const pBrand = text('COBS ON TOUR 2027', 800, 712, 'tf-brand', { 'text-anchor': 'middle', fill: goldPaint });
  const pCast = text(cast.join('  ·  '), 800, 762, 'tf-cast', { 'text-anchor': 'middle' });
  const pCall = mover(text(`${LIST_PLACES} PLACES ON THE LIST. PICK YOUR COAST.`, 0, 0, 'tf-call', { 'text-anchor': 'middle' }));
  const pCallBar = s('rect', { x: 0, y: 800, width: FILM_W, height: 76, fill: goldPaint });
  const pSweep = s('rect', { x: 0, y: 0, width: 260, height: FILM_H, fill: linear('tf-g-sweep', [[0, '#fff', 0], [0.5, '#fff', 0.34], [1, '#fff', 0]], 1, 0), transform: 'skewX(-18)' });
  const gFinale = s('g', {}, full(NAVY), ...pPanels, pSweep, ...pConfetti.map((c) => c.el), pBand, pBandTop, pBrand, pCast, pCallBar, pCall);

  // --- Striped wipes between scenes ---------------------------------------------------------
  const BANDS = 6;
  const wipeBands = Array.from({ length: BANDS }, (_, j) => s('rect', { x: -FILM_W, y: j * (FILM_H / BANDS) - 1, width: FILM_W, height: FILM_H / BANDS + 2 }));
  const gWipe = s('g', {}, ...wipeBands);
  const wipeFill = [LEG.spain, LEG.france, LEG.islands, NAVY];

  // Over everything: the corners fall away into shadow, like a projected slide.
  const vignette = full(radial('tf-g-vignette', [[0.55, '#000', 0], [1, '#000', 0.42]], 0.5, 0.5, 0.75));
  vignette.setAttribute('pointer-events', 'none');

  const scenes: Record<SceneId, SVGGElement> = { open: gOpen, spain: gSpain, france: gFrance, islands: gIslands, finale: gFinale };
  svg.append(defs, gOpen, gSpain, gFrance, gIslands, gFinale, gWipe, vignette);

  function renderOpen(u: number): void {
    for (const st of oStars) st.el.setAttribute('opacity', (0.25 + 0.75 * pulse(u, st.speed, st.phase)).toFixed(2));
    set(oGlow, { cy: lerp(1080, 960, easeOut(span(u, 0, 3))) });
    oRibbons.forEach((r, i) => set(r, { 'stroke-dashoffset': 1 - easeInOut(span(u, 0.15 + Math.floor(i / 2) * 0.12, 1.25 + Math.floor(i / 2) * 0.12)) }));
    show(oEyebrow, span(u, 0.1, 0.6));
    show(oHalo, span(u, 0.5, 1.6) * (0.75 + 0.25 * pulse(u, 2.4)));
    oDigits.forEach((g, i) => {
      const f = span(u, 0.3 + i * 0.14, 0.95 + i * 0.14);
      show(g, f > 0 ? 1 : 0);
      move(g, 0, lerp(-620, 0, backOut(f)));
    });
    const w = 640 * easeOut(span(u, 1.0, 1.6));
    set(oRule, { x: 800 - w / 2, width: w });
    oPhrases.forEach((g, i) => {
      const f = span(u, 1.5 + i * 0.45, 1.85 + i * 0.45);
      show(g, f);
      move(g, 0, lerp(34, 0, easeOut(f)));
    });
  }

  function renderSpain(u: number): void {
    // A slow push in on the whole picture, with each layer drifting at its own speed.
    const push = 1 + 0.06 * span(u, 0, 7);
    sArt.setAttribute('transform', `translate(${(800 * (1 - push)).toFixed(1)} ${(470 * (1 - push)).toFixed(1)}) scale(${push.toFixed(4)})`);
    const sunY = lerp(650, 290, easeOut(span(u, 0, 3.4)));
    set(sSun, { cy: sunY });
    set(sSunGlow, { cy: sunY, r: 430 + 26 * pulse(u, 1.6) });
    move(sRays, SUN_X, sunY, 1, u * 5);
    show(sRays, span(u, 0.8, 2.4));
    sClouds.forEach((c, i) => move(c, -u * (9 + i * 5), 0));
    move(sFar, 0, lerp(70, 0, easeOut(span(u, 0, 1.0))));
    move(sHills, 0, lerp(190, 0, easeOut(span(u, 0.1, 1.2))));
    sLamp.setAttribute('opacity', (u % 1.6 < 0.28 ? 1 : 0.15).toFixed(2));
    const lit = span(sunY, 470, 300);
    sGlitter.forEach((g, i) => show(g, lit * (0.25 + 0.6 * pulse(u, 5 + (i % 5), i * 1.7))));
    sWaves.forEach((w, i) => move(w, -((u * (36 + i * 22)) % 200), 0));
    move(sBoat, 560 + u * 16, 556 + 4 * Math.sin(u * 2.2), 1, 3 * Math.sin(u * 1.7));
    const tide = Math.sin(u * 1.5);
    move(sFoam, 0, 7 * tide);
    sFoam.setAttribute('opacity', (0.5 + 0.3 * pulse(u, 1.5)).toFixed(2));
    move(sWet, 0, 2 * tide);
    sParasols.forEach((p, i) => {
      const k = span(u, 1.3 + i * 0.16, 1.7 + i * 0.16);
      show(p.g, k > 0 ? 1 : 0);
      move(p.g, p.x, p.y, Math.max(0.01, backOut(k)) * 1.25);
    });
    for (const g of sGulls) {
      const x = -80 - g.lead + u * g.speed;
      g.el.setAttribute('transform', `translate(${x.toFixed(1)} ${(g.y + 10 * Math.sin(u * 1.3 + g.phase)).toFixed(1)}) scale(1.5 ${(0.55 + 0.9 * pulse(u, 9, g.phase)).toFixed(2)})`);
    }
    const k = span(u, 0.4, 0.9);
    show(sKicker, k);
    move(sKicker, lerp(-60, 0, easeOut(k)), 0);
    const tt = span(u, 0.55, 1.25);
    show(sTitle, tt);
    move(sTitle, lerp(-220, 0, easeOut(tt)), 0);
    const sb = span(u, 0.95, 1.5);
    show(sSub, sb);
    move(sSub, lerp(-80, 0, easeOut(sb)), 0);
    const starts = [2.0, 3.4, 4.8];
    sStamps.forEach((g, i) => {
      const a = starts[i];
      const b = starts[i + 1];
      const f = span(u, a, a + 0.32);
      show(g, f * (b === undefined ? 1 : 1 - span(u, b - 0.18, b)));
      move(g, 1150, 600, lerp(1.8, 1, easeOut(f)), -6);
    });
    move(sTicker, 0, lerp(100, 0, easeOut(span(u, 1.0, 1.5))));
    move(sTickerText, FILM_W - Math.max(0, u - 1.2) * 265, 0);
  }

  function renderFrance(u: number): void {
    const f = span(u, DRAW_FROM, DRAW_FROM + DRAW_FOR);
    set(fRoute, { 'stroke-dashoffset': fTotal * (1 - f) });
    set(fRouteGlow, { 'stroke-dashoffset': fTotal * (1 - f) });
    const head = pointAlong(fPts, f);
    const zin = easeInOut(span(u, 0, DRAW_FROM));
    const zout = easeInOut(span(u, 7.2, 8.4));
    const scale = lerp(lerp(1.5, 3.2, zin), 1.55, zout);
    const fx = lerp(lerp(MAP_W / 2, head.x, zin), MAP_W / 2, zout);
    const fy = lerp(lerp(MAP_H / 2, head.y, zin), MAP_H / 2, zout);
    fMap.setAttribute('transform', `translate(${(1080 - scale * fx).toFixed(1)} ${(450 - scale * fy).toFixed(1)}) scale(${scale.toFixed(3)})`);
    const grow = (3.2 / scale) ** 0.75;
    move(fHead, head.x, head.y, grow);
    show(fHead, f > 0 && f < 1 ? 1 : 0);
    const beat = (u * 1.1) % 1;
    set(fHeadRing, { r: lerp(3, 13, beat), opacity: 1 - beat });
    let reached = -1;
    fPins.forEach((g, i) => {
      const k = span(u, fReach[i], fReach[i] + 0.35);
      if (u >= fReach[i]) reached = i;
      show(g, k > 0 ? 1 : 0);
      move(g, fPts[i].x, fPts[i].y, Math.max(0.01, backOut(k)) * grow);
      const r = span(u, fReach[i], fReach[i] + 0.9);
      set(fRipples[i], { cx: fPts[i].x, cy: fPts[i].y, r: lerp(5, 17, easeOut(r)) * grow, opacity: r > 0 && r < 1 ? 1 - r : 0 });
    });
    if (reached !== fShown) {
      fShown = reached;
      const st = fStops[reached];
      fCount.textContent = st ? `STOP ${reached + 1} OF ${fStops.length}` : '';
      fName.textContent = st ? st.name.split(',')[0].toUpperCase() : '';
      fRegion.textContent = st ? st.region : '';
      fWater.textContent = st ? String(reached + 1) : '';
      fit(fName, 460);
    }
    const k = reached >= 0 ? span(u, fReach[reached], fReach[reached] + 0.3) : 0;
    show(fNameG, k);
    move(fNameG, lerp(8, 50, easeOut(k)), 552);
    show(fCount, k);
    show(fRegion, k);
    show(fWater, 0.09 * k);
    fDots.forEach((d, i) => d.setAttribute('class', i <= reached ? 'tf-dot is-on' : 'tf-dot'));
    move(fCompass, 1490, 790, 1, 7 * Math.sin(u * 1.3));
  }

  function renderIslands(u: number): void {
    const a = easeInOut(span(u, 1.0, iReach[1]));
    const b = easeInOut(span(u, 3.1, iReach[2]));
    const f = iFirst * a + (1 - iFirst) * b;
    const head = pointAlong(iPts, f);
    const done = iPts.slice(0, head.seg + 1);
    iLine.setAttribute('d', [...done, head].map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(''));
    // The wake trails a little way back along the leg the ferry is on.
    const from = iPts[head.seg];
    const back = Math.min(1, 9 / Math.max(0.01, Math.hypot(head.x - from.x, head.y - from.y)));
    iWake.setAttribute('d', `M${lerp(head.x, from.x, back).toFixed(2)} ${lerp(head.y, from.y, back).toFixed(2)}L${head.x.toFixed(2)} ${head.y.toFixed(2)}`);
    const sailing = (a > 0 && a < 1) || (b > 0 && b < 1);
    show(iWake, sailing ? 0.7 : 0);
    move(iBoat, head.x, head.y, 1.25, head.angle);
    show(iBoat, span(u, 0.6, 1.0));
    iPins.forEach((g, i) => {
      const k = span(u, iReach[i], iReach[i] + 0.4);
      show(g, k > 0 ? 1 : 0);
      move(g, iPts[i].x, iPts[i].y, Math.max(0.01, backOut(k)));
    });
    for (const ring of iRings) {
      const since = u - iReach[ring.stop];
      const beat = (((since * 0.55 + ring.k / 3) % 1) + 1) % 1;
      set(ring.el, { cx: iPts[ring.stop].x, cy: iPts[ring.stop].y, r: lerp(3.5, 19, beat), opacity: since > 0 ? (1 - beat) * 0.9 : 0 });
    }
    move(iBeam, light.x, light.y, 1, 150 + u * 70);
    show(iBeam, span(u, 0.3, 1.2));
    const scale = lerp(5.6, 6.6, span(u, 0, 6));
    const focus = project(-2.25, 49.08);
    iMap.setAttribute('transform', `translate(${(1080 - scale * focus.x).toFixed(1)} ${(470 - scale * focus.y).toFixed(1)}) scale(${scale.toFixed(3)})`);
    iWaves.forEach((w, i) => move(w, -((u * (30 + i * 14)) % 200), 0));
    for (const sp of iSparkles) sp.el.setAttribute('opacity', (0.5 * pulse(u, sp.speed, sp.phase) ** 3).toFixed(2));
    const k = span(u, 0.4, 0.9);
    show(iKicker, k);
    move(iKicker, lerp(-60, 0, easeOut(k)), 0);
    [iTitleA, iTitleB].forEach((g, i) => {
      const t = span(u, 0.5 + i * 0.18, 1.2 + i * 0.18);
      show(g, t);
      move(g, lerp(-240, 0, easeOut(t)), 0);
    });
    show(iSub, span(u, 1.2, 1.7));
    const n = span(u, iReach[2], iReach[2] + 0.4);
    show(iNote, n);
    move(iNote, 0, lerp(30, 0, easeOut(n)));
  }

  function renderFinale(u: number): void {
    pPanels.forEach((g, i) => move(g, i * panelW, lerp(FILM_H, 0, easeOut(span(u, 0.2 + i * 0.14, 0.9 + i * 0.14)))));
    const sweep = span(u, 1.0, 2.2);
    show(pSweep, sweep > 0 && sweep < 1 ? 1 : 0);
    pSweep.setAttribute('transform', `translate(${lerp(-400, FILM_W + 300, sweep).toFixed(0)} 0) skewX(-18)`);
    for (const c of pConfetti) {
      const since = u - 1.9 - c.delay;
      const y = -30 + since * c.fall;
      show(c.el, since > 0 && y < FILM_H + 30 ? 1 : 0);
      c.el.setAttribute('transform', `translate(${(c.x + c.sway * Math.sin(since * 2 + c.phase)).toFixed(1)} ${y.toFixed(1)}) rotate(${(since * c.spin).toFixed(0)}) scale(1 ${Math.cos(since * 5 + c.phase).toFixed(2)})`);
    }
    const band = 166 * easeOut(span(u, 1.6, 2.1));
    set(pBand, { y: 703 - band / 2, height: band });
    set(pBandTop, { y: 703 - band / 2 - 5 });
    show(pBandTop, band > 4 ? 1 : 0);
    show(pBrand, span(u, 1.9, 2.4));
    show(pCast, span(u, 2.4, 2.9));
    const c = span(u, 3.2, 3.6);
    show(pCallBar, c);
    show(pCall, c);
    move(pCall, 800, 855, lerp(1.25, 1, easeOut(c)) * (1 + 0.025 * Math.sin(Math.max(0, u - 3.6) * 5)));
  }

  function render(t: number): void {
    const now = sceneAt(t);
    for (const [id, g] of Object.entries(scenes)) g.setAttribute('visibility', id === now ? 'visible' : 'hidden');
    const u = t - sceneStart(now);
    if (now === 'open') renderOpen(u);
    else if (now === 'spain') renderSpain(u);
    else if (now === 'france') renderFrance(u);
    else if (now === 'islands') renderIslands(u);
    else renderFinale(u);

    const wipe = wipeAt(t);
    gWipe.setAttribute('visibility', wipe ? 'visible' : 'hidden');
    if (wipe) {
      gWipe.setAttribute('fill', wipeFill[wipe.cut] ?? NAVY);
      wipeBands.forEach((r, j) => {
        // Entering: bars slide in from the left as the phase runs -1 to 0. Leaving: they slide off to the right.
        const entering = wipe.phase < 0;
        const c = easeInOut(span((entering ? 1 + wipe.phase : wipe.phase) * 1.25 - j * 0.05, 0, 1));
        set(r, { x: entering ? -FILM_W + FILM_W * c : FILM_W * c });
      });
    }
  }

  return { svg, render };
}
