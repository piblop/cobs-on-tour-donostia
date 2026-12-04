/** Resolves the planner table against the game's content tables into what the UI shows. */
import { areas, locations } from '../data/locations.ts';
import { bars } from '../data/restaurants.ts';
import { foods } from '../data/foods.ts';
import { plannerPlaces, type PlaceKind } from '../data/planner.ts';
import type { CameraShot } from '../data/types.ts';

export interface Place {
  id: string;
  name: string;
  areaName: string;
  /** One-line flavour under the name. */
  tagline: string;
  kinds: PlaceKind[];
  major: boolean;
  /** Ground position in world units. */
  position: { x: number; z: number };
  shot: CameraShot;
  /** Something to do there, in the imperative. */
  idea: string;
  /** Main descriptive text. */
  text: string;
  /** Present for made-up bars: the real places that inspired them. */
  inspiredBy?: string;
  /** Dishes to look for, for food stops. */
  menu: string[];
}

export function resolvePlaces(): Place[] {
  const out: Place[] = [];
  for (const p of plannerPlaces) {
    if (p.from === 'locations') {
      const loc = locations.find((l) => l.id === p.ref);
      if (!loc) continue;
      const area = areas.find((a) => a.id === loc.area);
      out.push({
        id: p.id,
        name: loc.name,
        areaName: area?.name ?? '',
        tagline: area?.subtitle ?? '',
        kinds: p.kinds,
        major: p.major === true,
        position: loc.position,
        shot: p.shot ?? loc.shot,
        idea: loc.actionLabel,
        text: loc.fact.text,
        menu: [],
      });
    } else {
      const bar = bars.find((b) => b.id === p.ref);
      if (!bar || !p.shot) continue;
      out.push({
        id: p.id,
        name: bar.name,
        areaName: 'Parte Vieja',
        tagline: 'a pintxos stop in the old town',
        kinds: p.kinds,
        major: p.major === true,
        position: bar.door,
        shot: p.shot,
        idea: bar.actionLabel,
        text: bar.blurb,
        inspiredBy: bar.inspiredBy,
        menu: bar.menu.map((id) => foods.find((f) => f.id === id)?.name).filter((n): n is string => Boolean(n)),
      });
    }
  }
  return out;
}
