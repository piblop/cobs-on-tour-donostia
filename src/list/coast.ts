/**
 * The sketch map carried on south of the France page's map: the Landes coast,
 * the Basque coast and Cantabria, with the land behind them. Same projection
 * as ../france/geo.ts. A picture to plan against, not a chart.
 */
import { MAP_W, project, type LonLat } from '../france/geo.ts';

/** The whole atlas reaches down to La Rioja. */
export const ATLAS_SOUTH = 42.1;
export const ATLAS_W = MAP_W;
export const ATLAS_H = project(0, ATLAS_SOUTH).y;

/** From where the France sketch stops, down the Landes and west along the north coast of Spain. */
export const SOUTH_COAST: readonly LonLat[] = [
  [-1.28, 44.4], [-1.33, 44], [-1.4, 43.75], [-1.45, 43.65], [-1.5, 43.53], [-1.56, 43.49], [-1.62, 43.43], [-1.68, 43.39],
  [-1.79, 43.38], [-1.93, 43.33], [-2, 43.325], [-2.15, 43.29], [-2.21, 43.31], [-2.36, 43.3], [-2.5, 43.36], [-2.68, 43.4],
  [-2.76, 43.45], [-2.93, 43.43], [-3.02, 43.38], [-3.03, 43.33], [-3.12, 43.35], [-3.22, 43.4], [-3.43, 43.42], [-3.46, 43.46],
  [-3.6, 43.5], [-3.8, 43.48], [-4, 43.45], [-4.3, 43.39], [-4.6, 43.4], [-5.3, 43.55],
];

/** The land behind that coast, closed along the atlas's west, south and east edges. */
export const SOUTH_LAND: readonly LonLat[] = [...SOUTH_COAST, [-5.3, ATLAS_SOUTH], [0.4, ATLAS_SOUTH], [0.4, 44.4]];

/** Roughly where France meets Spain, for orientation. */
export const BORDER: readonly LonLat[] = [[-1.79, 43.37], [-1.62, 43.27], [-1.44, 43.1], [-0.75, 42.95], [0.4, 42.7]];

/** Cities that are not list entries themselves but hold several of them, named when the map is zoomed in. */
export const ATLAS_CITIES: ReadonlyArray<{ text: string; lon: number; lat: number }> = [
  { text: 'Donostia', lon: -1.985, lat: 43.322 },
  { text: 'Bilbao', lon: -2.934, lat: 43.263 },
  { text: 'Biarritz', lon: -1.558, lat: 43.481 },
  { text: 'Bayonne', lon: -1.474, lat: 43.491 },
];

export const ATLAS_LABELS: ReadonlyArray<{ text: string; lon: number; lat: number; kind: 'sea' | 'land' }> = [
  { text: 'English Channel', lon: -3.6, lat: 49.55, kind: 'sea' },
  { text: 'Bay of Biscay', lon: -3.7, lat: 45.3, kind: 'sea' },
  { text: 'France', lon: -0.55, lat: 46.9, kind: 'land' },
  { text: 'Spain', lon: -3.9, lat: 42.6, kind: 'land' },
  { text: 'Brittany', lon: -3.1, lat: 48.22, kind: 'land' },
];
