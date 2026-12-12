/**
 * The advert page for the whole 2027 trip: three legs, in travelling order.
 * Nothing factual is written here. Sights and stops are looked up in
 * ./locations.ts and ./france.ts by id, so their notes keep their sources.
 */
import { tripList, type ChapterId } from './tripList.ts';

export type LegId = 'spain' | 'france' | 'islands';

export interface TourLink {
  label: string;
  /** Path from the site root, with no leading slash: '' is the game. */
  page: 'play/' | 'planner/' | 'france/' | 'list/';
  /** Opens the list page on this chapter. */
  chapter?: ChapterId;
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
  /** Ids in ./locations.ts. */
  sights: string[];
  /** Ids of stops in ./france.ts. */
  stops: string[];
  /** The chapters of ./tripList.ts that make up this leg. */
  chapters: ChapterId[];
  links: TourLink[];
}

export const tourLegs: TourLeg[] = [
  {
    id: 'spain',
    number: '01',
    name: 'Spain',
    where: 'Donostia, Bilbao and La Rioja',
    pitch: 'Start with pintxos in Donostia, then follow the Basque coast to Bilbao and turn inland for the wine towns of La Rioja.',
    sights: ['la-concha-railing', 'parte-vieja-lanes', 'igueldo-view', 'peine-del-viento', 'urgull-castle', 'kursaal'],
    stops: [],
    chapters: ['basque-spain', 'rioja'],
    links: [
      { label: 'See them on the map', page: 'list/', chapter: 'basque-spain' },
      { label: 'Play the game', page: 'play/' },
      { label: 'Plan Donostia', page: 'planner/' },
    ],
  },
  {
    id: 'france',
    number: '02',
    name: 'France',
    where: 'Biarritz to Mont Saint-Michel',
    pitch: 'Markets and cheese in the French Basque Country, surf towns in the Landes, then seven stops from Bordeaux up the Atlantic coast and round Brittany.',
    sights: [],
    stops: ['bordeaux', 'la-rochelle', 'vannes', 'le-palais', 'dinan', 'saint-malo', 'mont-saint-michel'],
    chapters: ['basque-france', 'atlantic'],
    links: [
      { label: 'See them on the map', page: 'list/', chapter: 'basque-france' },
      { label: 'Plan the France days', page: 'france/' },
    ],
  },
  {
    id: 'islands',
    number: '03',
    name: 'Channel Islands',
    where: 'Jersey and Guernsey',
    pitch: 'Two islands by ferry to finish: Jersey first, then Guernsey.',
    sights: [],
    stops: ['jersey', 'guernsey'],
    chapters: ['islands'],
    links: [
      { label: 'See them on the map', page: 'list/', chapter: 'islands' },
      { label: 'Plan the island days', page: 'france/' },
    ],
  },
];

/** How many places are on the shared list the trip is built from. */
export const LIST_PLACES = tripList.length;
