/**
 * The advert film's clock: scene times, easing and a little path geometry.
 * Pure functions of time, so any frame can be drawn, scrubbed to and tested.
 */

export const DURATION = 31;

export type SceneId = 'open' | 'spain' | 'france' | 'islands' | 'finale';

export const SCENES: ReadonlyArray<{ id: SceneId; from: number; to: number }> = [
  { id: 'open', from: 0, to: 3.6 },
  { id: 'spain', from: 3.6, to: 10.6 },
  { id: 'france', from: 10.6, to: 19.2 },
  { id: 'islands', from: 19.2, to: 25.2 },
  { id: 'finale', from: 25.2, to: DURATION },
];

/** Half the length of a striped wipe: it covers the frame, the scene changes, it clears. */
export const WIPE = 0.42;

export function sceneAt(t: number): SceneId {
  for (const sc of SCENES) if (t < sc.to) return sc.id;
  return 'finale';
}

export function sceneStart(id: SceneId): number {
  return SCENES.find((sc) => sc.id === id)!.from;
}

export const clamp01 = (n: number): number => (n < 0 ? 0 : n > 1 ? 1 : n);
export const lerp = (a: number, b: number, f: number): number => a + (b - a) * f;
/** How far t is through [a, b], clamped to 0..1. */
export const span = (t: number, a: number, b: number): number => clamp01((t - a) / (b - a));
export const easeOut = (f: number): number => 1 - (1 - f) ** 3;
export const easeInOut = (f: number): number => (f < 0.5 ? 4 * f ** 3 : 1 - (-2 * f + 2) ** 3 / 2);
/** Overshoots a little, then settles: for things that pop. */
export function backOut(f: number): number {
  const c = 1.9;
  return 1 + (c + 1) * (f - 1) ** 3 + c * (f - 1) ** 2;
}

/**
 * The wipe near time t, if any: which cut it belongs to and its phase,
 * from -1 (bars about to enter) through 0 (frame covered) to 1 (bars gone).
 */
export function wipeAt(t: number): { cut: number; phase: number } | null {
  for (let i = 1; i < SCENES.length; i++) {
    const at = SCENES[i].from;
    if (t > at - WIPE && t < at + WIPE) return { cut: i - 1, phase: (t - at) / WIPE };
  }
  return null;
}

export interface Pt {
  x: number;
  y: number;
}

/** Distance along a polyline at each of its points. */
export function lengthsOf(points: readonly Pt[]): number[] {
  const out = [0];
  for (let i = 1; i < points.length; i++) out.push(out[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  return out;
}

/** The point a fraction f of the way along a polyline, the segment it is on and its heading in degrees. */
export function pointAlong(points: readonly Pt[], f: number): Pt & { seg: number; angle: number } {
  const lens = lengthsOf(points);
  const total = lens[lens.length - 1];
  const d = clamp01(f) * total;
  let seg = 0;
  while (seg < points.length - 2 && lens[seg + 1] < d) seg++;
  const a = points[seg];
  const b = points[seg + 1];
  const segLen = lens[seg + 1] - lens[seg];
  const k = segLen > 0 ? (d - lens[seg]) / segLen : 0;
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), seg, angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI };
}

/** "0:07" for the film's time readout. */
export function clock(t: number): string {
  const s = Math.max(0, Math.floor(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
