/** Pure helpers for the France trip page, kept apart from the DOM so they can be tested. */
import { franceStops, franceSuggestedDays, FRANCE_MAX_DAYS, type FrancePoi, type FranceStop } from '../data/france.ts';
import { kmBetween } from './geo.ts';
import type { Plan } from '../planner/plan.ts';

export const FRANCE_STORAGE_KEY = 'cobs-france-plan-v1';

export const poiById: ReadonlyMap<string, FrancePoi> = new Map(franceStops.flatMap((st) => st.pois.map((p) => [p.id, p] as const)));
export const stopOfPoi: ReadonlyMap<string, FranceStop> = new Map(franceStops.flatMap((st) => st.pois.map((p) => [p.id, st] as const)));
export const validPoiIds: ReadonlySet<string> = new Set(poiById.keys());

/** The first itinerary a new visitor sees. */
export function suggestedPlan(): Plan {
  return { version: 1, days: franceSuggestedDays.slice(0, FRANCE_MAX_DAYS).map((stops) => ({ stops: [...stops], note: '' })) };
}

/** The stops a day touches, in the order they first appear in that day. */
export function stopsOfDay(plan: Plan, day: number): FranceStop[] {
  const out: FranceStop[] = [];
  for (const id of plan.days[day]?.stops ?? []) {
    const st = stopOfPoi.get(id);
    if (st && !out.includes(st)) out.push(st);
  }
  return out;
}

/** "Day 3 · Vannes", or just "Day 3" for an empty day. */
export function dayTitle(plan: Plan, day: number): string {
  const names = stopsOfDay(plan, day).map((st) => st.name);
  return names.length > 0 ? `Day ${day + 1} · ${names.join(' and ')}` : `Day ${day + 1}`;
}

export interface Leg {
  from: FranceStop;
  to: FranceStop;
  /** Straight-line kilometres, rounded to the nearest 5. */
  km: number;
  ferry: boolean;
}

export function routeLegs(): Leg[] {
  return franceStops.slice(1).map((to, i) => {
    const from = franceStops[i];
    return { from, to, km: Math.round(kmBetween(from, to) / 5) * 5, ferry: Boolean(to.island) };
  });
}

/** How many of a stop's points of interest are in the plan. */
export function plannedIn(plan: Plan, stop: FranceStop): number {
  const planned = new Set(plan.days.flatMap((d) => d.stops));
  return stop.pois.filter((p) => planned.has(p.id)).length;
}
