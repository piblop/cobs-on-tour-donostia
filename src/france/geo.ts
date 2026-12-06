/**
 * A hand-drawn sketch of the west coast of France and the Channel Islands,
 * as longitude and latitude points, plus the small amount of geometry the
 * page needs. It is a picture to plan against, not a chart to navigate by.
 */

export type LonLat = readonly [lon: number, lat: number];

export const MAP_W = 387;
export const MAP_H = 560;
const WEST = -5.3;
const NORTH = 50;
/** One degree of longitude is about 0.68 of a degree of latitude at this latitude. */
const X_PER_DEG = 67.9;
const Y_PER_DEG = 100;

export function project(lon: number, lat: number): { x: number; y: number } {
  return { x: (lon - WEST) * X_PER_DEG, y: (NORTH - lat) * Y_PER_DEG };
}

export function pathOf(points: readonly LonLat[], close: boolean): string {
  const d = points
    .map(([lon, lat], i) => {
      const p = project(lon, lat);
      return `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    })
    .join('');
  return close ? `${d}Z` : d;
}

/** Straight-line distance in kilometres. */
export function kmBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(s)));
}

/** The mainland, from Normandy round Brittany and down to the Gironde, closed along the map's east and south edges. */
export const MAINLAND: readonly LonLat[] = [
  [0.4, 49.33], [-0.25, 49.29], [-0.75, 49.35], [-1.12, 49.38], [-1.18, 49.33], [-1.28, 49.5], [-1.26, 49.67], [-1.33, 49.7],
  [-1.62, 49.65], [-1.85, 49.72], [-1.94, 49.72], [-1.84, 49.55], [-1.78, 49.38], [-1.62, 49.22], [-1.57, 49], [-1.6, 48.84],
  [-1.5, 48.74], [-1.4, 48.65], [-1.52, 48.615], [-1.75, 48.61], [-1.85, 48.65], [-1.84, 48.71], [-1.98, 48.68], [-2.03, 48.65],
  [-2.15, 48.63], [-2.32, 48.68], [-2.45, 48.63], [-2.68, 48.53], [-2.78, 48.58], [-2.95, 48.77], [-3.08, 48.87], [-3.3, 48.84],
  [-3.52, 48.83], [-3.62, 48.68], [-3.85, 48.63], [-3.9, 48.72], [-4.05, 48.71], [-4.35, 48.66], [-4.6, 48.6], [-4.77, 48.5],
  [-4.78, 48.36], [-4.55, 48.34], [-4.35, 48.4], [-4.3, 48.33], [-4.5, 48.3], [-4.62, 48.28], [-4.55, 48.18], [-4.3, 48.18],
  [-4.3, 48.1], [-4.5, 48.06], [-4.73, 48.04], [-4.55, 47.98], [-4.38, 47.82], [-4.22, 47.8], [-4.1, 47.87], [-3.9, 47.85],
  [-3.6, 47.77], [-3.38, 47.7], [-3.2, 47.64], [-3.13, 47.58], [-3.14, 47.48], [-3.1, 47.48], [-3.08, 47.58], [-2.95, 47.56],
  [-2.93, 47.55], [-2.85, 47.62], [-2.76, 47.64], [-2.72, 47.58], [-2.8, 47.52], [-2.9, 47.53], [-2.85, 47.49], [-2.6, 47.5],
  [-2.48, 47.48], [-2.45, 47.4], [-2.55, 47.3], [-2.42, 47.26], [-2.2, 47.27], [-2.05, 47.29], [-2.15, 47.2], [-2.17, 47.13],
  [-2.05, 47.1], [-2, 46.98], [-2.12, 46.85], [-1.95, 46.7], [-1.8, 46.49], [-1.5, 46.35], [-1.25, 46.28], [-1.12, 46.3],
  [-1.15, 46.15], [-1.07, 46.05], [-1.1, 45.92], [-0.98, 45.85], [-1.1, 45.78], [-1.23, 45.7], [-1.05, 45.62], [-0.8, 45.4],
  [-0.68, 45.15], [-0.6, 45.02], [-0.66, 45.1], [-0.8, 45.28], [-1.06, 45.57], [-1.16, 45.45], [-1.2, 45], [-1.25, 44.7],
  [-1.1, 44.66], [-1.15, 44.6], [-1.26, 44.6], [-1.28, 44.4], [0.4, 44.4],
];

export const ISLANDS: ReadonlyArray<{ name: string; shape: readonly LonLat[] }> = [
  { name: 'Jersey', shape: [[-2.25, 49.25], [-2.2, 49.26], [-2.08, 49.26], [-2.02, 49.22], [-2.03, 49.17], [-2.1, 49.17], [-2.17, 49.18], [-2.24, 49.18]] },
  { name: 'Guernsey', shape: [[-2.67, 49.45], [-2.6, 49.51], [-2.51, 49.5], [-2.53, 49.43], [-2.6, 49.42]] },
  { name: 'Sark', shape: [[-2.38, 49.45], [-2.34, 49.45], [-2.34, 49.41], [-2.38, 49.41]] },
  { name: 'Alderney', shape: [[-2.24, 49.72], [-2.17, 49.73], [-2.16, 49.71], [-2.22, 49.7]] },
  { name: 'Belle-Île', shape: [[-3.25, 47.39], [-3.15, 47.37], [-3.07, 47.32], [-3.08, 47.29], [-3.17, 47.29], [-3.24, 47.33]] },
  { name: 'Île de Ré', shape: [[-1.56, 46.25], [-1.45, 46.23], [-1.28, 46.17], [-1.3, 46.15], [-1.45, 46.19], [-1.55, 46.21]] },
  { name: 'Île d’Oléron', shape: [[-1.4, 46.04], [-1.3, 45.99], [-1.2, 45.85], [-1.25, 45.81], [-1.38, 45.95]] },
  { name: 'Noirmoutier', shape: [[-2.3, 47.03], [-2.22, 47.02], [-2.15, 46.9], [-2.2, 46.9]] },
  { name: 'Ouessant', shape: [[-5.13, 48.47], [-5.05, 48.48], [-5.04, 48.45], [-5.1, 48.44]] },
];

export const RIVERS: ReadonlyArray<readonly LonLat[]> = [
  [[-0.6, 45.02], [-0.55, 44.92], [-0.57, 44.84], [-0.45, 44.7], [-0.25, 44.58], [0.4, 44.45]],
  [[-2.05, 47.29], [-1.55, 47.21], [-0.9, 47.38], [-0.1, 47.3], [0.4, 47.35]],
  [[-2.03, 48.64], [-2.01, 48.54], [-2.04, 48.45]],
];

/** Words on the map that are not stops, for orientation only. */
export const MAP_LABELS: ReadonlyArray<{ text: string; lon: number; lat: number; kind: 'sea' | 'land' | 'town' }> = [
  { text: 'English Channel', lon: -3.6, lat: 49.55, kind: 'sea' },
  { text: 'Bay of Biscay', lon: -3.6, lat: 46.2, kind: 'sea' },
  { text: 'Brittany', lon: -3.1, lat: 48.22, kind: 'land' },
  { text: 'Normandy', lon: -0.55, lat: 48.95, kind: 'land' },
  { text: 'Nantes', lon: -1.55, lat: 47.22, kind: 'town' },
  { text: 'Brest', lon: -4.49, lat: 48.39, kind: 'town' },
  { text: 'Quiberon', lon: -3.12, lat: 47.49, kind: 'town' },
  { text: 'Rennes', lon: -1.68, lat: 48.11, kind: 'town' },
];
