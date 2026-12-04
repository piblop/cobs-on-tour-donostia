import { describe, expect, it } from 'vitest';
import { plannerPlaces } from '../../src/data/planner.ts';
import { resolvePlaces } from '../../src/planner/places.ts';
import {
  MAX_DAYS,
  NOTE_MAX,
  addStop,
  dayOf,
  emptyPlan,
  moveStop,
  parsePlan,
  parseStoredPlan,
  planToText,
  removeStop,
  setDayCount,
  setNote,
  stopCount,
} from '../../src/planner/plan.ts';

const ids = new Set(['a', 'b', 'c', 'd']);

describe('trip plan', () => {
  it('starts empty with three days', () => {
    const p = emptyPlan();
    expect(p.days).toHaveLength(3);
    expect(stopCount(p)).toBe(0);
  });

  it('adds, orders and removes stops without mutating the old plan', () => {
    const p0 = emptyPlan();
    const p1 = addStop(addStop(addStop(p0, 0, 'a'), 0, 'b'), 0, 'c');
    expect(stopCount(p0)).toBe(0);
    expect(p1.days[0].stops).toEqual(['a', 'b', 'c']);
    expect(moveStop(p1, 'c', -1).days[0].stops).toEqual(['a', 'c', 'b']);
    expect(moveStop(p1, 'a', -1)).toBe(p1);
    expect(moveStop(p1, 'c', 1)).toBe(p1);
    expect(removeStop(p1, 'b').days[0].stops).toEqual(['a', 'c']);
  });

  it('plans a place on one day only: adding it elsewhere moves it', () => {
    const p = addStop(addStop(emptyPlan(), 0, 'a'), 2, 'a');
    expect(dayOf(p, 'a')).toBe(2);
    expect(stopCount(p)).toBe(1);
    expect(addStop(p, 9, 'b')).toBe(p);
  });

  it('never loses stops or notes when the trip gets shorter', () => {
    let p = emptyPlan(4);
    p = addStop(p, 0, 'a');
    p = addStop(p, 2, 'b');
    p = addStop(p, 3, 'c');
    p = setNote(p, 3, 'book the boat');
    const shorter = setDayCount(p, 2);
    expect(shorter.days).toHaveLength(2);
    expect(shorter.days[0].stops).toEqual(['a']);
    expect(shorter.days[1].stops).toEqual(['b', 'c']);
    expect(shorter.days[1].note).toBe('book the boat');
    expect(setDayCount(p, 99).days).toHaveLength(MAX_DAYS);
    expect(setDayCount(p, 0).days).toHaveLength(1);
  });

  it('caps notes', () => {
    expect(setNote(emptyPlan(), 0, 'x'.repeat(NOTE_MAX + 50)).days[0].note).toHaveLength(NOTE_MAX);
  });

  it('treats saved plans as untrusted', () => {
    expect(parsePlan(null, ids)).toEqual(emptyPlan());
    expect(parsePlan({ days: 'nope' }, ids)).toEqual(emptyPlan());
    expect(parseStoredPlan('{not json', ids)).toEqual(emptyPlan());
    const p = parsePlan(
      {
        days: [
          { stops: ['a', 'zzz', 'a', 7, 'b'], note: 'n'.repeat(999) },
          { stops: ['b', 'c'], note: 5 },
          'junk',
          ...Array.from({ length: 20 }, () => ({ stops: ['d'] })),
        ],
      },
      ids,
    );
    expect(p.days).toHaveLength(MAX_DAYS);
    expect(p.days[0].stops).toEqual(['a', 'b']);
    expect(p.days[0].note).toHaveLength(NOTE_MAX);
    expect(p.days[1]).toEqual({ stops: ['c'], note: '' });
    expect(p.days[2]).toEqual({ stops: [], note: '' });
    expect(stopCount(p)).toBe(4);
  });

  it('round-trips through JSON', () => {
    const p = setNote(addStop(addStop(emptyPlan(2), 1, 'd'), 0, 'a'), 1, 'late lunch');
    expect(parseStoredPlan(JSON.stringify(p), ids)).toEqual(p);
  });

  it('writes a readable text version', () => {
    const p = setNote(addStop(addStop(emptyPlan(2), 0, 'a'), 0, 'b'), 0, 'early start');
    const text = planToText(p, (id) => id.toUpperCase());
    expect(text).toContain('Day 1\n  1. A\n  2. B\n  Notes: early start');
    expect(text).toContain('Day 2\n  (nothing planned yet)');
  });
});

describe('planner places', () => {
  it('resolve every table entry to something the planner can show', () => {
    const places = resolvePlaces();
    expect(places).toHaveLength(plannerPlaces.length);
    for (const p of places) {
      expect(p.name, p.id).not.toBe('');
      expect(p.text, p.id).not.toBe('');
      expect(p.idea, p.id).not.toBe('');
      expect(p.kinds.length, p.id).toBeGreaterThan(0);
      // The camera must stand back from what it looks at.
      const d = Math.hypot(p.shot.position.x - p.shot.target.x, p.shot.position.y - p.shot.target.y, p.shot.position.z - p.shot.target.z);
      expect(d, p.id).toBeGreaterThan(3);
    }
    expect(places.filter((p) => p.major).length).toBeGreaterThanOrEqual(4);
    // Made-up bars always say what inspired them.
    for (const p of places.filter((x) => x.id.startsWith('bar-'))) expect(p.inspiredBy, p.id).toBeTruthy();
  });
});
