import Link from "next/link";
import { DICT, homePath, pagePath, type Lang } from "@/lib/i18n";

export type View = "map" | "explore" | "discover" | "favorites";
export function Header({ lang, view, other, query = "", otherQuery = query }: { lang: Lang; view?: View; other: string; query?: string; otherQuery?: string }) {
  const t = DICT[lang];
  const items: [View, string][] = [["map", homePath(lang)], ["explore", pagePath(lang, "explore")], ["discover", pagePath(lang, "discover")], ["favorites", pagePath(lang, "favorites")]];
  return (
    <header className="relative z-30 flex flex-wrap items-center gap-x-6 bg-forest px-4 text-white">
      <Link href={homePath(lang)} className="py-3 text-xl font-black tracking-tight text-sign">{t.site}</Link>
      <a href={other + otherQuery} hrefLang={lang === "es" ? "en" : "es"} className="ml-auto rounded px-2 py-3 text-sm font-semibold underline-offset-4 hover:underline min-[900px]:order-last">{t.language}</a>
      <nav aria-label={t.site} className="-mx-4 flex w-[calc(100%+2rem)] min-[900px]:mx-0 min-[900px]:w-auto">
        {items.map(([v, href]) => (
          <Link key={v} href={href + (v === "favorites" ? "" : query)} aria-current={v === view ? "page" : undefined}
            className="flex-1 border-b-4 border-transparent px-2 py-2.5 text-center text-sm font-bold whitespace-nowrap hover:bg-white/10 aria-[current=page]:border-sign aria-[current=page]:text-sign min-[900px]:px-4 min-[900px]:py-4">
            {t[v]}
          </Link>
        ))}
      </nav>
    </header>
  );
}
