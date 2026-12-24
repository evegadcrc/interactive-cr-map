import type { Metadata } from "next";
import { IS_PUBLIC, SITE_URL } from "./site";
import type { Lang } from "./i18n";

export function meta({ lang, title, description, paths, image, hidden = false }: { lang: Lang; title: string; description: string; paths: Record<Lang, string>; image?: { url: string; width: number; height: number; alt: string }; hidden?: boolean }): Metadata {
  return {
    metadataBase: new URL(SITE_URL), title, description,
    alternates: { canonical: paths[lang], languages: { "es-CR": paths.es, en: paths.en, "x-default": paths.es } },
    robots: !IS_PUBLIC ? { index: false, follow: false } : hidden ? { index: false, follow: true } : undefined,
    openGraph: { title, description, url: paths[lang], siteName: "¿Adónde vamos?", locale: lang === "es" ? "es_CR" : "en_US", type: "website", images: [image ?? { url: "/og.png", width: 1200, height: 630, alt: "¿Adónde vamos?" }] },
    twitter: { card: "summary_large_image" },
  };
}
