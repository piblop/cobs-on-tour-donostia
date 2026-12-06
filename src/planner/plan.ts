/**
 * Trip plan logic: pure functions over an immutable plan, plus parsing of
 * saved plans, which are treated as untrusted data.
 */

export const MIN_DAYS = 1;
export const MAX_DAYS = 7;
export const DEFAULT_DAYS = 3;
export const NOTE_MAX = 280;
export const STORAGE_KEY = 'cobs-planner-plan-v1';

export interface DayPlan {
  /** Location ids, in visiting order. */
  stops: string[];
  note: string;
}

export interface Plan {
  version: 1;
  days: DayPlan[];
}

function clampDays(n: number, max: number = MAX_DAYS): number {
  if (!Number.isFinite(n)) return DEFAULT_DAYS;
  return Math.min(max, Math.max(MIN_DAYS, Math.round(n)));
}

export function emptyPlan(dayCount: number = DEFAULT_DAYS, maxDays: number = MAX_DAYS): Plan {
  return { version: 1, days: Array.from({ length: clampDays(dayCount, maxDays) }, () => ({ stops: [], note: '' })) };
}

/** Which day (0-based) a place is planned on, or -1. */
export function dayOf(plan: Plan, id: string): number {
  return plan.days.findIndex((d) => d.stops.includes(id));
}

export function stopCount(plan: Plan): number {
  return plan.days.reduce((n, d) => n + d.stops.length, 0);
}

function mapDays(plan: Plan, fn: (d: DayPlan, i: number) => DayPlan): Plan {
  return { version: 1, days: plan.days.map(fn) };
}

/** Remove a place from wherever it is planned. */
export function removeStop(plan: Plan, id: string): Plan {
  return mapDays(plan, (d) => (d.stops.includes(id) ? { ...d, stops: d.stops.filter((s) => s !== id) } : d));
}

/** Add a place to the end of a day. A place is only ever planned once, so it moves if already planned. */
export function addStop(plan: Plan, day: number, id: string): Plan {
  if (!Number.isInteger(day) || day < 0 || day >= plan.days.length) return plan;
  if (plan.days[day].stops[plan.days[day].stops.length - 1] === id) return plan;
  const without = removeStop(plan, id);
  return mapDays(without, (d, i) => (i === day ? { ...d, stops: [...d.stops, id] } : d));
}

/** Move a stop one step earlier (-1) or later (1) within its day. */
export function moveStop(plan: Plan, id: string, dir: 1 | -1): Plan {
  const day = dayOf(plan, id);
  if (day < 0) return plan;
  const stops = [...plan.days[day].stops];
  const from = stops.indexOf(id);
  const to = from + dir;
  if (to < 0 || to >= stops.length) return plan;
  [stops[from], stops[to]] = [stops[to], stops[from]];
  return mapDays(plan, (d, i) => (i === day ? { ...d, stops } : d));
}

export function setNote(plan: Plan, day: number, note: string): Plan {
  if (!Number.isInteger(day) || day < 0 || day >= plan.days.length) return plan;
  return mapDays(plan, (d, i) => (i === day ? { ...d, note: note.slice(0, NOTE_MAX) } : d));
}

/**
 * Change the trip length. Shortening never loses anything: stops and notes
 * from the removed days are appended to the last remaining day.
 */
export function setDayCount(plan: Plan, count: number, maxDays: number = MAX_DAYS): Plan {
  const n = clampDays(count, maxDays);
  if (n === plan.days.length) return plan;
  if (n > plan.days.length) {
    const extra = Array.from({ length: n - plan.days.length }, () => ({ stops: [] as string[], note: '' }));
    return { version: 1, days: [...plan.days, ...extra] };
  }
  const kept = plan.days.slice(0, n).map((d) => ({ ...d, stops: [...d.stops] }));
  const last = kept[n - 1];
  for (const d of plan.days.slice(n)) {
    last.stops.push(...d.stops);
    if (d.note.trim()) last.note = (last.note.trim() ? `${last.note.trim()} ${d.note.trim()}` : d.note.trim()).slice(0, NOTE_MAX);
  }
  return { version: 1, days: kept };
}

/**
 * Rebuild a plan from stored data. Anything unexpected is dropped: unknown
 * place ids, duplicates, wrong types, oversized notes, extra days.
 */
export function parsePlan(raw: unknown, validIds: ReadonlySet<string>, maxDays: number = MAX_DAYS): Plan {
  if (typeof raw !== 'object' || raw === null) return emptyPlan();
  const rawDays = (raw as { days?: unknown }).days;
  if (!Array.isArray(rawDays) || rawDays.length < MIN_DAYS) return emptyPlan();
  const seen = new Set<string>();
  const days: DayPlan[] = rawDays.slice(0, maxDays).map((d: unknown) => {
    const stops: string[] = [];
    let note = '';
    if (typeof d === 'object' && d !== null) {
      const o = d as { stops?: unknown; note?: unknown };
      if (Array.isArray(o.stops)) {
        for (const s of o.stops) {
          if (typeof s === 'string' && validIds.has(s) && !seen.has(s)) {
            seen.add(s);
            stops.push(s);
          }
        }
      }
      if (typeof o.note === 'string') note = o.note.slice(0, NOTE_MAX);
    }
    return { stops, note };
  });
  return { version: 1, days };
}

/** Parse a stored JSON string; a broken or missing save gives a fresh plan. */
export function parseStoredPlan(text: string | null, validIds: ReadonlySet<string>, maxDays: number = MAX_DAYS): Plan {
  if (!text) return emptyPlan();
  try {
    return parsePlan(JSON.parse(text), validIds, maxDays);
  } catch {
    return emptyPlan();
  }
}

/** Pack a plan into a URL-safe string for a share link. */
export function encodePlan(plan: Plan): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ days: plan.days.map((d) => ({ stops: d.stops, note: d.note })) }));
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Read a plan back out of a location hash such as "#plan=abc". Share links are untrusted, so the result is sanitised. */
export function decodePlan(hash: string, validIds: ReadonlySet<string>, maxDays: number = MAX_DAYS): Plan | null {
  const m = /plan=([A-Za-z0-9_-]{1,6000})/.exec(hash);
  if (!m) return null;
  try {
    const bin = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const raw: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof raw !== 'object' || raw === null || !Array.isArray((raw as { days?: unknown }).days)) return null;
    return parsePlan(raw, validIds, maxDays);
  } catch {
    return null;
  }
}
