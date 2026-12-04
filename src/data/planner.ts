/**
 * Trip-planner table: which of the game's sights and food stops can be planned,
 * how they are grouped, and how the camera frames the food stops.
 * Names, notes and facts are not repeated here: they come from ./locations.ts
 * and ./restaurants.ts, so the planner and the game can never disagree.
 */
import type { CameraShot } from './types.ts';

export type PlaceKind = 'views' | 'beaches' | 'old-town' | 'art' | 'food';

export const placeKinds: Array<{ id: PlaceKind; label: string }> = [
  { id: 'views', label: 'Views' },
  { id: 'beaches', label: 'Beaches' },
  { id: 'old-town', label: 'Old town' },
  { id: 'art', label: 'Art & architecture' },
  { id: 'food', label: 'Food' },
];

export interface PlannerPlace {
  /** Planner id: a location id, or "bar-" plus a bar id. */
  id: string;
  from: 'locations' | 'bars';
  /** Id in the source table. */
  ref: string;
  kinds: PlaceKind[];
  /** The headline places: always labelled on the map and lit first in the opening film. */
  major?: boolean;
  /** Camera framing. Sights use their own postcard shot; food stops need one here. */
  shot?: CameraShot;
}

/**
 * A wide establishing shot: the camera stands `distance` from the target,
 * `elevation` degrees up, at `azimuth` degrees round from due north (the sea
 * side), positive towards the east.
 */
function hero(tx: number, ty: number, tz: number, distance: number, elevation: number, azimuth: number): CameraShot {
  const e = (elevation * Math.PI) / 180;
  const a = (azimuth * Math.PI) / 180;
  const flat = distance * Math.cos(e);
  const round = (n: number) => Math.round(n * 10) / 10;
  return {
    position: { x: round(tx + flat * Math.sin(a)), y: round(ty + distance * Math.sin(e)), z: round(tz - flat * Math.cos(a)) },
    target: { x: tx, y: ty, z: tz },
  };
}

/** Listed roughly west to east, the order of the opening flyover. */
export const plannerPlaces: PlannerPlace[] = [
  { id: 'igueldo-view', from: 'locations', ref: 'igueldo-view', major: true, kinds: ['views'] },
  { id: 'peine-del-viento', from: 'locations', ref: 'peine-del-viento', major: true, kinds: ['art'] },
  { id: 'miramar-gardens', from: 'locations', ref: 'miramar-gardens', kinds: ['views', 'art'], shot: hero(-51.9, 7.8, 9.5, 36, 36, 12) },
  { id: 'santa-clara', from: 'locations', ref: 'santa-clara', kinds: ['views'], shot: hero(-16, 5, -62, 40, 18, -30) },
  { id: 'la-concha-railing', from: 'locations', ref: 'la-concha-railing', major: true, kinds: ['beaches', 'views'] },
  { id: 'parte-vieja-lanes', from: 'locations', ref: 'parte-vieja-lanes', major: true, kinds: ['old-town', 'food'] },
  { id: 'basilica', from: 'locations', ref: 'basilica', kinds: ['old-town', 'art'] },
  { id: 'plaza-balconies', from: 'locations', ref: 'plaza-balconies', kinds: ['old-town', 'art'], shot: hero(78.5, 3, 8.5, 30, 50, 0) },
  {
    id: 'bar-gazta',
    from: 'bars',
    ref: 'gazta',
    kinds: ['food', 'old-town'],
    shot: { position: { x: 81.5, y: 9.5, z: 8.5 }, target: { x: 72.7, y: 2.4, z: 8.5 } },
  },
  {
    id: 'bar-bar-ttipi',
    from: 'bars',
    ref: 'bar-ttipi',
    kinds: ['food', 'old-town'],
    shot: { position: { x: 78.5, y: 9.5, z: 5.2 }, target: { x: 78.5, y: 2.4, z: 14.3 } },
  },
  {
    id: 'bar-gozo-gozo',
    from: 'bars',
    ref: 'gozo-gozo',
    kinds: ['food', 'old-town'],
    shot: { position: { x: 75.4, y: 9.5, z: 8.5 }, target: { x: 84.3, y: 2.4, z: 8.5 } },
  },
  { id: 'bretxa', from: 'locations', ref: 'bretxa', kinds: ['old-town', 'food'], shot: hero(88.5, 4, 18.5, 30, 35, 60) },
  { id: 'urgull-castle', from: 'locations', ref: 'urgull-castle', major: true, kinds: ['views'] },
  { id: 'kursaal', from: 'locations', ref: 'kursaal', major: true, kinds: ['art'], shot: hero(114, 5, -4, 36, 22, 40) },
  { id: 'zurriola', from: 'locations', ref: 'zurriola', kinds: ['beaches'], shot: hero(129, 1, -18, 40, 20, -50) },
];
