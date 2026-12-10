import { describe, expect, it } from 'vitest';
import { franceStops } from '../../src/data/france.ts';
import { LIST_PLACES, tourLegs } from '../../src/data/tour.ts';
import { legFromHash, stopsOf, tilesOf } from '../../src/tour/legs.ts';
import { backOut, clock, DURATION, easeInOut, easeOut, lengthsOf, pointAlong, sceneAt, SCENES, span, WIPE, wipeAt } from '../../src/tour/timeline.ts';

describe('tour legs', () => {
  it('covers every France stop once, in travelling order', () => {
    const ids = tourLegs.flatMap((l) => stopsOf(l).map((st) => st.id));
    expect(ids).toEqual(franceStops.map((st) => st.id));
  });

  it('adds up to the shared list: six food stops plus eleven places in France and the islands', () => {
    // Dinan is on the list as its historic centre, not as a town, so it is a stop here without a list entry of its own.
    const food = tourLegs.flatMap((l) => l.listed).length;
    const towns = franceStops.filter((st) => st.id !== 'dinan').length;
    const sights = franceStops.flatMap((st) => st.pois).filter((p) => p.onList).length;
    expect(food + towns + sights).toBe(LIST_PLACES);
  });

  it('gives every leg tiles with text', () => {
    for (const leg of tourLegs) {
      const tiles = tilesOf(leg);
      expect(tiles.length).toBeGreaterThan(0);
      for (const t of tiles) expect(t.title && t.text).toBeTruthy();
    }
  });

  it('reads a leg from a link and ignores anything else', () => {
    expect(legFromHash('#leg=france')).toBe('france');
    expect(legFromHash('#leg=islands')).toBe('islands');
    expect(legFromHash('#leg=atlantis')).toBeNull();
    expect(legFromHash('#leg=<script>')).toBeNull();
    expect(legFromHash('#plan=abc')).toBeNull();
    expect(legFromHash('')).toBeNull();
  });
});

describe('film timeline', () => {
  it('has scenes that join end to end across the whole film', () => {
    expect(SCENES[0].from).toBe(0);
    for (let i = 1; i < SCENES.length; i++) expect(SCENES[i].from).toBe(SCENES[i - 1].to);
    expect(SCENES[SCENES.length - 1].to).toBe(DURATION);
  });

  it('finds the scene for a time', () => {
    expect(sceneAt(0)).toBe('open');
    expect(sceneAt(5)).toBe('spain');
    expect(sceneAt(12)).toBe('france');
    expect(sceneAt(20)).toBe('islands');
    expect(sceneAt(DURATION)).toBe('finale');
    expect(sceneAt(999)).toBe('finale');
  });

  it('covers the frame exactly at each cut', () => {
    const cut = SCENES[2].from;
    expect(wipeAt(cut)).toEqual({ cut: 1, phase: 0 });
    expect(wipeAt(cut - WIPE / 2)!.phase).toBeCloseTo(-0.5);
    expect(wipeAt(cut + WIPE / 2)!.phase).toBeCloseTo(0.5);
    expect(wipeAt(cut + WIPE * 2)).toBeNull();
    expect(wipeAt(0)).toBeNull();
  });

  it('eases from 0 to 1', () => {
    for (const ease of [easeOut, easeInOut, backOut]) {
      expect(ease(0)).toBeCloseTo(0);
      expect(ease(1)).toBeCloseTo(1);
    }
    expect(span(5, 4, 8)).toBe(0.25);
    expect(span(1, 4, 8)).toBe(0);
    expect(span(9, 4, 8)).toBe(1);
  });

  it('walks along a polyline by distance', () => {
    const pts = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 30 }];
    expect(lengthsOf(pts)).toEqual([0, 10, 40]);
    expect(pointAlong(pts, 0.125)).toMatchObject({ x: 5, y: 0, seg: 0, angle: 0 });
    expect(pointAlong(pts, 0.625)).toMatchObject({ x: 10, y: 15, seg: 1, angle: 90 });
    expect(pointAlong(pts, 2)).toMatchObject({ x: 10, y: 30, seg: 1 });
  });

  it('formats the readout', () => {
    expect(clock(0)).toBe('0:00');
    expect(clock(7.9)).toBe('0:07');
    expect(clock(DURATION)).toBe('0:31');
  });
});
