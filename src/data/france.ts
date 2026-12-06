/**
 * Content for the France and Channel Islands trip page.
 * The stops come from a shared list of key destinations; the points of
 * interest were added around them. Every claim is flagged for human review.
 */
import type { FactCheck } from './types.ts';

export type PoiKind = 'sight' | 'walk' | 'museum' | 'beach' | 'trip';

export interface FrancePoi {
  id: string;
  name: string;
  kind: PoiKind;
  /** True when the place itself was on the shared list. */
  onList?: boolean;
  fact: FactCheck;
}

export interface FranceStop {
  id: string;
  name: string;
  region: string;
  /** Degrees north and east (west is negative). */
  lat: number;
  lon: number;
  island?: boolean;
  /** How you get here from the stop before, in a few words. */
  arrive: string;
  fact: FactCheck;
  pois: FrancePoi[];
}

const wiki = (page: string): string => `https://en.wikipedia.org/wiki/${page}`;
const fact = (text: string, page: string): FactCheck => ({ text, source: wiki(page), needsReview: true });

/** Stops in the suggested travelling order, south to north. */
export const franceStops: FranceStop[] = [
  {
    id: 'bordeaux',
    name: 'Bordeaux',
    region: 'Nouvelle-Aquitaine',
    lat: 44.8378,
    lon: -0.5792,
    arrive: 'Start of the trip',
    fact: fact('Bordeaux sits on a bend of the Garonne. Its historic centre, the Port of the Moon, has been a UNESCO World Heritage Site since 2007.', 'Bordeaux'),
    pois: [
      { id: 'bdx-bourse', name: 'Place de la Bourse and Miroir d’eau', kind: 'sight', fact: fact('Place de la Bourse is an 18th-century square on the river. The Miroir d’eau reflecting pool in front of it opened in 2006.', 'Place_de_la_Bourse') },
      { id: 'bdx-cathedral', name: 'Cathédrale Saint-André and Tour Pey-Berland', kind: 'sight', fact: fact('Bordeaux Cathedral stands beside the Tour Pey-Berland, its separate 15th-century bell tower, which visitors can climb.', 'Bordeaux_Cathedral') },
      { id: 'bdx-cloche', name: 'Grosse Cloche', kind: 'sight', fact: fact('The Grosse Cloche is a medieval gate and belfry, one of the oldest belfries in France.', 'Grosse_cloche_de_Bordeaux') },
      { id: 'bdx-vin', name: 'La Cité du Vin', kind: 'museum', fact: fact('La Cité du Vin is a museum about the wine cultures of the world. It opened in 2016.', 'Cité_du_Vin') },
      { id: 'bdx-catherine', name: 'Rue Sainte-Catherine', kind: 'walk', fact: fact('Rue Sainte-Catherine is a pedestrian shopping street more than a kilometre long.', 'Rue_Sainte-Catherine_(Bordeaux)') },
    ],
  },
  {
    id: 'la-rochelle',
    name: 'La Rochelle',
    region: 'Nouvelle-Aquitaine',
    lat: 46.1603,
    lon: -1.1511,
    arrive: 'North along the Atlantic coast',
    fact: fact('La Rochelle is an Atlantic port whose old harbour entrance is guarded by medieval towers.', 'La_Rochelle'),
    pois: [
      { id: 'lr-port', name: 'Vieux Port and its towers', kind: 'sight', fact: fact('The old harbour is entered between the Tour Saint-Nicolas and the Tour de la Chaîne. The Tour de la Lanterne stands a little further along the walls.', 'Vieux-Port_de_La_Rochelle') },
      { id: 'lr-horloge', name: 'Grosse Horloge and the arcades', kind: 'walk', fact: fact('The Grosse Horloge is a gateway clock tower between the old harbour and the arcaded streets of the old town.', 'La_Rochelle') },
      { id: 'lr-aquarium', name: 'Aquarium La Rochelle', kind: 'museum', fact: fact('Aquarium La Rochelle is a large public aquarium beside the old harbour.', 'La_Rochelle_Aquarium') },
      { id: 'lr-re', name: 'Île de Ré', kind: 'trip', fact: fact('Île de Ré is linked to the mainland near La Rochelle by a toll bridge that opened in 1988.', 'Île_de_Ré') },
    ],
  },
  {
    id: 'vannes',
    name: 'Vannes',
    region: 'Brittany',
    lat: 47.6582,
    lon: -2.7608,
    arrive: 'Into southern Brittany',
    fact: fact('Vannes is a walled town at the head of the Gulf of Morbihan, on the south coast of Brittany.', 'Vannes'),
    pois: [
      { id: 'van-remparts', name: 'Remparts de Vannes', kind: 'walk', onList: true, fact: fact('The ramparts still enclose much of the old town, with formal gardens laid out at their foot.', 'Vannes') },
      { id: 'van-cathedral', name: 'Cathédrale Saint-Pierre', kind: 'sight', fact: fact('Saint-Pierre Cathedral, in the heart of the walled town, mixes Romanesque, Gothic and later styles.', 'Vannes_Cathedral') },
      { id: 'van-henri', name: 'Place Henri IV', kind: 'walk', fact: fact('Place Henri IV is lined with timber-framed houses. Nearby is the carved house sign known as “Vannes and his wife”.', 'Vannes') },
      { id: 'van-port', name: 'Port de Vannes', kind: 'walk', fact: fact('The marina runs right up to the old town at the Porte Saint-Vincent.', 'Vannes') },
      { id: 'van-golfe', name: 'Gulf of Morbihan boat trip', kind: 'trip', fact: fact('The Gulf of Morbihan is an almost enclosed sea dotted with islands. Boats run to Île-aux-Moines and Île d’Arz.', 'Gulf_of_Morbihan') },
    ],
  },
  {
    id: 'le-palais',
    name: 'Le Palais, Belle-Île',
    region: 'Brittany',
    lat: 47.347,
    lon: -3.155,
    island: true,
    arrive: 'Ferry from Quiberon',
    fact: fact('Le Palais is the main port of Belle-Île-en-Mer, the largest of Brittany’s islands. Ferries arrive from Quiberon.', 'Le_Palais'),
    pois: [
      { id: 'bi-citadelle', name: 'Citadelle Vauban', kind: 'sight', fact: fact('The citadel above the harbour was strengthened by the military engineer Vauban in the 17th century.', 'Le_Palais') },
      { id: 'bi-coton', name: 'Aiguilles de Port-Coton', kind: 'sight', fact: fact('The Aiguilles de Port-Coton are sea stacks on the island’s wild west coast, painted by Claude Monet in 1886.', 'Belle-Île-en-Mer') },
      { id: 'bi-sauzon', name: 'Sauzon', kind: 'walk', fact: fact('Sauzon is a small harbour village of pastel-coloured houses on the north coast of the island.', 'Sauzon') },
      { id: 'bi-poulains', name: 'Pointe des Poulains', kind: 'walk', fact: fact('Pointe des Poulains is the island’s north-west tip, with a lighthouse and the former summer home of the actress Sarah Bernhardt.', 'Belle-Île-en-Mer') },
      { id: 'bi-donnant', name: 'Plage de Donnant', kind: 'beach', fact: fact('Plage de Donnant is a sandy beach on the wild coast, known for its surf.', 'Belle-Île-en-Mer') },
    ],
  },
  {
    id: 'dinan',
    name: 'Dinan',
    region: 'Brittany',
    lat: 48.454,
    lon: -2.047,
    arrive: 'Ferry back to Quiberon, then across Brittany',
    fact: fact('Dinan is a medieval walled town above the river Rance, known for its half-timbered houses.', 'Dinan'),
    pois: [
      { id: 'din-centre', name: 'Centre historique de Dinan', kind: 'walk', onList: true, fact: fact('The old town keeps its cobbled streets and half-timbered houses inside long stretches of ramparts.', 'Dinan') },
      { id: 'din-jerzual', name: 'Rue du Jerzual', kind: 'walk', fact: fact('Rue du Jerzual is a steep cobbled street running from the old town down to the port.', 'Dinan') },
      { id: 'din-chateau', name: 'Château de Dinan', kind: 'sight', fact: fact('The Château de Dinan includes a keep built in the 14th century.', 'Château_de_Dinan') },
      { id: 'din-horloge', name: 'Tour de l’Horloge', kind: 'sight', fact: fact('The Tour de l’Horloge is a 15th-century belfry with a view over the rooftops.', 'Dinan') },
      { id: 'din-port', name: 'Port de Dinan', kind: 'walk', fact: fact('The little port lies on the Rance below the town, beneath a tall viaduct.', 'Dinan') },
    ],
  },
  {
    id: 'saint-malo',
    name: 'Saint-Malo',
    region: 'Brittany',
    lat: 48.6493,
    lon: -2.0257,
    arrive: 'Down the Rance to the sea',
    fact: fact('Saint-Malo is a walled port city on the Channel coast of Brittany, once a base for corsairs.', 'Saint-Malo'),
    pois: [
      { id: 'sm-remparts', name: 'Les Remparts de Saint-Malo', kind: 'walk', onList: true, fact: fact('A walk along the top of the ramparts goes all the way around the old town.', 'Saint-Malo') },
      { id: 'sm-intramuros', name: 'Intra-Muros and Cathédrale Saint-Vincent', kind: 'walk', fact: fact('The walled city was largely destroyed in 1944 and rebuilt after the war. Saint-Vincent Cathedral stands at its centre.', 'Saint-Malo') },
      { id: 'sm-grandbe', name: 'Grand Bé', kind: 'walk', fact: fact('Grand Bé is a tidal islet that can be reached on foot at low tide. The writer Chateaubriand is buried there.', 'Grand_Bé') },
      { id: 'sm-fort', name: 'Fort National', kind: 'sight', fact: fact('Fort National was built in 1689 to plans by Vauban, on a tidal rock just off the beach.', 'Fort_National') },
      { id: 'sm-sillon', name: 'Plage du Sillon', kind: 'beach', fact: fact('The Grande Plage du Sillon is Saint-Malo’s longest beach, running east from the walled city.', 'Saint-Malo') },
    ],
  },
  {
    id: 'mont-saint-michel',
    name: 'Mont Saint-Michel',
    region: 'Normandy',
    lat: 48.6361,
    lon: -1.5115,
    arrive: 'East around the bay',
    fact: fact('Mont-Saint-Michel is a tidal island in Normandy topped by an abbey. The Mont and its bay became a UNESCO World Heritage Site in 1979.', 'Mont-Saint-Michel'),
    pois: [
      { id: 'msm-abbaye', name: 'The Abbey', kind: 'sight', fact: fact('The abbey crowns the rock. Its Gothic north side is known as La Merveille, “the Marvel”.', 'Mont-Saint-Michel_Abbey') },
      { id: 'msm-rue', name: 'Grande Rue', kind: 'walk', fact: fact('The Grande Rue is the main street, climbing from the gate towards the abbey.', 'Mont-Saint-Michel') },
      { id: 'msm-remparts', name: 'The ramparts', kind: 'walk', fact: fact('The ramparts around the village give wide views across the bay.', 'Mont-Saint-Michel') },
      { id: 'msm-baie', name: 'The bay at high and low tide', kind: 'trip', fact: fact('The bay has some of the largest tidal ranges in Europe. Walks across the sands should only be made with a qualified guide.', 'Mont-Saint-Michel_Bay') },
      { id: 'msm-pont', name: 'The bridge walk', kind: 'walk', fact: fact('Visitors park on the mainland and reach the Mont by shuttle or on foot, across a bridge that opened in 2014.', 'Mont-Saint-Michel') },
    ],
  },
  {
    id: 'jersey',
    name: 'Jersey',
    region: 'Channel Islands',
    lat: 49.2144,
    lon: -2.1312,
    island: true,
    arrive: 'Ferry, usually from Saint-Malo',
    fact: fact('Jersey is the largest of the Channel Islands. It is a self-governing Crown Dependency, not part of France or the United Kingdom.', 'Jersey'),
    pois: [
      { id: 'jer-orgueil', name: 'Mont Orgueil Castle', kind: 'sight', fact: fact('Mont Orgueil Castle has overlooked the harbour at Gorey since the 13th century.', 'Mont_Orgueil') },
      { id: 'jer-elizabeth', name: 'Elizabeth Castle', kind: 'sight', fact: fact('Elizabeth Castle stands on a tidal island off St Helier, reached by a causeway at low tide or by ferry.', 'Elizabeth_Castle') },
      { id: 'jer-tunnels', name: 'Jersey War Tunnels', kind: 'museum', fact: fact('The Jersey War Tunnels were dug during the German occupation of 1940 to 1945 and are now a museum.', 'Jersey_War_Tunnels') },
      { id: 'jer-brelade', name: 'St Brelade’s Bay', kind: 'beach', fact: fact('St Brelade’s Bay is a sheltered sandy beach on the south-west coast.', 'Saint_Brélade') },
      { id: 'jer-corbiere', name: 'La Corbière lighthouse', kind: 'walk', fact: fact('La Corbière lighthouse stands on a tidal rock at the island’s south-west tip.', 'La_Corbière') },
    ],
  },
  {
    id: 'guernsey',
    name: 'Guernsey',
    region: 'Channel Islands',
    lat: 49.455,
    lon: -2.537,
    island: true,
    arrive: 'Ferry between the islands',
    fact: fact('Guernsey is the second largest of the Channel Islands. Its capital is St Peter Port.', 'Guernsey'),
    pois: [
      { id: 'gue-cornet', name: 'Castle Cornet', kind: 'sight', fact: fact('Castle Cornet has guarded the harbour of St Peter Port for about 800 years.', 'Castle_Cornet') },
      { id: 'gue-hauteville', name: 'Hauteville House', kind: 'museum', fact: fact('Hauteville House was the home of Victor Hugo during his exile, from 1856 to 1870.', 'Hauteville_House') },
      { id: 'gue-candie', name: 'Candie Gardens', kind: 'walk', fact: fact('Candie Gardens are Victorian public gardens above St Peter Port.', 'Candie_Gardens') },
      { id: 'gue-chapel', name: 'The Little Chapel', kind: 'sight', fact: fact('The Little Chapel is a tiny chapel decorated with broken china, pebbles and shells.', 'Little_Chapel') },
      { id: 'gue-cobo', name: 'Cobo Bay', kind: 'beach', fact: fact('Cobo Bay is a sandy beach on the west coast of the island.', 'Castel,_Guernsey') },
    ],
  },
];

/** A first itinerary to edit: one list of point-of-interest ids per day. */
export const franceSuggestedDays: string[][] = [
  ['bdx-bourse', 'bdx-cathedral', 'bdx-cloche', 'bdx-vin'],
  ['lr-port', 'lr-horloge', 'lr-aquarium'],
  ['van-remparts', 'van-cathedral', 'van-henri', 'van-port'],
  ['van-golfe'],
  ['bi-citadelle', 'bi-coton', 'bi-sauzon', 'bi-poulains'],
  ['din-centre', 'din-jerzual', 'din-chateau', 'din-port'],
  ['sm-remparts', 'sm-intramuros', 'sm-grandbe', 'sm-sillon'],
  ['msm-abbaye', 'msm-rue', 'msm-remparts', 'msm-baie'],
  ['jer-orgueil', 'jer-elizabeth', 'jer-tunnels', 'jer-corbiere'],
  ['gue-cornet', 'gue-hauteville', 'gue-candie', 'gue-chapel'],
];

export const FRANCE_MAX_DAYS = 14;
