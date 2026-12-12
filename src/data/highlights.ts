/**
 * The highlights: the places on the list picked out for the spotlight, each with a real photograph.
 *
 * Photographs come from Wikimedia Commons under the licence named on each entry. They are bundled
 * with the site (resized and cropped), never fetched from Commons at runtime, and credited on the page.
 * `shows` says what is in the picture; it is checked by eye against the photograph and its Commons
 * page before it is added, and still waits for a human check like every other claim.
 */
export interface HighlightPhoto {
  /** File name under src/assets/highlights (a small copy sits beside it as name-s.jpg). */
  file: string;
  /** What the photograph shows: also its text alternative. */
  shows: string;
  author: string;
  licence: string;
  /** Empty for public domain works. */
  licenceUrl: string;
  /** The photograph's page on Wikimedia Commons. */
  source: string;
}

export interface Highlight {
  /** A place id from the trip list. */
  place: string;
  /** One line for the spotlight. */
  line: string;
  photo: HighlightPhoto;
  needsReview: boolean;
}

const BY_SA_3 = 'https://creativecommons.org/licenses/by-sa/3.0/';
const BY_SA_4 = 'https://creativecommons.org/licenses/by-sa/4.0/';
const commons = (file: string): string => `https://commons.wikimedia.org/wiki/File:${file}`;

const hl = (place: string, line: string, file: string, shows: string, author: string, licence: string, licenceUrl: string, source: string): Highlight => ({
  place,
  line,
  photo: { file, shows, author, licence, licenceUrl, source },
  needsReview: true,
});

export const highlights: Highlight[] = [
  hl('igueldo-park', 'The hill at the end of the bay, with the old fairground on top. The list says: great views of San Sebastián.', 'igueldo-park.jpg', 'Monte Igueldo and Santa Clara island across La Concha bay, San Sebastián', 'Marco Almbauer', 'CC0', '', commons('Monte_Igueldo,_San_Sebastian.jpg')),
  hl('bermeo', 'A working harbour town on the Biscay coast. The list says: try the rabas here.', 'bermeo.jpg', 'The harbour front of Bermeo', 'Zarateman', 'CC0', '', commons('Bermeo_-_Puerto_01.jpg')),
  hl('haro', 'Rioja wine country, with vineyards down in the valley. The list says: top wines.', 'haro.jpg', 'The Conchas de Haro gorge and vineyards, seen from the San Felices hermitage near Haro', 'Daniel563', 'CC BY-SA 4.0', BY_SA_4, commons('Conchas_de_Haro_y_Sierra_de_Tolo%C3%B1o.jpg')),
  hl('comillas', 'A villa of brick and green tiles, covered in ceramic sunflowers.', 'comillas.jpg', 'The balcony front of El Capricho, a villa in Comillas', 'JnCrlsMG', 'CC BY-SA 4.0', BY_SA_4, commons('Capricho_de_Gaud%C3%AD_(Comillas-Cantabria)_-_Fachada_del_Balc%C3%B3n.jpg')),
  hl('saint-jean-de-luz', 'The harbour lit up at night. The list says: picturesque and very Basque.', 'saint-jean-de-luz.jpg', 'The port of Saint-Jean-de-Luz at night', 'Diego Delso', 'CC BY-SA 4.0', BY_SA_4, commons('Puerto,_San_Juan_de_Luz,_Francia,_2023-01-05,_DD_01-03_HDR.jpg')),
  hl('halles-biarritz', 'The covered market in the middle of Biarritz. The list says: try the fresh food.', 'halles-biarritz.jpg', 'The market hall of Biarritz from the street', 'Tangopaso', 'Public domain', '', commons('March%C3%A9_de_Biarritz.jpg')),
  hl('petit-bayonne', 'Tall shuttered houses on both banks of the Nive.', 'petit-bayonne.jpg', 'The river Nive in Bayonne with the quays of Grand and Petit Bayonne', 'Daniel Villafruela', 'CC BY-SA 4.0', BY_SA_4, commons('Bayonne-La_Nive,_vue_du_pont_du_G%C3%A9nie-20101126.jpg')),
  hl('dune-pilat', 'A ridge of sand between the pine forest and the sea.', 'dune-pilat.jpg', 'The crest of the Dune of Pilat, with forest on one side and the sea on the other', 'Jörg Braukmann', 'CC BY-SA 4.0', BY_SA_4, commons('Sommet_de_la_Dune_du_Pilat.jpg')),
  hl('miroir-deau', 'Place de la Bourse doubled in a sheet of water.', 'miroir-deau.jpg', 'Place de la Bourse in Bordeaux reflected in the Miroir d’eau', 'Javier Perez Montes', 'CC BY-SA 4.0', BY_SA_4, commons('Place_de_la_Bourse_et_le_miroir_d%27eau_-_Bordeaux_01.jpg')),
  hl('saint-emilion', 'A hill town of pale stone and tiled roofs, with a square made for a long lunch.', 'saint-emilion.jpg', 'The main square and rooftops of Saint-Émilion, seen from above', 'JLPC', 'CC BY-SA 3.0', BY_SA_3, commons('Saint-Emilion_33_Place_2013.jpg')),
  hl('vieux-port', 'Two medieval towers guard the way in to the old harbour.', 'vieux-port.jpg', 'The old harbour of La Rochelle and its towers in the morning', 'Florian Pépellin', 'CC BY-SA 4.0', BY_SA_4, commons('Port_et_tours_de_La_Rochelle_au_matin_(juin_2023).JPG')),
  hl('remparts-vannes', 'Town walls, towers and half-timbered houses above the flower gardens.', 'remparts-vannes.jpg', 'The town walls of Vannes above the rampart gardens in flower', 'Myrabella', 'CC BY-SA 3.0', BY_SA_3, commons('Bretagne_les_remparts_de_Vannes.jpg')),
  hl('remparts-saint-malo', 'The walled city seen from the sands at low tide.', 'remparts-saint-malo.jpg', 'The walls and old town of Saint-Malo seen across the beach from the Grand Bé', 'Annick Bregain', 'CC BY-SA 4.0', BY_SA_4, commons('Saint-Malo_panoramique_depuis_le_Grand_B%C3%A9.jpg')),
  hl('mont-saint-michel', 'The abbey on its rock, with the tide all the way in.', 'mont-saint-michel.jpg', 'Mont Saint-Michel surrounded by water at sunset', 'Giladtop', 'CC BY-SA 4.0', BY_SA_4, commons('Mont_Saint_Michel_at_sunset,_April_2025.jpg')),
  hl('jersey', 'Mont Orgueil castle on its rock, with Gorey harbour drying out below.', 'jersey.jpg', 'Mont Orgueil castle above Gorey harbour at low tide, Jersey', 'Daniel Kraft', 'CC BY-SA 3.0', BY_SA_3, commons('Mont_Orgueil_and_Gorey.jpg')),
  hl('guernsey', 'St Peter Port long ago, with sailing ships aground in the harbour.', 'guernsey.jpg', 'An old photograph of the harbour at St Peter Port, Guernsey, from the Rijksmuseum collection', 'Rijksmuseum', 'CC0', '', commons('De_haven_van_St._Peter_Port,_Guernsey_St._Peter%27s_Port_(titel_op_object),_RP-F-F80285.jpg')),
];

export const highlightByPlace: ReadonlyMap<string, Highlight> = new Map(highlights.map((x) => [x.place, x] as const));
