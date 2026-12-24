// Usage: node scripts/validate-places.ts data/research/places/<file>.json [...]
import { readFileSync } from "node:fs";
import { PlaceSchema } from "../src/lib/schema.ts";
let bad = 0, n = 0;
const ids = new Set<string>();
for (const file of process.argv.slice(2)) {
  for (const raw of JSON.parse(readFileSync(file, "utf8"))) {
    n++;
    const r = PlaceSchema.safeParse(raw);
    if (!r.success) { bad++; for (const i of r.error.issues) console.log(`${file} ${raw.id}: ${i.path.join(".")} ${i.message}`); }
    if (ids.has(raw.id)) { bad++; console.log(`${file} duplicate id ${raw.id}`); }
    ids.add(raw.id);
  }
}
console.log(`${n} places, ${bad} problems`);
process.exit(bad ? 1 : 0);
