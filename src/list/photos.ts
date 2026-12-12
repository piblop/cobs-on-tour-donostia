/** The bundled highlight photographs: served from this site, never from anywhere else. */
import type { Highlight } from '../data/highlights.ts';

const urls = import.meta.glob<string>('../assets/highlights/*.jpg', { eager: true, query: '?url', import: 'default' });
const at = (file: string): string => urls[`../assets/highlights/${file}`] ?? '';

/** The full photograph, for the spotlight. */
export const photoUrl = (x: Highlight): string => at(x.photo.file);
/** The small copy, for cards and strips. */
export const thumbUrl = (x: Highlight): string => at(x.photo.file.replace(/\.jpg$/, '-s.jpg'));
/** "Photo: name · licence", as shown beside every photograph. */
export const creditOf = (x: Highlight): string => `Photo: ${x.photo.author} · ${x.photo.licence}`;
