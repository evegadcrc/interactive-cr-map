import type { Category, Place } from "./schema";

export type Filters = { q: string; category: Category | null; sub: string | null; kids: boolean; dogs: boolean; free: boolean };
export const NO_FILTERS: Filters = { q: "", category: null, sub: null, kids: false, dogs: false, free: false };

/** Places where someone may get in the water, so swimming safety must always be answered. */
export const hasWater = (categories: readonly Category[]) => categories.some((c) => c === "beaches" || c === "rivers" || c === "waterfalls" || c === "hot-springs");

export const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

type Filterable = Pick<Place, "name" | "name_en" | "province" | "area" | "categories"> & {
  subs: string[]; kids: string; dogs: string; free: string;
};

/** Only a confirmed "yes" passes a filter. Unknown never does. */
export function matches(p: Filterable, f: Filters): boolean {
  // The Pets category gathers every place where dogs are welcome.
  if (f.category === "pets" ? !(p.categories.includes("pets") || p.dogs === "welcome") : f.category && !p.categories.includes(f.category)) return false;
  if (f.sub && !p.subs.includes(f.sub)) return false;
  if (f.kids && p.kids !== "yes") return false;
  if (f.free && p.free !== "yes") return false;
  if (f.dogs && p.dogs !== "welcome") return false;
  const hay = normalize([p.name, p.name_en ?? "", p.province, p.area].join(" "));
  return normalize(f.q).split(/\s+/).every((w) => hay.includes(w));
}
