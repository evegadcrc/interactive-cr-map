import "server-only";
import raw from "../../data/build/places.json";
import type { Category, Place } from "./schema";

export type Photo = { src: string; width: number; height: number; author: string; license: string; license_url: string; page_url: string; alt_es: string; alt_en: string };
export type FullPlace = Place & { photo: Photo | null };

/** Built and validated by scripts/build-data.ts. */
export const PLACES = raw as unknown as FullPlace[];
export const getPlace = (id: string) => PLACES.find((p) => p.id === id) ?? null;
export const inCategory = (c: Category) =>
  PLACES.filter((p) => p.categories.includes(c) || (c === "pets" && p.dogs.value === "welcome"));

/** The small version sent to the browser for the map, grid and feed. */
export const toCard = (p: FullPlace) => ({
  id: p.id, name: p.name, name_en: p.name_en, province: p.province, area: p.area, lat: p.lat, lon: p.lon,
  approx: p.coord_quality === "approx", categories: p.categories, subs: p.subcategories.map((s) => s.id),
  listed: p.listed, kids: p.kids.value, free: p.free.value, dogs: p.dogs.value,
  warnings: Object.fromEntries(Object.entries(p.warnings).map(([k, v]) => [k, v.value])) as Record<keyof Place["warnings"], "yes" | "no" | "unknown">,
  photo: p.photo && { src: p.photo.src, alt_es: p.photo.alt_es, alt_en: p.photo.alt_en },
});
export type Card = ReturnType<typeof toCard>;
/** Places someone researched. The rest are only known from map data. */
export const CHECKED = PLACES.filter((p) => !p.listed);
/** The strongest photos open the photo views. The rest follow: places with a photo, then those shown by their terrain. */
const LEAD = ["catarata-rio-celeste", "playa-tamarindo", "volcan-poas", "sarchi", "parque-nacional-manuel-antonio", "reserva-cloudbridge", "laguna-de-hule", "playa-santa-teresa", "refugio-de-vida-silvestre-curu", "parque-nacional-los-quetzales", "monumento-nacional-guayabo", "playa-carrillo", "volcan-arenal", "teatro-nacional-de-costa-rica", "mirador-de-orosi", "parque-nacional-marino-ballena", "iglesia-de-nuestra-senora-de-las-mercedes-grecia", "isla-tortuga", "san-gerardo-de-dota", "playa-avellanas"];
const rank = (p: { id: string; listed?: true; photo: Photo | null }) => { const i = LEAD.indexOf(p.id); return i >= 0 ? i : p.photo ? LEAD.length : LEAD.length + (p.listed ? 2 : 1); };
export const byPicture = <T extends { id: string; listed?: true; photo: Photo | null }>(list: T[]) => [...list].sort((a, b) => rank(a) - rank(b));
export const CARDS = byPicture(PLACES).map(toCard);

export function nearby(p: FullPlace, n = 4) {
  const d = (q: FullPlace) => Math.hypot(q.lat - p.lat, (q.lon - p.lon) * Math.cos((p.lat * Math.PI) / 180));
  return PLACES.filter((q) => q.id !== p.id).sort((a, b) => d(a) - d(b)).slice(0, n);
}
