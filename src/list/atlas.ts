/** Pure helpers for the list page: filtering, the shortlist, links and map boxes. */
import { project } from '../france/geo.ts';
import { highlights } from '../data/highlights.ts';
import { chapters, tripList, type ChapterId, type ListKind, type ListPlace } from '../data/tripList.ts';
import { ATLAS_H, ATLAS_W } from './coast.ts';

export const LIST_STORAGE_KEY = 'cobs-list-picks-v1';

export const placeById: ReadonlyMap<string, ListPlace> = new Map(tripList.map((p) => [p.id, p] as const));
const order = new Map(tripList.map((p, i) => [p.id, i] as const));

/** Keep only real place ids, once each, in list order. Everything stored or linked passes through here. */
export function cleanPicks(ids: readonly unknown[]): string[] {
  const seen = new Set<string>();
  for (const id of ids) if (typeof id === 'string' && placeById.has(id)) seen.add(id);
  return [...seen].sort((a, b) => order.get(a)! - order.get(b)!);
}

export function togglePick(picks: readonly string[], id: string): string[] {
  return picks.includes(id) ? picks.filter((p) => p !== id) : cleanPicks([...picks, id]);
}

export function parseStoredPicks(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? cleanPicks(data) : [];
  } catch {
    return [];
  }
}

export function encodePicks(picks: readonly string[]): string {
  return `#picks=${cleanPicks(picks).join('.')}`;
}

/** The shortlist in a "#picks=a.b.c" link, or null when the hash is not one. Untrusted: unknown ids are dropped. */
export function decodePicks(hash: string): string[] | null {
  const m = /^#picks=([a-z0-9.-]{0,2000})$/.exec(hash);
  return m ? cleanPicks(m[1].split('.')) : null;
}

/** The chapter in a "#chapter=..." link. Anything unknown is ignored. */
export function chapterFromHash(hash: string): ChapterId | null {
  const m = /^#chapter=([a-z-]{1,20})$/.exec(hash);
  return m ? (chapters.find((c) => c.id === m[1])?.id ?? null) : null;
}

export interface Filter {
  chapter: ChapterId | 'all';
  kind: ListKind | 'all';
  picksOnly: boolean;
  /** Only the places picked out as highlights. */
  starsOnly?: boolean;
  /** Free text typed into the search box: matched against name, town and tip. */
  query?: string;
}

/** Lower case, accents and punctuation dropped, so "saint emilion" finds "Saint-Émilion". */
export function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Every word of the query must appear somewhere in the place's name, town or tip. */
export function matchesQuery(p: ListPlace, query: string): boolean {
  const words = fold(query).split(' ').filter(Boolean);
  if (words.length === 0) return true;
  const hay = fold(`${p.name} ${p.near} ${p.tip ?? ''}`);
  return words.every((w) => hay.includes(w));
}

/** The places picked out as highlights, each with a photo. */
export const starIds: ReadonlySet<string> = new Set(highlights.map((x) => x.place));

/** The place in a "#place=..." link. Anything unknown is ignored. */
export function placeFromHash(hash: string): string | null {
  const m = /^#place=([a-z0-9-]{1,40})$/.exec(hash);
  return m && placeById.has(m[1]!) ? m[1]! : null;
}

export function filterPlaces(f: Filter, picks: readonly string[]): ListPlace[] {
  return tripList.filter((p) => (f.chapter === 'all' || p.chapter === f.chapter) && (f.kind === 'all' || p.kind === f.kind) && (!f.picksOnly || picks.includes(p.id)) && (!f.starsOnly || starIds.has(p.id)) && matchesQuery(p, f.query ?? ''));
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const FULL_BOX: Box = { x: 0, y: 0, w: ATLAS_W, h: ATLAS_H };

/** A map box around some places, padded, never smaller than `min` across, and kept inside the atlas. */
export function boxAround(places: readonly ListPlace[], min = 44, pad = 0.22): Box {
  const pts = places.flatMap((p) => (p.lat !== undefined && p.lon !== undefined ? [project(p.lon, p.lat)] : []));
  if (pts.length === 0) return FULL_BOX;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const w = Math.min(ATLAS_W, Math.max(min, (Math.max(...xs) - Math.min(...xs)) * (1 + 2 * pad)));
  const h = Math.min(ATLAS_H, Math.max(min, (Math.max(...ys) - Math.min(...ys)) * (1 + 2 * pad)));
  const x = Math.min(Math.max(0, cx - w / 2), ATLAS_W - w);
  const y = Math.min(Math.max(0, cy - h / 2), ATLAS_H - h);
  return { x, y, w, h };
}
