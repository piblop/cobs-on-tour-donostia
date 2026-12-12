/**
 * Content validation. Runs in the dev server at startup, in `npm run validate`,
 * in unit tests and as a build step (see vite.config.ts).
 */
import { areas, locations } from './locations.ts';
import { crew, playerDefaultId } from './crew.ts';
import { foods } from './foods.ts';
import { bars } from './restaurants.ts';
import { wishes } from './wishes.ts';
import { banter } from './banter.ts';
import { placeKinds, plannerPlaces } from './planner.ts';
import { franceStops, franceSuggestedDays, FRANCE_MAX_DAYS } from './france.ts';
import { tourLegs } from './tour.ts';
import { chapters, tripList } from './tripList.ts';
import { highlights } from './highlights.ts';
import type { FactCheck } from './types.ts';

export interface ContentIssue {
  table: string;
  id: string;
  message: string;
}

/** Generous world rectangle every authored coordinate must sit inside. */
export const WORLD_BOUNDS = { minX: -170, maxX: 180, minZ: -110, maxZ: 90 } as const;

function inWorld(x: number, z: number): boolean {
  return (
    Number.isFinite(x) &&
    Number.isFinite(z) &&
    x >= WORLD_BOUNDS.minX &&
    x <= WORLD_BOUNDS.maxX &&
    z >= WORLD_BOUNDS.minZ &&
    z <= WORLD_BOUNDS.maxZ
  );
}

function checkUnique(table: string, ids: string[], issues: ContentIssue[]): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (!id || !/^[a-z0-9-]+$/.test(id)) issues.push({ table, id, message: 'id must be lowercase kebab-case' });
    if (seen.has(id)) issues.push({ table, id, message: 'duplicate id' });
    seen.add(id);
  }
}

function checkFact(table: string, id: string, fact: FactCheck, issues: ContentIssue[]): void {
  if (!fact.text.trim()) issues.push({ table, id, message: 'fact text is empty' });
  if (!fact.source.trim()) issues.push({ table, id, message: 'fact source is empty (use "unsourced")' });
  if (typeof fact.needsReview !== 'boolean') issues.push({ table, id, message: 'needsReview must be a boolean' });
}

export function validateContent(): ContentIssue[] {
  const issues: ContentIssue[] = [];

  checkUnique('areas', areas.map((a) => a.id), issues);
  for (const a of areas) {
    if (!a.name.trim()) issues.push({ table: 'areas', id: a.id, message: 'name is empty' });
    const b = a.bounds;
    if (!(b.minX < b.maxX && b.minZ < b.maxZ)) issues.push({ table: 'areas', id: a.id, message: 'bounds are inverted' });
    if (!inWorld(b.minX, b.minZ) || !inWorld(b.maxX, b.maxZ))
      issues.push({ table: 'areas', id: a.id, message: 'bounds outside the world' });
  }

  const areaIds = new Set(areas.map((a) => a.id));
  checkUnique('locations', locations.map((l) => l.id), issues);
  for (const l of locations) {
    const t = 'locations';
    if (!areaIds.has(l.area)) issues.push({ table: t, id: l.id, message: `unknown area "${l.area}"` });
    for (const [field, value] of [
      ['name', l.name],
      ['actionLabel', l.actionLabel],
      ['polaroidCaption', l.polaroidCaption],
    ] as const) {
      if (!value.trim()) issues.push({ table: t, id: l.id, message: `${field} is empty` });
    }
    if (!inWorld(l.position.x, l.position.z)) issues.push({ table: t, id: l.id, message: 'position outside the world' });
    if (!inWorld(l.shot.position.x, l.shot.position.z) || !inWorld(l.shot.target.x, l.shot.target.z))
      issues.push({ table: t, id: l.id, message: 'camera shot outside the world' });
    if (!(l.interactRadius > 0.5 && l.interactRadius < 8))
      issues.push({ table: t, id: l.id, message: 'interactRadius should be between 0.5 and 8' });
    checkFact(t, l.id, l.fact, issues);
  }

  checkUnique('crew', crew.map((c) => c.id), issues);
  if (crew.length !== 4) issues.push({ table: 'crew', id: '*', message: 'the crew must have exactly four friends' });
  if (!crew.some((c) => c.id === playerDefaultId))
    issues.push({ table: 'crew', id: playerDefaultId, message: 'default player is not in the crew' });
  for (const c of crew) {
    if (!c.name.trim() || /\s/.test(c.name.trim()))
      issues.push({ table: 'crew', id: c.id, message: 'use a first name only' });
    for (const [k, v] of Object.entries(c.colors)) {
      if (!/^#[0-9a-f]{6}$/i.test(v)) issues.push({ table: 'crew', id: c.id, message: `colour ${k} must be #rrggbb` });
    }
    if (c.catchphrases.length === 0) issues.push({ table: 'crew', id: c.id, message: 'needs at least one catchphrase' });
  }

  const crewIds = new Set(crew.map((c) => c.id));
  const barIds = new Set(bars.map((b) => b.id));
  const foodIds = new Set(foods.map((f) => f.id));

  checkUnique('foods', foods.map((f) => f.id), issues);
  for (const food of foods) {
    const t = 'foods';
    if (!barIds.has(food.barId)) issues.push({ table: t, id: food.id, message: `unknown bar "${food.barId}"` });
    if (!food.name.trim() || !food.description.trim()) issues.push({ table: t, id: food.id, message: 'name and description are required' });
    for (const id of crewIds) {
      if (!food.reactions[id]?.trim()) issues.push({ table: t, id: food.id, message: `missing reaction for ${id}` });
    }
    for (const [k, v] of Object.entries(food.colours)) {
      if (!/^#[0-9a-f]{6}$/i.test(v)) issues.push({ table: t, id: food.id, message: `colour ${k} must be #rrggbb` });
    }
    checkFact(t, food.id, food.fact, issues);
  }
  if (!foods.some((f) => f.alcoholFree && f.model === 'drink')) issues.push({ table: 'foods', id: '*', message: 'needs at least one alcohol-free drink' });

  checkUnique('bars', bars.map((b) => b.id), issues);
  for (const bar of bars) {
    if (!inWorld(bar.door.x, bar.door.z)) issues.push({ table: 'bars', id: bar.id, message: 'door outside the world' });
    if (bar.menu.length === 0) issues.push({ table: 'bars', id: bar.id, message: 'menu is empty' });
    for (const m of bar.menu) if (!foodIds.has(m)) issues.push({ table: 'bars', id: bar.id, message: `menu item "${m}" is not a food` });
  }

  checkUnique('wishes', wishes.map((w) => w.id), issues);
  for (const w of wishes) {
    if (!crewIds.has(w.friend)) issues.push({ table: 'wishes', id: w.id, message: `unknown friend "${w.friend}"` });
    if ('food' in w.done && !foodIds.has(w.done.food)) issues.push({ table: 'wishes', id: w.id, message: `unknown food "${w.done.food}"` });
    if ('memory' in w.done && !/^[a-z]+:[a-z0-9-]+$/.test(w.done.memory)) issues.push({ table: 'wishes', id: w.id, message: 'memory key must look like kind:id' });
  }
  for (const id of crewIds) {
    if (!wishes.some((w) => w.friend === id)) issues.push({ table: 'wishes', id, message: 'every friend needs at least one wish' });
  }

  checkUnique('banter', banter.map((l) => l.id), issues);
  for (const line of banter) {
    if (line.beats.length === 0) issues.push({ table: 'banter', id: line.id, message: 'needs at least one beat' });
    for (const b of line.beats) if (!b.text.trim()) issues.push({ table: 'banter', id: line.id, message: 'empty beat' });
    if (line.context === 'callback' && !line.requiresMemory) issues.push({ table: 'banter', id: line.id, message: 'callbacks need requiresMemory' });
  }

  // Trip planner: every entry points at real content, and food stops bring their own camera shot.
  checkUnique('planner', plannerPlaces.map((p) => p.id), issues);
  const kindIds = new Set<string>(placeKinds.map((k) => k.id));
  const locationIds = new Set(locations.map((l) => l.id));
  for (const p of plannerPlaces) {
    const t = 'planner';
    if (p.from === 'locations' && !locationIds.has(p.ref)) issues.push({ table: t, id: p.id, message: `unknown location "${p.ref}"` });
    if (p.from === 'bars' && !barIds.has(p.ref)) issues.push({ table: t, id: p.id, message: `unknown bar "${p.ref}"` });
    if (p.from === 'bars' && !p.shot) issues.push({ table: t, id: p.id, message: 'food stops need a camera shot' });
    if (p.kinds.length === 0) issues.push({ table: t, id: p.id, message: 'needs at least one kind' });
    for (const k of p.kinds) if (!kindIds.has(k)) issues.push({ table: t, id: p.id, message: `unknown kind "${k}"` });
    if (p.shot && (!inWorld(p.shot.position.x, p.shot.position.z) || !inWorld(p.shot.target.x, p.shot.target.z)))
      issues.push({ table: t, id: p.id, message: 'camera shot outside the world' });
  }
  for (const l of locations) {
    if (!plannerPlaces.some((p) => p.from === 'locations' && p.ref === l.id))
      issues.push({ table: 'planner', id: l.id, message: 'every discoverable location should be plannable' });
  }
  if (!plannerPlaces.some((p) => p.major)) issues.push({ table: 'planner', id: '*', message: 'mark at least one headline place' });

  // France trip page.
  const francePois = franceStops.flatMap((st) => st.pois);
  checkUnique('france', [...franceStops.map((st) => st.id), ...francePois.map((p) => p.id)], issues);
  for (const st of franceStops) {
    if (!st.name.trim() || !st.arrive.trim()) issues.push({ table: 'france', id: st.id, message: 'name or arrive is empty' });
    if (!(st.lat > 44 && st.lat < 50 && st.lon > -5.3 && st.lon < 0.4)) issues.push({ table: 'france', id: st.id, message: 'coordinates are off the map' });
    if (st.pois.length === 0) issues.push({ table: 'france', id: st.id, message: 'has no points of interest' });
    checkFact('france', st.id, st.fact, issues);
    for (const p of st.pois) {
      if (!p.name.trim()) issues.push({ table: 'france', id: p.id, message: 'name is empty' });
      checkFact('france', p.id, p.fact, issues);
    }
  }
  const francePoiIds = new Set(francePois.map((p) => p.id));
  const suggested = franceSuggestedDays.flat();
  if (franceSuggestedDays.length > FRANCE_MAX_DAYS) issues.push({ table: 'france', id: 'suggested', message: 'more days than the page allows' });
  if (new Set(suggested).size !== suggested.length) issues.push({ table: 'france', id: 'suggested', message: 'a point of interest is planned twice' });
  for (const id of suggested) if (!francePoiIds.has(id)) issues.push({ table: 'france', id: 'suggested', message: `unknown point of interest "${id}"` });

  // Advert page: every leg points at real content, and every France stop belongs to exactly one leg.
  checkUnique('tour', tourLegs.map((l) => l.id), issues);
  for (const l of tourLegs) {
    if (!l.name.trim() || !l.where.trim() || !l.pitch.trim()) issues.push({ table: 'tour', id: l.id, message: 'a text field is empty' });
    if (l.links.length === 0) issues.push({ table: 'tour', id: l.id, message: 'has nowhere to go next' });
    if (l.sights.length + l.stops.length === 0) issues.push({ table: 'tour', id: l.id, message: 'has nothing to show' });
    for (const id of l.sights) if (!locations.some((x) => x.id === id)) issues.push({ table: 'tour', id: l.id, message: `unknown location "${id}"` });
    for (const id of l.stops) if (!franceStops.some((x) => x.id === id)) issues.push({ table: 'tour', id: l.id, message: `unknown stop "${id}"` });
  }
  const tourStops = tourLegs.flatMap((l) => l.stops);
  for (const st of franceStops) {
    if (tourStops.filter((id) => id === st.id).length !== 1) issues.push({ table: 'tour', id: st.id, message: 'each France stop should be in exactly one leg' });
  }

  // The shared list: every place sits in a chapter, every chapter in exactly one leg, and pins stay on the atlas.
  checkUnique('tripList', tripList.map((p) => p.id), issues);
  checkUnique('tripList', chapters.map((c) => c.id), issues);
  for (const c of chapters) {
    if (tourLegs.filter((l) => l.chapters.includes(c.id)).length !== 1) issues.push({ table: 'tripList', id: c.id, message: 'each chapter should be in exactly one leg' });
    if (!tripList.some((p) => p.chapter === c.id)) issues.push({ table: 'tripList', id: c.id, message: 'chapter has no places' });
  }
  for (const p of tripList) {
    if (!/^[a-z0-9-]+$/.test(p.id)) issues.push({ table: 'tripList', id: p.id, message: 'ids are lower-case letters, digits and hyphens (they travel in share links)' });
    if (!p.name.trim() || !p.near.trim()) issues.push({ table: 'tripList', id: p.id, message: 'name or near is empty' });
    if (!chapters.some((c) => c.id === p.chapter)) issues.push({ table: 'tripList', id: p.id, message: `unknown chapter "${p.chapter}"` });
    if ((p.lat === undefined) !== (p.lon === undefined)) issues.push({ table: 'tripList', id: p.id, message: 'give both lat and lon, or neither' });
    if (p.lat !== undefined && p.lon !== undefined && !(p.lat > 42.1 && p.lat < 50 && p.lon > -5.3 && p.lon < 0.4)) issues.push({ table: 'tripList', id: p.id, message: 'coordinates are off the atlas' });
  }

  // Highlights: a real place on the map, and a photograph whose origin and licence are on record.
  checkUnique('highlights', highlights.map((x) => x.place), issues);
  if (new Set(highlights.map((x) => x.photo.file)).size !== highlights.length) issues.push({ table: 'highlights', id: 'photo', message: 'two highlights share a photo file' });
  for (const x of highlights) {
    const place = tripList.find((p) => p.id === x.place);
    if (!place) issues.push({ table: 'highlights', id: x.place, message: 'not a place on the list' });
    else if (place.lat === undefined) issues.push({ table: 'highlights', id: x.place, message: 'a highlight needs a pin on the map' });
    if (!x.line.trim() || !x.photo.shows.trim() || !x.photo.author.trim()) issues.push({ table: 'highlights', id: x.place, message: 'line, shows or author is empty' });
    if (!/^[a-z0-9-]+\.jpg$/.test(x.photo.file) || x.photo.file.endsWith('-s.jpg')) issues.push({ table: 'highlights', id: x.place, message: 'photo file should be a plain name.jpg' });
    if (!x.photo.source.startsWith('https://commons.wikimedia.org/wiki/File:')) issues.push({ table: 'highlights', id: x.place, message: 'photo source should be its Wikimedia Commons page' });
    if (!/^(CC0|Public domain|CC BY(-SA)? [1-4]\.0)$/.test(x.photo.licence)) issues.push({ table: 'highlights', id: x.place, message: `licence "${x.photo.licence}" is not one this site can reuse` });
    if (x.photo.licence.startsWith('CC BY') && !x.photo.licenceUrl.startsWith('https://creativecommons.org/licenses/')) issues.push({ table: 'highlights', id: x.place, message: 'a Creative Commons photo needs its licence link' });
    checkFact('highlights', x.place, { text: x.photo.shows, source: x.photo.source, needsReview: x.needsReview }, issues);
  }

  return issues;
}

export function formatIssues(issues: ContentIssue[]): string {
  return issues.map((i) => `  - [${i.table}] ${i.id}: ${i.message}`).join('\n');
}

/** Every player-visible real-world claim, for docs/FACT_CHECK.md. */
export function collectFacts(): Array<{ table: string; id: string; name: string; fact: FactCheck }> {
  return [
    ...locations.map((l) => ({ table: 'locations', id: l.id, name: l.name, fact: l.fact })),
    ...foods.map((f) => ({ table: 'foods', id: f.id, name: f.name, fact: f.fact })),
    ...franceStops.flatMap((st) => [
      { table: 'france', id: st.id, name: st.name, fact: st.fact },
      ...st.pois.map((p) => ({ table: 'france', id: p.id, name: p.name, fact: p.fact })),
    ]),
    ...highlights.map((x) => ({ table: 'highlights', id: x.place, name: tripList.find((p) => p.id === x.place)?.name ?? x.place, fact: { text: `Photograph: ${x.photo.shows}.`, source: x.photo.source, needsReview: x.needsReview } })),
  ];
}
