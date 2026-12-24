import { appendFile, mkdir } from "node:fs/promises";
import { z } from "zod";
import { EVENTS } from "@/lib/track";
import { getPlace } from "@/lib/places";
import { readCapped } from "@/lib/read-capped";

const Body = z.object({ event: z.enum(EVENTS), place: z.string().max(80).nullable() });

/** Local prototype: one line per event in data/events/. Swap for a hosted store before deploying. */
export async function POST(req: Request) {
  const text = await readCapped(req, 300);
  if (text === null) return new Response(null, { status: 413 });
  let json: unknown;
  try { json = JSON.parse(text); } catch { return new Response(null, { status: 400 }); }
  const r = Body.safeParse(json);
  if (!r.success || (r.data.place && !getPlace(r.data.place))) return new Response(null, { status: 400 });
  await mkdir("data/events", { recursive: true });
  await appendFile("data/events/events.ndjson", JSON.stringify({ at: new Date().toISOString(), ...r.data }) + "\n");
  return new Response(null, { status: 204 });
}
