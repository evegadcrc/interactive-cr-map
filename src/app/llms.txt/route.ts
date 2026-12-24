import { inCategory } from "@/lib/places";
import { CATEGORY_NAME, placePath } from "@/lib/i18n";
import { CATEGORIES } from "@/lib/schema";
import { SITE_URL } from "@/lib/site";

/** A plain-text index for AI assistants. */
export function GET() {
  const body = CATEGORIES.map((c) => `## ${CATEGORY_NAME.en[c]}\n\n` + inCategory(c).filter((p) => !p.listed).map((p) => `- [${p.name}](${SITE_URL}${placePath("en", p)}): ${p.province}. ${p.text_en}`).join("\n")).join("\n\n");
  return new Response(`# ¿Adónde vamos?\n\n> Places to go in Costa Rica. Each detail on a place page names its source and the date it was checked; anything unchecked says "not confirmed". Spanish pages are at the site root, English pages under /en.\n\n${body}\n`, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
