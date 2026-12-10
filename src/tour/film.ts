/**
 * The advert film: 31 seconds, five scenes, drawn as one SVG.
 * Every frame is a pure function of time (see ./timeline.ts), set through
 * SVG attributes only, so it can be paused, scrubbed and replayed, and it
 * needs no inline styles. The map is the France page's own sketch.
 */
import { crew } from '../data/crew.ts';
import { LIST_PLACES, tourLegs } from '../data/tour.ts';
import { ISLANDS, MAINLAND, MAP_H, MAP_W, pathOf, project, RIVERS } from '../france/geo.ts';
import { s } from '../planner/dom.ts';
import { legById, stopsOf } from './legs.ts';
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

function text(str: string, x: number, y: number, cls: string, extra: Attrs = {}): SVGTextElement {
  const t = s('text', { x, y, class: cls, ...extra });
  t.textContent = str;
  return t;
}

/** Text that slides and scales, wrapped in a group so its own x and y stay put. */
function mover(child: SVGElement): SVGGElement {
  return s('g', {}, child);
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

/** The sketch stops at its east and south edges; the film looks past them, so the land carries on. */
function mapLand(): SVGElement[] {
  const east = project(0.4, 49.33);
  const south = project(-1.28, 44.4);
  return [
    s('rect', { x: east.x - 1, y: -1400, width: 1400, height: MAP_H + 2800, class: 'tf-landfill' }),
    s('rect', { x: south.x, y: south.y - 1, width: 1400, height: 1400, class: 'tf-landfill' }),
    s('path', { d: pathOf(MAINLAND, true), class: 'tf-land' }),
    ...ISLANDS.map((i) => s('path', { d: pathOf(i.shape, true), class: 'tf-land' })),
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
  const full = (cls: string): SVGRectElement => s('rect', { x: 0, y: 0, width: FILM_W, height: FILM_H, class: cls });

  // --- Scene: cold open ---------------------------------------------------------------------
  const oEyebrow = text('COBS ON TOUR', 800, 240, 'tf-eyebrow', { 'text-anchor': 'middle' });
  const oDigits = [...'2027'].map((d, i) => mover(text(d, 800 + (i - 1.5) * 190, 560, 'tf-year', { 'text-anchor': 'middle' })));
  const oRule = s('rect', { x: 800, y: 612, width: 0, height: 8, class: 'tf-gold' });
  const oPhrases = ['FOUR FRIENDS', 'THREE COASTS', 'ONE TRIP'].map((p, i) => mover(text(p, 800 + (i - 1) * 410, 716, 'tf-phrase', { 'text-anchor': 'middle' })));
  const gOpen = s('g', {}, full('tf-navy'), oEyebrow, ...oDigits, oRule, ...oPhrases);

  // --- Scene: Spain -------------------------------------------------------------------------
  const spain = leg('spain');
  const sSun = s('circle', { cx: 1330, cy: 620, r: 74, class: 'tf-sun' });
  const sHills = s(
    'g',
    {},
    s('path', { d: 'M-20 470Q140 238 330 322Q430 366 480 470Z', class: 'tf-hill' }),
    s('path', { d: 'M1150 470Q1290 292 1440 336Q1560 372 1620 430L1620 470Z', class: 'tf-hill' }),
    s('path', { d: 'M742 470Q820 404 906 470Z', class: 'tf-hill' }),
    s('rect', { x: 812, y: 398, width: 12, height: 34, class: 'tf-paper' }),
  );
  const sWaves = [520, 580, 650].map((y) => s('path', { d: wavePath(y), class: 'tf-wave' }));
  const sKicker = mover(text(`${spain.number} · SPAIN · BASQUE COUNTRY`, 90, 130, 'tf-kicker tf-ink'));
  const sTitle = mover(text('DONOSTIA', 84, 330, 'tf-title tf-ink', { textLength: 760, lengthAdjust: 'spacingAndGlyphs' }));
  const sSub = mover(text('SAN SEBASTIÁN', 92, 412, 'tf-sub tf-ink'));
  const stampWords = ['PINTXOS', 'LA CONCHA', `${spain.listed.length} BARS ON THE LIST`];
  const sStamps = stampWords.map((w) => mover(text(w, 0, 0, 'tf-stamp', w.length > 10 ? { 'text-anchor': 'middle', textLength: 800, lengthAdjust: 'spacingAndGlyphs' } : { 'text-anchor': 'middle' })));
  const tickerLine = `${spain.listed.join('  ·  ')}  ·  `.toUpperCase();
  const sTickerText = mover(text(tickerLine + tickerLine, 0, 866, 'tf-ticker'));
  const sTicker = s('g', {}, s('rect', { x: 0, y: 812, width: FILM_W, height: 88, class: 'tf-navy' }), sTickerText);
  const gSpain = s(
    'g',
    {},
    full('tf-sky'),
    sSun,
    sHills,
    s('rect', { x: 0, y: 470, width: FILM_W, height: 430, class: 'tf-sea' }),
    ...sWaves,
    s('path', { d: 'M0 640Q800 880 1600 640L1600 900L0 900Z', class: 'tf-sand' }),
    s('path', { d: 'M0 676Q800 916 1600 676', class: 'tf-rail' }),
    sKicker,
    sTitle,
    sSub,
    ...sStamps,
    sTicker,
  );

  // --- Scene: France ------------------------------------------------------------------------
  const france = leg('france');
  const fStops = stopsOf(france);
  const fPts: Pt[] = fStops.map((st) => project(st.lon, st.lat));
  const fLens = lengthsOf(fPts);
  const fTotal = fLens[fLens.length - 1];
  const DRAW_FROM = 0.9;
  const DRAW_FOR = 6.1;
  const fReach = fLens.map((l) => DRAW_FROM + (l / fTotal) * DRAW_FOR);
  const fRoute = s('path', { d: fPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(''), class: 'tf-route', 'stroke-dasharray': fTotal.toFixed(1) });
  const labelLeft = new Set(['dinan', 'saint-malo', 'le-palais']);
  const fPins = fStops.map((st, i) => {
    const left = labelLeft.has(st.id);
    const g = s(
      'g',
      {},
      s('circle', { r: 6, class: 'tf-pin' }),
      text(String(i + 1), 0, 2.6, 'tf-pin-num', { 'text-anchor': 'middle' }),
      text(st.name.split(',')[0], left ? -9 : 9, st.id === 'saint-malo' ? -3 : st.id === 'dinan' ? 7 : 3, 'tf-pin-name', { 'text-anchor': left ? 'end' : 'start' }),
    );
    return g;
  });
  const fMap = s('g', {}, s('rect', { x: -1200, y: -1200, width: MAP_W + 2400, height: MAP_H + 2400, class: 'tf-map-sea' }), ...mapLand(), fRoute, ...fPins);
  const fKicker = text(`${france.number} · FRANCE · ${fStops.length} STOPS`, 50, 130, 'tf-kicker tf-accent');
  const fTitle = text('FRANCE', 42, 318, 'tf-title tf-ink', { textLength: 470, lengthAdjust: 'spacingAndGlyphs' });
  const fCount = text('', 50, 462, 'tf-count tf-accent');
  const fName = text('', 0, 0, 'tf-stopname tf-ink');
  const fNameG = mover(fName);
  const fRegion = text('', 50, 604, 'tf-region tf-ink');
  const fDots = fStops.map((_, i) => s('rect', { x: 50 + i * 44, y: 680, width: 30, height: 30, class: 'tf-dot' }));
  const gFrance = s('g', {}, full('tf-paper'), fMap, s('rect', { x: 0, y: 0, width: 560, height: FILM_H, class: 'tf-sand' }), s('rect', { x: 560, y: 0, width: 8, height: FILM_H, class: 'tf-inkfill' }), fKicker, fTitle, fCount, fNameG, fRegion, ...fDots);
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
  const iBoat = s('path', { d: 'M-3.4 -1.7L2 -1.7L4.2 0L2 1.7L-3.4 1.7Z', class: 'tf-boat' });
  const iPins = iStops.map((st, i) =>
    s('g', {}, s('circle', { r: i === 0 ? 2.2 : 3.2, class: i === 0 ? 'tf-pin-port' : 'tf-pin-isle' }), text(st.name.toUpperCase(), i === 2 ? -6 : 6, 1.8, 'tf-isle-name', { 'text-anchor': i === 2 ? 'end' : 'start' })),
  );
  const iMap = s('g', {}, ...mapLand(), iLine, ...iPins, iBoat);
  const iWaves = [250, 430, 610, 760].map((y) => s('path', { d: wavePath(y), class: 'tf-wave tf-wave-deep' }));
  const iKicker = mover(text(`${islands.number} · CHANNEL ISLANDS · BY FERRY`, 90, 130, 'tf-kicker tf-goldtext'));
  const iTitleA = mover(text('CHANNEL', 84, 330, 'tf-title tf-papertext', { textLength: 600, lengthAdjust: 'spacingAndGlyphs' }));
  const iTitleB = mover(text('ISLANDS', 84, 520, 'tf-title tf-papertext', { textLength: 600, lengthAdjust: 'spacingAndGlyphs' }));
  const iSub = text('JERSEY, THEN GUERNSEY', 90, 600, 'tf-sub tf-papertext');
  const iNote = s('g', {}, s('rect', { x: 0, y: 756, width: 980, height: 82, class: 'tf-navy' }), text('OUTSIDE THE EU. PACK THE PASSPORTS.', 90, 814, 'tf-phrase tf-goldtext'));
  const gIslands = s('g', {}, full('tf-deep'), ...iWaves, iMap, iKicker, iTitleA, iTitleB, iSub, iNote);

  // --- Scene: finale ------------------------------------------------------------------------
  const panelW = FILM_W / tourLegs.length;
  const pPanels = tourLegs.map((l) => {
    const words = l.name.toUpperCase().split(' ');
    const names = words.map((w, n) => text(w, 40, 340 + n * 118, 'tf-panel-name'));
    const below = 340 + (words.length - 1) * 118;
    return s(
      'g',
      {},
      s('rect', { x: 0, y: 0, width: panelW + 1, height: FILM_H, class: `tf-leg-${l.id}` }),
      text(l.number, 40, 200, 'tf-panel-num'),
      ...names,
      text(l.tally, 40, below + 70, 'tf-panel-tally'),
      text(l.where, 40, below + 114, 'tf-panel-where'),
    );
  });
  const cast = ['huw', 'romy', 'annette', 'paulo'].flatMap((id) => crew.filter((c) => c.id === id).map((c) => c.name.toUpperCase()));
  const pBand = s('rect', { x: 0, y: 640, width: FILM_W, height: 0, class: 'tf-navy' });
  const pBrand = text('COBS ON TOUR 2027', 800, 712, 'tf-brand', { 'text-anchor': 'middle' });
  const pCast = text(cast.join('  ·  '), 800, 762, 'tf-cast', { 'text-anchor': 'middle' });
  const pCallText = text(`${LIST_PLACES} PLACES ON THE LIST. PICK YOUR COAST.`, 0, 0, 'tf-call', { 'text-anchor': 'middle' });
  const pCall = mover(pCallText);
  const pCallBar = s('rect', { x: 0, y: 800, width: FILM_W, height: 76, class: 'tf-gold' });
  const gFinale = s('g', {}, full('tf-navy'), ...pPanels, pBand, pBrand, pCast, pCallBar, pCall);

  // --- Striped wipes between scenes ---------------------------------------------------------
  const BANDS = 6;
  const wipeBands = Array.from({ length: BANDS }, (_, j) => s('rect', { x: -FILM_W, y: j * (FILM_H / BANDS) - 1, width: FILM_W, height: FILM_H / BANDS + 2 }));
  const gWipe = s('g', {}, ...wipeBands);
  const wipeClass = ['tf-leg-spain', 'tf-leg-france', 'tf-leg-islands', 'tf-navy'];

  const scenes: Record<SceneId, SVGGElement> = { open: gOpen, spain: gSpain, france: gFrance, islands: gIslands, finale: gFinale };
  svg.append(gOpen, gSpain, gFrance, gIslands, gFinale, gWipe);

  function renderOpen(u: number): void {
    show(oEyebrow, span(u, 0.1, 0.6));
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
    set(sSun, { cy: lerp(640, 290, easeOut(span(u, 0, 3.2))) });
    move(sHills, 0, lerp(170, 0, easeOut(span(u, 0.1, 1.1))));
    sWaves.forEach((w, i) => move(w, -((u * (36 + i * 22)) % 200), 0));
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
    const head = pointAlong(fPts, f);
    const zin = easeInOut(span(u, 0, DRAW_FROM));
    const zout = easeInOut(span(u, 7.2, 8.4));
    const scale = lerp(lerp(1.5, 3.2, zin), 1.55, zout);
    const fx = lerp(lerp(MAP_W / 2, head.x, zin), MAP_W / 2, zout);
    const fy = lerp(lerp(MAP_H / 2, head.y, zin), MAP_H / 2, zout);
    fMap.setAttribute('transform', `translate(${(1080 - scale * fx).toFixed(1)} ${(450 - scale * fy).toFixed(1)}) scale(${scale.toFixed(3)})`);
    let reached = -1;
    fPins.forEach((g, i) => {
      const k = span(u, fReach[i], fReach[i] + 0.35);
      if (u >= fReach[i]) reached = i;
      show(g, k > 0 ? 1 : 0);
      move(g, fPts[i].x, fPts[i].y, Math.max(0.01, backOut(k)) * (3.2 / scale) ** 0.75);
    });
    if (reached !== fShown) {
      fShown = reached;
      const st = fStops[reached];
      fCount.textContent = st ? `STOP ${reached + 1} OF ${fStops.length}` : '';
      fName.textContent = st ? st.name.split(',')[0].toUpperCase() : '';
      fRegion.textContent = st ? st.region : '';
      fit(fName, 460);
    }
    const k = reached >= 0 ? span(u, fReach[reached], fReach[reached] + 0.3) : 0;
    show(fNameG, k);
    move(fNameG, lerp(8, 50, easeOut(k)), 552);
    show(fCount, k);
    show(fRegion, k);
    fDots.forEach((d, i) => d.setAttribute('class', i <= reached ? 'tf-dot is-on' : 'tf-dot'));
  }

  function renderIslands(u: number): void {
    const a = easeInOut(span(u, 1.0, iReach[1]));
    const b = easeInOut(span(u, 3.1, iReach[2]));
    const f = iFirst * a + (1 - iFirst) * b;
    const head = pointAlong(iPts, f);
    const done = iPts.slice(0, head.seg + 1);
    iLine.setAttribute('d', [...done, head].map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(''));
    move(iBoat, head.x, head.y, 1, head.angle);
    show(iBoat, span(u, 0.6, 1.0));
    iPins.forEach((g, i) => {
      const k = span(u, iReach[i], iReach[i] + 0.4);
      show(g, k > 0 ? 1 : 0);
      move(g, iPts[i].x, iPts[i].y, Math.max(0.01, backOut(k)));
    });
    const scale = lerp(5.6, 6.6, span(u, 0, 6));
    const focus = project(-2.25, 49.08);
    iMap.setAttribute('transform', `translate(${(1080 - scale * focus.x).toFixed(1)} ${(470 - scale * focus.y).toFixed(1)}) scale(${scale.toFixed(3)})`);
    iWaves.forEach((w, i) => move(w, -((u * (30 + i * 14)) % 200), 0));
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
    const band = 166 * easeOut(span(u, 1.6, 2.1));
    set(pBand, { y: 703 - band / 2, height: band });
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
      gWipe.setAttribute('class', wipeClass[wipe.cut] ?? 'tf-navy');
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
