"use client";
import Image from "next/image";
import { useState } from "react";
import type { Card } from "@/lib/places";
import { CATEGORY_COLOR } from "@/lib/icons";
import { DICT, placePath, WARNING_SHORT, WARNING_TEXT, type Lang } from "@/lib/i18n";
import { hasWater } from "@/lib/filter";
import { WARNINGS } from "@/lib/schema";
import { track } from "@/lib/track";
import { Icon } from "./icon";
import { useFavorites } from "./use-favorites";

export function Picture({ card, lang, sizes, className = "", eager = false, credit = false }: { card: Card; lang: Lang; sizes: string; className?: string; eager?: boolean; credit?: boolean }) {
  const p = card.photo, c = card.categories[0];
  if (!p) return (
    <div className={`relative grid place-items-center overflow-hidden text-white ${className}`} style={{ background: CATEGORY_COLOR[c] }}>
      <Icon name={c} className="size-1/3 max-h-40 max-w-40 opacity-90" /><span className="sr-only">{DICT[lang].noPhoto}</span>
    </div>
  );
  return (
    <div className={`relative overflow-hidden bg-line ${className}`}>
      <Image src={p.src} alt={lang === "es" ? p.alt_es : p.alt_en} fill sizes={sizes} loading={eager ? "eager" : "lazy"} className="object-cover" />
      {credit && <a href={p.page_url} target="_blank" rel="noopener" className="absolute right-0 bottom-0 z-10 bg-black/65 px-2 py-1 text-xs text-white">{DICT[lang].photoBy}: {p.author}, {p.license}</a>}
    </div>
  );
}

/** Confirmed answers, plus one plain list of everything nobody has checked yet. */
export function Labels({ card, lang }: { card: Card; lang: Lang }) {
  const t = DICT[lang], w = WARNING_TEXT[lang];
  const water = hasWater(card.categories);
  const open = (["rainy-season", "booking-required", "guide-required"] as const).filter((k) => card.warnings[k] === "unknown").map((k) => WARNING_SHORT[lang][k]);
  if (card.dogs === "unknown") open.unshift(t.noDogsWord);
  return (
    <ul className="flex flex-wrap gap-1.5 text-[13px] leading-tight font-semibold">
      {WARNINGS.filter((k) => card.warnings[k] === "yes").map((k) => <li key={k} className="rounded bg-sign px-2 py-1.5 text-forest">{w[k].yes}</li>)}
      {card.warnings["4x4"] === "unknown" && <li className="rounded border border-dashed border-soft bg-white px-2 py-1.5 text-soft">{w["4x4"].unknown}</li>}
      {water && card.warnings["strong-currents"] === "unknown" && <li className="rounded border border-dashed border-soft bg-white px-2 py-1.5 text-soft">{w["strong-currents"].unknown}</li>}
      {card.dogs === "welcome" && <li className="flex items-center gap-1 rounded bg-leaf px-2 py-1.5 text-white"><Icon name="paw" className="size-3.5" />{t.dogsWelcome}</li>}
      {card.dogs === "not-allowed" && <li className="rounded bg-white px-2 py-1.5 text-alert ring-1 ring-alert">{t.dogsNo}</li>}
      {card.free === "yes" && <li className="rounded bg-white px-2 py-1.5 ring-1 ring-line">{t.free}</li>}
      {card.kids === "yes" && <li className="rounded bg-white px-2 py-1.5 ring-1 ring-line">{t.kids}</li>}
      {open.length > 0 && <li className="w-full py-0.5 font-normal text-soft">{t.unknown}: {open.join(", ")}</li>}
    </ul>
  );
}

export function DogSource({ card, lang }: { card: Card; lang: Lang }) {
  if (card.dogs !== "welcome" || !card.dogsSource) return null;
  const s = card.dogsSource, t = DICT[lang];
  return <p className="text-xs text-soft">{t.dogsWelcome}: <a className="underline" href={s.url} target="_blank" rel="noopener">{s.name}</a>, {t.checked.toLowerCase()} {s.checked_on}</p>;
}

const btn = "inline-flex min-h-11 items-center justify-center rounded-md px-3.5 text-sm font-bold";
export function Actions({ card, lang }: { card: Pick<Card, "id" | "name" | "lat" | "lon" | "categories">; lang: Lang }) {
  const t = DICT[lang];
  const { favorites, toggle } = useFavorites();
  const [copied, setCopied] = useState(false);
  const on = favorites.includes(card.id);
  const share = async () => {
    const url = location.origin + placePath(lang, card);
    track("share", card.id);
    if (navigator.share) { await navigator.share({ title: card.name, url }).catch(() => {}); return; }
    await navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(() => {});
  };
  const go = () => track("directions", card.id);
  return (
    <div className="flex flex-wrap gap-2">
      <a className={`${btn} bg-forest text-white`} onClick={go} target="_blank" rel="noopener" href={`https://www.google.com/maps/dir/?api=1&destination=${card.lat},${card.lon}`}>Google Maps</a>
      <a className={`${btn} bg-forest text-white`} onClick={go} target="_blank" rel="noopener" href={`https://waze.com/ul?ll=${card.lat},${card.lon}&navigate=yes`}>Waze</a>
      <button className={`${btn} ${on ? "bg-sign text-forest" : "bg-white text-forest ring-1 ring-forest"}`} aria-pressed={on} onClick={() => toggle(card.id)}>{on ? t.saved : t.save}</button>
      <button className={`${btn} bg-white text-forest ring-1 ring-forest`} onClick={share}><span aria-live="polite">{copied ? t.copied : t.share}</span></button>
    </div>
  );
}

export function FeaturedSlot({ lang }: { lang: Lang }) {
  const t = DICT[lang];
  return <aside className="rounded-lg border-2 border-dashed border-leaf/50 p-4 text-sm"><p className="font-bold">{t.featured} <span className="ml-1 rounded bg-forest px-1.5 py-0.5 text-xs text-white">{t.paid}</span></p><p className="mt-1 text-soft">{t.featuredEmpty}</p></aside>;
}
