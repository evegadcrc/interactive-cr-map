// Usage: node scripts/build-data.ts
// Merges data/research/places/*.json with data/photos.json into data/build/places.json.
// With no research files yet, falls back to the prototype list with every detail unknown.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { hasWater } from "../src/lib/filter.ts";
import { PlaceSchema, WARNINGS, type Place } from "../src/lib/schema.ts";

const read = (f: string) => JSON.parse(readFileSync(f, "utf8"));
const dir = "data/research/places";
const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).sort() : [];
const photos = existsSync("data/photos.json") ? read("data/photos.json") : {};
const unknown = { value: "unknown", source: null };

let input: unknown[] = files.flatMap((f) => read(`${dir}/${f}`));
if (process.argv.includes("--prototype") || !input.length) {
  console.log("Using the unverified prototype list.");
  input = read("data/raw/prototype-places.json").places.map((p: Record<string, unknown>) => ({
    id: p.id, country: "cr", name: p.name, name_en: null, province: p.province, area: p.province, lat: p.lat, lon: p.lon,
    coord_quality: "approx", coord_ref: null, categories: p.categories, subcategories: [], text_es: p.text_es, text_en: p.text_en,
    kids: unknown, free: unknown, dogs: unknown, warnings: Object.fromEntries(WARNINGS.map((w) => [w, unknown])),
    price: null, hours: null, official_url: null, videos: [], links: [],
  }));
}

const YEAR = 365 * 864e5;
const seen = new Map<string, Place>();
let problems = 0, stale = 0;
for (const item of input) {
  const r = PlaceSchema.safeParse(item);
  if (!r.success) { problems++; console.log((item as { id?: string }).id, r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")); continue; }
  const p = r.data;
  if (seen.has(p.id)) { problems++; console.log(`duplicate id ${p.id}, kept the first`); continue; }
  // Spec: details checked more than 12 months ago go back to "not confirmed".
  for (const f of [p.kids, p.free, p.dogs, ...Object.values(p.warnings)] as { value: string; source: { checked_on: string } | null }[]) {
    if (f.source && Date.now() - Date.parse(f.source.checked_on) > YEAR) { f.value = "unknown"; f.source = null; stale++; }
  }
  const old = (s: { checked_on: string }) => Date.now() - Date.parse(s.checked_on) > YEAR;
  if (p.price && old(p.price.source)) { p.price = null; stale++; }
  if (p.hours && old(p.hours.source)) { p.hours = null; stale++; }
  if (p.warnings["strong-currents"].value === "yes" && p.kids.value === "yes" && hasWater(p.categories)) {
    console.log(`${p.id}: "good for kids" reset, strong currents reported`);
    p.kids = { value: "unknown", source: null };
  }
  // Never suggest a swim where a source reports strong currents.
  const swim = ["swimming-allowed", "swimming-holes", "calm-water"];
  p.subcategories = p.subcategories.filter((s) => {
    const risky = p.warnings["strong-currents"].value === "yes" && swim.includes(s.id);
    if (risky) console.log(`${p.id}: dropped ${s.id}, strong currents reported`);
    return !risky && !old(s.source);
  });
  seen.set(p.id, p);
}
mkdirSync("data/build", { recursive: true });
const out = [...seen.values()].sort((a, b) => a.name.localeCompare(b.name, "es")).map((p) => ({ ...p, photo: photos[p.id] ?? null }));
writeFileSync("data/build/places.json", JSON.stringify(out, null, 1));
console.log(`${out.length} places, ${problems} problems, ${stale} stale details reset`);
process.exit(problems ? 1 : 0);
