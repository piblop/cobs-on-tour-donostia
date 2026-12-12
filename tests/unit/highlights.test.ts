import { existsSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { highlights } from '../../src/data/highlights.ts';
import { chapters, tripList } from '../../src/data/tripList.ts';
import { filterPlaces, placeFromHash, starIds } from '../../src/list/atlas.ts';

const dir = fileURLToPath(new URL('../../src/assets/highlights/', import.meta.url));

describe('highlights', () => {
  it('has a bundled photograph and a small copy for every highlight, and no strays', () => {
    const expected = highlights.flatMap((x) => [x.photo.file, x.photo.file.replace(/\.jpg$/, '-s.jpg')]).sort();
    for (const f of expected) expect(existsSync(dir + f), f).toBe(true);
    expect(readdirSync(dir).sort()).toEqual(expected);
  });

  it('keeps photographs small enough to load one at a time', () => {
    for (const x of highlights) {
      expect(statSync(dir + x.photo.file).size, x.photo.file).toBeLessThan(260_000);
      expect(statSync(dir + x.photo.file.replace(/\.jpg$/, '-s.jpg')).size, x.photo.file).toBeLessThan(40_000);
    }
  });

  it('credits every photograph with an author, a licence and its source page', () => {
    for (const x of highlights) {
      expect(x.photo.author.length).toBeGreaterThan(0);
      expect(x.photo.licence).toMatch(/^(CC0|Public domain|CC BY(-SA)? [1-4]\.0)$/);
      expect(x.photo.source).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      expect(x.needsReview).toBe(true);
    }
  });

  it('picks highlights from every chapter', () => {
    const covered = new Set(highlights.map((x) => tripList.find((p) => p.id === x.place)!.chapter));
    expect([...covered].sort()).toEqual(chapters.map((c) => c.id).sort());
  });

  it('filters the list down to the highlights', () => {
    const stars = filterPlaces({ chapter: 'all', kind: 'all', picksOnly: false, starsOnly: true }, []);
    expect(stars.map((p) => p.id).sort()).toEqual([...starIds].sort());
    expect(filterPlaces({ chapter: 'islands', kind: 'all', picksOnly: false, starsOnly: true }, []).every((p) => p.chapter === 'islands')).toBe(true);
  });

  it('reads a place from a link and ignores anything else', () => {
    expect(placeFromHash('#place=jersey')).toBe('jersey');
    expect(placeFromHash('#place=nowhere')).toBeNull();
    expect(placeFromHash('#place=<script>')).toBeNull();
    expect(placeFromHash('#chapter=islands')).toBeNull();
  });
});
