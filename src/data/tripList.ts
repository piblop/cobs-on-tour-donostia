/**
 * Every place on the shared list the 2027 trip is built from, in five chapters.
 *
 * - Names are written as they appear on the list.
 * - `tip` is the list's own note, tidied. It is a friend's opinion, not a checked fact,
 *   and the page says so.
 * - Coordinates are approximate, good enough to put a dot on a sketch map.
 */

export type ChapterId = 'basque-spain' | 'rioja' | 'basque-france' | 'atlantic' | 'islands';
export type ListKind = 'eat' | 'drink' | 'town' | 'sight' | 'stay';

export interface ListPlace {
  id: string;
  name: string;
  chapter: ChapterId;
  kind: ListKind;
  /** Town or area, for the card. */
  near: string;
  /** Degrees north and east (west is negative). Absent when the list does not make the place clear. */
  lat?: number;
  lon?: number;
  tip?: string;
}

const p = (id: string, name: string, chapter: ChapterId, kind: ListKind, near: string, lat?: number, lon?: number, tip?: string): ListPlace => ({
  id,
  name,
  chapter,
  kind,
  near,
  ...(lat !== undefined && lon !== undefined ? { lat, lon } : {}),
  ...(tip ? { tip } : {}),
});

export const tripList: ListPlace[] = [
  // --- Basque Spain: Donostia, the coast and Bilbao ---
  p('bar-nestor', 'Bar Nestor', 'basque-spain', 'eat', 'Donostia', 43.324, -1.985, 'The most famous pintxos. Beef, tomatoes, peppers and tortilla, and that is the whole menu.'),
  p('borda-berri', 'Borda Berri', 'basque-spain', 'eat', 'Donostia', 43.3235, -1.9845),
  p('gandarias', 'Gandarias', 'basque-spain', 'eat', 'Donostia', 43.3238, -1.9852),
  p('la-espiga', 'La Espiga', 'basque-spain', 'eat', 'Donostia', 43.3215, -1.981, 'Pintxos.'),
  p('antonio', 'Antonio taberna', 'basque-spain', 'eat', 'Donostia', 43.3205, -1.9805, 'Famous for tortilla.'),
  p('bar-sport', 'Bar Sport', 'basque-spain', 'eat', 'Donostia', 43.3236, -1.9848),
  p('ganbara', 'Ganbara', 'basque-spain', 'eat', 'Donostia', 43.3241, -1.9856),
  p('la-vina', 'La Viña', 'basque-spain', 'eat', 'Donostia', 43.3243, -1.9838),
  p('igueldo-park', 'Parque de Atracciones Monte Igueldo', 'basque-spain', 'sight', 'Donostia', 43.3215, -2.012, 'A must-visit amusement park with great views of San Sebastián.'),
  p('casa-julian', 'Casa Julián', 'basque-spain', 'eat', 'Tolosa', 43.135, -2.075),
  p('hika', 'HIKA Upategia', 'basque-spain', 'drink', 'Villabona', 43.19, -2.05),
  p('idiazabal', 'Idiazabal', 'basque-spain', 'town', 'Gipuzkoa', 43.01, -2.235, 'Signature cheeses.'),
  p('zarautz', 'Zarautz', 'basque-spain', 'town', 'Gipuzkoa', 43.284, -2.17, 'Nice town.'),
  p('arguinano', 'Karlos Arguiñano Hotel Jatetxea', 'basque-spain', 'eat', 'Zarautz', 43.2865, -2.166),
  p('balearri', 'Balearri Getaria Jatetxea', 'basque-spain', 'eat', 'Getaria', 43.304, -2.204, 'Try the charcoal-grilled fish and the homemade cheesecake.'),
  p('mundaka', 'Mundaka', 'basque-spain', 'town', 'Biscay', 43.407, -2.698, 'Beautiful town.'),
  p('bermeo', 'Bermeo', 'basque-spain', 'town', 'Biscay', 43.42, -2.722, 'Try the rabas here.'),
  p('plentzia', 'Plentzia', 'basque-spain', 'town', 'Biscay', 43.405, -2.948, 'Less touristy, beautiful town.'),
  p('puerto-viejo', 'Puerto Viejo', 'basque-spain', 'sight', 'Getxo', 43.349, -3.012, 'Less touristy and beautiful.'),
  p('el-globo', 'El Globo', 'basque-spain', 'eat', 'Bilbao', 43.2625, -2.934, 'Try the txangurro pintxo.'),
  p('amaren', 'Restaurante Amaren', 'basque-spain', 'eat', 'Bilbao', 43.2615, -2.938, 'Try the steak.'),
  p('salitre', 'Bistro Salitre Bilbao', 'basque-spain', 'eat', 'Bilbao', 43.264, -2.93),

  // --- La Rioja and Cantabria ---
  p('haro', 'Haro', 'rioja', 'town', 'La Rioja', 42.577, -2.846, 'Top wines.'),
  p('muga', 'Bodegas Muga', 'rioja', 'drink', 'Haro', 42.585, -2.848),
  p('tirgo', 'Tirgo', 'rioja', 'town', 'La Rioja', 42.544, -2.951, 'Top wines.'),
  p('vieja-bodega', 'La Vieja Bodega', 'rioja', 'eat', 'Casalarreina', 42.548, -2.912, 'Highly recommended. Traditional Spanish food.'),
  p('ezcaray', 'Ezcaray', 'rioja', 'town', 'La Rioja', 42.326, -3.013, 'Castles.'),
  p('casa-masip', 'Hotel Casa Masip', 'rioja', 'stay', 'Ezcaray', 42.3265, -3.0145, 'Highly recommended place to stay. Traditional.'),
  p('comillas', 'Comillas', 'rioja', 'town', 'Cantabria', 43.386, -4.29, 'Castles.'),

  // --- French Basque Country and Landes ---
  p('saint-jean-de-luz', 'Saint-Jean-de-Luz', 'basque-france', 'town', 'Basque coast', 43.388, -1.663, 'Picturesque and very Basque.'),
  p('heteroclito', 'Hétéroclito', 'basque-france', 'eat', 'Guéthary', 43.425, -1.61, 'Highly recommended restaurant.'),
  p('halles-biarritz', 'Halles de Biarritz', 'basque-france', 'eat', 'Biarritz', 43.4805, -1.5575, 'Try the fresh food.'),
  p('place-sobradiel', 'Place Sobradiel', 'basque-france', 'sight', 'Biarritz', 43.4802, -1.5568, 'Fresh markets. A must: taste everything.'),
  p('bar-jean', 'Bar Jean Biarritz', 'basque-france', 'eat', 'Biarritz', 43.4808, -1.558, 'Highly recommended. Try the beef txuleton.'),
  p('delmontel', 'Maison Arnaud Delmontel', 'basque-france', 'eat', 'Bakery: check which branch is meant'),
  p('musee-basque', 'Musée Basque et de l’histoire de Bayonne', 'basque-france', 'sight', 'Bayonne', 43.4915, -1.4725),
  p('cloitre-bayonne', 'Cloître de la Cathédrale de Bayonne', 'basque-france', 'sight', 'Bayonne', 43.4905, -1.4768),
  p('petit-bayonne', 'Little Bayonne', 'basque-france', 'sight', 'Bayonne', 43.4908, -1.4712),
  p('rue-port-neuf', 'Rue Port Neuf', 'basque-france', 'sight', 'Bayonne', 43.4922, -1.4758),
  p('espelette', 'Espelette', 'basque-france', 'town', 'Inland Basque Country', 43.34, -1.447),
  p('cambo', 'Cambo-les-Bains', 'basque-france', 'town', 'Inland Basque Country', 43.36, -1.4, 'Signature cheeses.'),
  p('louhossoa', 'Louhossoa', 'basque-france', 'town', 'Inland Basque Country', 43.317, -1.352, 'Signature cheeses.'),
  p('agour', 'Fromagerie Agour', 'basque-france', 'eat', 'Hélette', 43.307, -1.243),
  p('capbreton', 'Capbreton', 'basque-france', 'town', 'Landes', 43.642, -1.428),
  p('port-capbreton', 'Port de Capbreton', 'basque-france', 'sight', 'Capbreton', 43.653, -1.438),
  p('estacade', 'L’Estacade de Capbreton', 'basque-france', 'sight', 'Capbreton', 43.6555, -1.447),
  p('hossegor', 'Hossegor', 'basque-france', 'town', 'Landes', 43.664, -1.397),
  p('lac-hossegor', 'Lac d’Hossegor', 'basque-france', 'sight', 'Hossegor', 43.672, -1.427),
  p('graviere', 'Plage de la Gravière', 'basque-france', 'sight', 'Hossegor', 43.667, -1.443),

  // --- Bordeaux to Brittany ---
  p('dune-pilat', 'Dune of Pilat', 'atlantic', 'sight', 'Arcachon Bay', 44.589, -1.213),
  p('bordeaux', 'Bordeaux', 'atlantic', 'town', 'Gironde', 44.8378, -0.5792),
  p('miroir-deau', 'Miroir d’eau', 'atlantic', 'sight', 'Bordeaux', 44.8416, -0.569),
  p('cite-du-vin', 'Cité du Vin', 'atlantic', 'sight', 'Bordeaux', 44.8625, -0.5503),
  p('saint-emilion', 'Saint-Émilion', 'atlantic', 'town', 'Gironde', 44.894, -0.155),
  p('margaux', 'Château Margaux', 'atlantic', 'drink', 'Médoc', 45.044, -0.668),
  p('talmont', 'Talmont-sur-Gironde', 'atlantic', 'town', 'Gironde estuary', 45.535, -0.907),
  p('brouage', 'Citadelle de Brouage', 'atlantic', 'sight', 'Charente-Maritime', 45.867, -1.068),
  p('la-cayenne', 'Demeure du port à La Cayenne', 'atlantic', 'stay', 'Marennes', 45.8, -1.128),
  p('la-rochelle', 'La Rochelle', 'atlantic', 'town', 'Charente-Maritime', 46.1603, -1.1511),
  p('vieux-port', 'La Rochelle Vieux Port', 'atlantic', 'sight', 'La Rochelle', 46.1565, -1.1535),
  p('ile-de-re', 'Île de Ré', 'atlantic', 'sight', 'Charente-Maritime', 46.2, -1.42),
  p('saint-martin', 'Port de Saint-Martin-de-Ré', 'atlantic', 'sight', 'Île de Ré', 46.2035, -1.367),
  p('baleines', 'Phare des Baleines', 'atlantic', 'sight', 'Île de Ré', 46.2445, -1.561),
  p('vannes', 'Vannes', 'atlantic', 'town', 'Brittany', 47.6582, -2.7608),
  p('remparts-vannes', 'Remparts de Vannes', 'atlantic', 'sight', 'Vannes', 47.657, -2.7555),
  p('le-palais', 'Le Palais', 'atlantic', 'town', 'Belle-Île', 47.347, -3.155),
  p('dinan-centre', 'Centre historique de Dinan', 'atlantic', 'sight', 'Dinan', 48.4545, -2.047),
  p('saint-malo', 'Saint-Malo', 'atlantic', 'town', 'Brittany', 48.6493, -2.0257),
  p('remparts-saint-malo', 'Les Remparts de Saint-Malo', 'atlantic', 'sight', 'Saint-Malo', 48.651, -2.027),
  p('mont-saint-michel', 'Mont Saint-Michel', 'atlantic', 'sight', 'Normandy', 48.636, -1.5115),

  // --- Channel Islands ---
  p('jersey', 'Jersey', 'islands', 'town', 'Channel Islands', 49.2144, -2.1312),
  p('guernsey', 'Guernsey', 'islands', 'town', 'Channel Islands', 49.455, -2.54),
];

export const listKinds: Array<{ id: ListKind; label: string }> = [
  { id: 'eat', label: 'Eat' },
  { id: 'drink', label: 'Wine and txakoli' },
  { id: 'town', label: 'Towns' },
  { id: 'sight', label: 'Sights' },
  { id: 'stay', label: 'Stay' },
];

export interface Chapter {
  id: ChapterId;
  number: string;
  name: string;
  /** Where it is, in a few words. */
  where: string;
}

/** The chapters in travelling order, south to north. */
export const chapters: Chapter[] = [
  { id: 'basque-spain', number: '01', name: 'Basque Spain', where: 'Donostia, the coast and Bilbao' },
  { id: 'rioja', number: '02', name: 'La Rioja and Cantabria', where: 'Wine towns, and Comillas on the coast' },
  { id: 'basque-france', number: '03', name: 'French Basque Country', where: 'Biarritz, Bayonne and up to Hossegor' },
  { id: 'atlantic', number: '04', name: 'Bordeaux to Brittany', where: 'The Atlantic coast to Mont Saint-Michel' },
  { id: 'islands', number: '05', name: 'Channel Islands', where: 'Jersey and Guernsey' },
];
