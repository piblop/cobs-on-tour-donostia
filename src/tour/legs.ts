/** Pure helpers for the advert page: what each leg shows, and which leg a link asks for. */
import { franceStops, type FranceStop } from '../data/france.ts';
import { locations } from '../data/locations.ts';
import { tourLegs, type LegId, type TourLeg } from '../data/tour.ts';

export interface Tile {
  id: string;
  title: string;
  sub: string;
  text: string;
  /** Things to see there, by name. */
  chips: string[];
}

export function stopsOf(leg: TourLeg): FranceStop[] {
  return leg.stops.flatMap((id) => franceStops.filter((st) => st.id === id));
}

export function tilesOf(leg: TourLeg): Tile[] {
  const sights = leg.sights.flatMap((id) => locations.filter((l) => l.id === id)).map((l) => ({ id: l.id, title: l.name, sub: 'In the game and the planner', text: l.fact.text, chips: [] }));
  const stops = stopsOf(leg).map((st) => ({ id: st.id, title: st.name, sub: st.region, text: st.fact.text, chips: st.pois.map((p) => p.name) }));
  return [...sights, ...stops];
}

export function legById(id: string): TourLeg | undefined {
  return tourLegs.find((l) => l.id === id);
}

/** The leg named in a "#leg=..." link. The hash is untrusted: anything unknown is ignored. */
export function legFromHash(hash: string): LegId | null {
  const m = /^#leg=([a-z]{1,12})$/.exec(hash);
  return m ? (legById(m[1])?.id ?? null) : null;
}
