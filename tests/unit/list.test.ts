import { describe, expect, it } from 'vitest';
import { chapters, tripList } from '../../src/data/tripList.ts';
import { boxAround, chapterFromHash, fold, matchesQuery, placeById, cleanPicks, decodePicks, encodePicks, filterPlaces, FULL_BOX, parseStoredPicks, togglePick } from '../../src/list/atlas.ts';
import { ATLAS_H, ATLAS_W } from '../../src/list/coast.ts';

describe('the shared list', () => {
  it('puts every place in a known chapter', () => {
    const ids = new Set(chapters.map((c) => c.id));
    for (const p of tripList) expect(ids.has(p.chapter)).toBe(true);
    expect(new Set(tripList.map((p) => p.id)).size).toBe(tripList.length);
  });

  it('filters by chapter, type and shortlist together', () => {
    const all = filterPlaces({ chapter: 'all', kind: 'all', picksOnly: false }, []);
    expect(all).toHaveLength(tripList.length);
    const islands = filterPlaces({ chapter: 'islands', kind: 'all', picksOnly: false }, []);
    expect(islands.map((p) => p.id)).toEqual(['jersey', 'guernsey']);
    const wine = filterPlaces({ chapter: 'rioja', kind: 'drink', picksOnly: false }, []);
    expect(wine.map((p) => p.id)).toEqual(['muga']);
    expect(filterPlaces({ chapter: 'all', kind: 'all', picksOnly: true }, ['jersey', 'muga']).map((p) => p.id)).toEqual(['muga', 'jersey']);
    expect(filterPlaces({ chapter: 'islands', kind: 'eat', picksOnly: false }, [])).toEqual([]);
  });
});

describe('shortlist', () => {
  it('adds and removes, keeping list order', () => {
    let picks = togglePick([], 'jersey');
    picks = togglePick(picks, 'bar-nestor');
    expect(picks).toEqual(['bar-nestor', 'jersey']);
    expect(togglePick(picks, 'jersey')).toEqual(['bar-nestor']);
  });

  it('drops anything that is not a place', () => {
    expect(cleanPicks(['jersey', 'jersey', 'atlantis', 7, null, '<img>'])).toEqual(['jersey']);
  });

  it('survives a round trip through a link', () => {
    const picks = ['ganbara', 'haro', 'guernsey'];
    expect(decodePicks(encodePicks(picks))).toEqual(picks);
    expect(decodePicks('#picks=')).toEqual([]);
    expect(decodePicks('#picks=jersey.nowhere.<script>')).toBeNull();
    expect(decodePicks('#picks=jersey.nowhere')).toEqual(['jersey']);
    expect(decodePicks('#chapter=rioja')).toBeNull();
  });

  it('reads stored picks as untrusted data', () => {
    expect(parseStoredPicks(null)).toEqual([]);
    expect(parseStoredPicks('not json')).toEqual([]);
    expect(parseStoredPicks('{"a":1}')).toEqual([]);
    expect(parseStoredPicks('["haro",42,"x"]')).toEqual(['haro']);
  });

  it('reads a chapter from a link and ignores anything else', () => {
    expect(chapterFromHash('#chapter=basque-france')).toBe('basque-france');
    expect(chapterFromHash('#chapter=mars')).toBeNull();
    expect(chapterFromHash('#picks=jersey')).toBeNull();
  });
});

describe('map boxes', () => {
  it('stays inside the atlas and never gets too small', () => {
    for (const c of chapters) {
      const b = boxAround(tripList.filter((p) => p.chapter === c.id));
      expect(b.w).toBeGreaterThanOrEqual(44);
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w).toBeLessThanOrEqual(ATLAS_W + 1e-6);
      expect(b.y + b.h).toBeLessThanOrEqual(ATLAS_H + 1e-6);
    }
  });

  it('falls back to the whole atlas when nothing has a pin', () => {
    expect(boxAround([])).toEqual(FULL_BOX);
    expect(boxAround(tripList.filter((p) => p.lat === undefined))).toEqual(FULL_BOX);
  });
});

describe('search', () => {
  it('ignores case, accents and punctuation', () => {
    expect(fold('  Saint-Émilion ')).toBe('saint emilion');
    expect(filterPlaces({ chapter: 'all', kind: 'all', picksOnly: false, query: 'saint emilion' }, []).map((p) => p.id)).toEqual(['saint-emilion']);
    expect(filterPlaces({ chapter: 'all', kind: 'all', picksOnly: false, query: 'VINA' }, []).map((p) => p.id)).toEqual(['la-vina']);
  });

  it('looks in the town and the tip, and needs every word', () => {
    expect(matchesQuery(placeById.get('antonio')!, 'tortilla donostia')).toBe(true);
    expect(matchesQuery(placeById.get('antonio')!, 'tortilla bilbao')).toBe(false);
    expect(matchesQuery(placeById.get('antonio')!, '   ')).toBe(true);
  });

  it('works together with the other filters', () => {
    const found = filterPlaces({ chapter: 'rioja', kind: 'all', picksOnly: false, query: 'haro' }, []);
    expect(found.map((p) => p.id)).toEqual(['haro', 'muga']);
    expect(filterPlaces({ chapter: 'islands', kind: 'all', picksOnly: false, query: 'haro' }, [])).toEqual([]);
  });
});
