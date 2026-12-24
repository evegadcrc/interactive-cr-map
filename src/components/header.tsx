import Link from "next/link";
import { DICT, homePath, pagePath, type Lang } from "@/lib/i18n";
import { Icon } from "./icon";

export function Header({ lang, other, over = false, children }: { lang: Lang; other: string; over?: boolean; children?: React.ReactNode }) {
  const t = DICT[lang];
  return (
    <header className={`z-30 flex h-16 shrink-0 items-center gap-2 px-5 min-[900px]:px-8 ${over ? "absolute inset-x-0 top-0 text-white" : "relative bg-white"}`}>
      <Link href={homePath(lang)} className="py-3 text-[19px] font-semibold tracking-[-0.03em] whitespace-nowrap">{t.site}</Link>
      <div className="mx-auto hidden min-[900px]:block">{children}</div>
      <a href={other} hrefLang={lang === "es" ? "en" : "es"} aria-label={t.language} className="ml-auto grid size-11 place-items-center text-small font-medium underline-offset-4 hover:underline min-[900px]:ml-0">{lang === "es" ? "EN" : "ES"}</a>
      <Link href={pagePath(lang, "favorites")} aria-label={t.favorites} className="press -mr-2.5 grid size-11 place-items-center"><Icon name="heart" /></Link>
    </header>
  );
}

export function Footer({ lang }: { lang: Lang }) {
  const t = DICT[lang];
  return <footer className="mx-auto flex max-w-[1240px] gap-6 px-5 pt-20 pb-28 text-small text-soft min-[900px]:px-8"><Link className="py-3 underline-offset-4 hover:underline" href={pagePath(lang, "credits")}>{t.credits}</Link></footer>;
}
