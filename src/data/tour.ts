/**
 * The advert page for the whole 2027 trip: three legs, in travelling order.
 * Nothing factual is written here. Sights and stops are looked up in
 * ./locations.ts and ./france.ts by id, so their notes keep their sources.
 */

export type LegId = 'spain' | 'france' | 'islands';

export interface TourLink {
  label: string;
  /** Path from the site root, with no leading slash: '' is the game. */
  page: '' | 'planner/' | 'france/';
}

export interface TourLeg {
  id: LegId;
  number: string;
  /** Short name, set large in the film. */
  name: string;
  /** Where it is, in a few words. */
  where: string;
  /** One line about the plan for this leg. It describes the trip, not the world. */
  pitch: string;
  /** What the film's last frame counts for this leg. */
  tally: string;
  /** Ids in ./locations.ts. */
  sights: string[];
  /** Ids of stops in ./france.ts. */
  stops: string[];
  /** Food stops, named as they appear on the shared list. */
  listed: string[];
  links: TourLink[];
}

export const tourLegs: TourLeg[] = [
  {
    id: 'spain',
    number: '01',
    name: 'Spain',
    where: 'Donostia / San Sebastián',
    pitch: 'Start with pintxos: six bars and grills from the list, and a bay to walk them off beside.',
    tally: '6 bars and grills',
    sights: ['la-concha-railing', 'parte-vieja-lanes', 'igueldo-view', 'peine-del-viento', 'urgull-castle', 'kursaal'],
    stops: [],
    listed: ['Bar Nestor', 'Borda Berri', 'Gandarias', 'La Espiga', 'Antonio taberna', 'Casa Julián'],
    links: [
      { label: 'Play the game', page: '' },
      { label: 'Plan Donostia', page: 'planner/' },
    ],
  },
  {
    id: 'france',
    number: '02',
    name: 'France',
    where: 'Bordeaux to Mont Saint-Michel',
    pitch: 'Seven stops up the Atlantic coast and round Brittany, with one short hop out to Belle-Île.',
    tally: '7 stops',
    sights: [],
    stops: ['bordeaux', 'la-rochelle', 'vannes', 'le-palais', 'dinan', 'saint-malo', 'mont-saint-michel'],
    listed: [],
    links: [{ label: 'Plan the France days', page: 'france/' }],
  },
  {
    id: 'islands',
    number: '03',
    name: 'Channel Islands',
    where: 'Jersey and Guernsey',
    pitch: 'Two islands by ferry to finish: Jersey first, then Guernsey.',
    tally: '2 islands',
    sights: [],
    stops: ['jersey', 'guernsey'],
    listed: [],
    links: [{ label: 'Plan the island days', page: 'france/' }],
  },
];

/** How many places are on the shared list the trip is built from. */
export const LIST_PLACES = 17;
