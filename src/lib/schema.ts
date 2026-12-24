import { z } from "zod";

export const CATEGORIES = [
  "mountains", "waterfalls", "rivers", "beaches", "parks",
  "viewpoints", "culture", "hot-springs", "pets",
] as const;

/** Subcategories are nested under exactly one category. */
export const SUBCATEGORIES = {
  mountains: ["hiking-easy", "hiking-moderate", "hiking-hard", "camping", "sunrise", "birdwatching", "biking"],
  waterfalls: ["swimming-allowed", "easy-access", "canyoning"],
  rivers: ["rafting", "tubing", "kayaking", "swimming-holes"],
  beaches: ["snorkeling", "diving", "surfing", "calm-water", "turtle-nesting"],
  parks: ["wildlife", "guided-walks", "wheelchair-access"],
  viewpoints: ["sunset", "restaurant-with-view"],
  culture: ["churches", "museums", "craft-towns", "archaeology"],
  "hot-springs": ["hot-springs-free", "hot-springs-paid", "hot-springs-family"],
  pets: ["dog-park", "dog-beach", "dog-mountain", "dog-cafe"],
} as const;

export const WARNINGS = ["4x4", "rainy-season", "strong-currents", "booking-required", "guide-required"] as const;
export const PROVINCES = ["San José", "Alajuela", "Cartago", "Heredia", "Guanacaste", "Puntarenas", "Limón"] as const;

export const ALL_SUBCATEGORIES = Object.values(SUBCATEGORIES).flat() as [string, ...string[]];

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const SourceSchema = z.object({
  name: z.string().min(2),
  url: z.url({ protocol: /^https?$/ }),
  /** When the source itself was published or updated, if it says so (YYYY, YYYY-MM or YYYY-MM-DD). */
  published: z.string().regex(/^\d{4}(-\d{2}){0,2}$/).nullable(),
  /** The day we opened the page and read it. */
  checked_on: date,
});

/** yes/no needs a source. Anything else is "unknown" with source null, shown as "not confirmed". */
const fact = <const T extends readonly [string, ...string[]]>(values: T) =>
  z.object({ value: z.enum([...values, "unknown"] as unknown as readonly [...T, "unknown"]), source: SourceSchema.nullable() })
    .refine((f) => (f.value === "unknown") === (f.source === null), "a known value needs a source, an unknown one must not have one");

const yesNo = fact(["yes", "no"]);
const text = z.object({ es: z.string().min(1), en: z.string().min(1), source: SourceSchema });

export const PlaceSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  country: z.literal("cr"),
  /** Known from map data only: nobody has checked its details. Says so on screen and stays out of search engines. */
  listed: z.literal(true).optional(),
  name: z.string().min(2),
  /** Only when English speakers use a different name. */
  name_en: z.string().nullable(),
  province: z.enum(PROVINCES),
  /** Nearest town or district. */
  area: z.string().min(2),
  lat: z.number().min(5.4).max(11.3),
  lon: z.number().min(-87.2).max(-82.5),
  /** osm: matched to OpenStreetMap. source: published by a cited page. approx: neither, shown as approximate. */
  coord_quality: z.enum(["osm", "source", "approx"]),
  coord_ref: z.string().nullable(),
  /** First one is the main category and decides the icon and URL. */
  categories: z.array(z.enum(CATEGORIES)).min(1),
  subcategories: z.array(z.object({ id: z.enum(ALL_SUBCATEGORIES), source: SourceSchema })),
  text_es: z.string().min(40).max(320),
  text_en: z.string().min(40).max(320),
  kids: yesNo,
  free: yesNo,
  dogs: fact(["welcome", "not-allowed"]),
  warnings: z.object({
    "4x4": yesNo, "rainy-season": yesNo, "strong-currents": yesNo,
    "booking-required": yesNo, "guide-required": yesNo,
  }),
  price: text.nullable(),
  hours: text.nullable(),
  official_url: z.url({ protocol: /^https?$/ }).nullable(),
  videos: z.array(z.object({ platform: z.enum(["youtube", "tiktok", "instagram"]), url: z.url({ protocol: /^https?$/ }), title: z.string(), author: z.string() })),
  links: z.array(SourceSchema),
}).superRefine((p, ctx) => {
  for (const s of p.subcategories) {
    const parent = Object.entries(SUBCATEGORIES).find(([, v]) => (v as readonly string[]).includes(s.id))![0];
    if (!(p.categories as string[]).includes(parent)) ctx.addIssue({ code: "custom", message: `subcategory ${s.id} needs category ${parent}` });
  }
  if (p.coord_quality !== "approx" && !p.coord_ref) ctx.addIssue({ code: "custom", message: "coord_ref is required unless approx" });
});

export type Place = z.infer<typeof PlaceSchema>;
export type Source = z.infer<typeof SourceSchema>;
export type Category = (typeof CATEGORIES)[number];
export type Warning = (typeof WARNINGS)[number];
