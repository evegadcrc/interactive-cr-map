import type { MetadataRoute } from "next";
import { CHECKED } from "@/lib/places";
import { categoryPath, homePath, pagePath, placePath, type Lang } from "@/lib/i18n";
import { CATEGORIES } from "@/lib/schema";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: ((l: Lang) => string)[] = [homePath, (l) => pagePath(l, "explore"), ...CATEGORIES.map((c) => (l: Lang) => categoryPath(l, c)), ...CHECKED.map((p) => (l: Lang) => placePath(l, p))];
  return pages.flatMap((path) => (["es", "en"] as const).map((l) => ({ url: SITE_URL + path(l), alternates: { languages: { "es-CR": SITE_URL + path("es"), en: SITE_URL + path("en") } } })));
}
