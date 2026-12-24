"use client";
import Image from "next/image";
import { useState } from "react";
import type { Card } from "@/lib/places";
import { hasWater } from "@/lib/filter";
import { DICT, HOT_SPRING_NOTICE, placePath, WARNING_SHORT, WARNING_TEXT, type Lang } from "@/lib/i18n";
import { WARNINGS } from "@/lib/schema";
import { track } from "@/lib/track";
import { Icon } from "./icon";
import { useFavorites } from "./use-favorites";

/** The place's photo or, without one, the real relief of the land around it. */
export function Picture({ card, lang, sizes, className = "", eager = false }: { card: Pick<Card, "id" | "photo" | "name" | "categories">; lang: Lang; sizes: string; className?: string; eager?: boolean }) {
  const p = card.photo;
  return (
    <div className={`relative overflow-hidden bg-line ${className}`}>
      <Image src={p?.src ?? `/terrain/${card.id}.webp`} alt={p ? (lang === "es" ? p.alt_es : p.alt_en) : `${card.name}. ${DICT[lang][card.categories[0] === "beaches" ? "satellite" : "terrain"]}`} fill sizes={sizes} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} className="object-cover" />
    </div>
  );
}

function confirmed(card: Pick<Card, "warnings" | "categories">, lang: Lang) {
  const list: string[] = WARNINGS.filter((k) => card.warnings[k] === "yes").map((k) => WARNING_TEXT[lang][k].yes);
  if (card.categories.includes("hot-springs")) list.unshift(HOT_SPRING_NOTICE.short[lang]);
  return list;
}

/** Confirmed warnings only, for right above the directions button on a phone. */
export function Warnings({ card, lang, className = "" }: { card: Pick<Card, "warnings" | "categories">; lang: Lang; className?: string }) {
  const list = confirmed(card, lang);
  return list.length ? <ul data-testid="warnings" className={`font-medium text-warn ${className}`}>{list.map((w) => <li key={w}>{w}</li>)}</ul> : null;
}

/** Confirmed warnings always show in full. Access and swimming safety are named when unknown; the page lists the rest. */
export function Heads({ card, lang, light = false }: { card: Card; lang: Lang; light?: boolean }) {
  const yes = confirmed(card, lang);
  const open: string[] = (["4x4", "strong-currents"] as const).filter((k) => card.warnings[k] === "unknown" && (k === "4x4" || hasWater(card.categories))).map((k) => WARNING_SHORT[lang][k]);
  if (card.listed) open.push(DICT[lang].openToPublic);
  return (
    <div className="space-y-0.5 text-small">
      {yes.length > 0 && <ul className={`font-medium ${light ? "text-body text-[#ffd2b8]" : "text-warn"}`}>{yes.map((w) => <li key={w}>{w}</li>)}</ul>}
      {open.length > 0 && <p className={light ? "text-white/85" : "text-soft"}>{DICT[lang].unknown}: {open.join(", ")}</p>}
    </div>
  );
}

export function SaveButton({ id, lang, className = "" }: { id: string; lang: Lang; className?: string }) {
  const { favorites, toggle } = useFavorites(), on = favorites.includes(id), t = DICT[lang];
  return <button aria-pressed={on} aria-label={on ? t.saved : t.save} onClick={() => toggle(id)} className={`press grid size-12 shrink-0 place-items-center rounded-full ${className}`}><Icon name="heart" filled={on} /></button>;
}

export function Actions({ card, lang }: { card: Pick<Card, "id" | "name" | "lat" | "lon" | "categories">; lang: Lang }) {
  const t = DICT[lang], [copied, setCopied] = useState(false);
  const share = async () => {
    const url = location.origin + placePath(lang, card);
    track("share", card.id);
    if (navigator.share) { await navigator.share({ title: card.name, url }).catch(() => {}); return; }
    await navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(() => {});
  };
  const app = "flex min-h-12 items-center px-5 hover:bg-line/60";
  return (
    <div className="flex items-center gap-2">
      <details className="group relative" onKeyDown={(e) => { if (e.key === "Escape") e.currentTarget.open = false; }}>
        <summary className="press flex h-12 items-center rounded-full bg-ink px-7 font-medium text-white hover:bg-ink/85">{t.directions}</summary>
        <div className="absolute bottom-14 left-0 z-10 w-44 overflow-hidden rounded-2xl bg-white shadow-[0_8px_40px_rgb(19_32_27/0.18)]">
          <a className={app} onClick={() => track("directions", card.id)} target="_blank" rel="noopener" href={`https://www.google.com/maps/dir/?api=1&destination=${card.lat},${card.lon}`}>Google Maps</a>
          <a className={app} onClick={() => track("directions", card.id)} target="_blank" rel="noopener" href={`https://waze.com/ul?ll=${card.lat},${card.lon}&navigate=yes`}>Waze</a>
        </div>
      </details>
      <SaveButton id={card.id} lang={lang} className="hover:bg-line/60" />
      <button aria-label={t.share} onClick={share} className="press grid size-12 place-items-center rounded-full hover:bg-line/60"><Icon name="share" /></button>
      <span aria-live="polite" className="text-small text-soft">{copied ? t.copied : ""}</span>
    </div>
  );
}
