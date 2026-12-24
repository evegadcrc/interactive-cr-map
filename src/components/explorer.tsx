"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Fragment, Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Card } from "@/lib/places";
import { matches, NO_FILTERS, type Filters } from "@/lib/filter";
import { CATEGORY_NAME, DICT, homePath, pagePath, placePath, SUBCATEGORY_NAME, type Lang } from "@/lib/i18n";
import { CATEGORIES, SUBCATEGORIES, type Category } from "@/lib/schema";
import { track } from "@/lib/track";
import { Header, type View } from "./header";
import { Icon } from "./icon";
import { Actions, DogSource, FeaturedSlot, Labels, Picture } from "./place-bits";
import { useFavorites } from "./use-favorites";

const MapView = dynamic(() => import("./map-view"), { ssr: false });

/** Filters live in the address, so any filtered view can be shared. */
const CHANGED = "adonde:query";
const subscribe = (fn: () => void) => {
  addEventListener("popstate", fn); addEventListener(CHANGED, fn);
  return () => { removeEventListener("popstate", fn); removeEventListener(CHANGED, fn); };
};
function parse(search: string): Filters & { place: string | null } {
  const q = new URLSearchParams(search), c = q.get("c") as Category | null;
  const category = c && CATEGORIES.includes(c) ? c : null, sub = q.get("s");
  return {
    q: q.get("q") ?? "", category, sub: category && sub && (SUBCATEGORIES[category] as readonly string[]).includes(sub) ? sub : null,
    kids: q.has("kids"), dogs: q.has("dogs"), free: q.has("free"), place: q.get("p"),
  };
}
function toQuery(f: Filters, place: string | null = null) {
  const q = new URLSearchParams();
  if (f.q) q.set("q", f.q);
  if (f.category) q.set("c", f.category);
  if (f.sub) q.set("s", f.sub);
  for (const k of ["kids", "dogs", "free"] as const) if (f[k]) q.set(k, "1");
  if (place) q.set("p", place);
  const s = q.toString();
  return s ? `?${s}` : "";
}

/** Header links change the address without a popstate, so tell the store. Kept apart so the page itself stays static. */
function QueryWatcher() {
  const q = useSearchParams();
  useEffect(() => { dispatchEvent(new Event(CHANGED)); }, [q]);
  return null;
}

const chip = "shrink-0 inline-flex min-h-10 items-center gap-1.5 rounded-md bg-white px-3 text-sm font-bold whitespace-nowrap text-forest ring-1 ring-line hover:ring-forest aria-pressed:bg-forest aria-pressed:text-white aria-pressed:ring-forest";

export function Explorer({ lang, view, cards, title }: { lang: Lang; view: View; cards: Card[]; title: string }) {
  const t = DICT[lang];
  const search = useSyncExternalStore(subscribe, () => location.search, () => "");
  const state = useMemo(() => parse(search), [search]);
  const { place: selected, ...filters } = state;
  const { favorites } = useFavorites();
  const [flat, setFlat] = useState(false);
  const [resetKey, setReset] = useState(0);
  const [listOpen, setListOpen] = useState(false);
  const card = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const deferred = useDeferredValue(state);
  const list = useMemo(
    () => cards.filter((c) => matches(c, view === "favorites" ? NO_FILTERS : deferred) && (view !== "favorites" || favorites.includes(c.id))),
    [cards, deferred, favorites, view],
  );
  const write = useCallback((f: Filters, place: string | null = null) => {
    history.replaceState(null, "", location.pathname + toQuery(f, place));
    dispatchEvent(new Event(CHANGED));
  }, []);
  const set = (patch: Partial<Filters>) => write({ ...filters, ...patch });
  const select = useCallback((id: string | null) => {
    if (id) { track("place_open", id); opener.current = document.activeElement as HTMLElement | null; setListOpen(false); }
    write(parse(location.search), id);
  }, [write, setListOpen]);
  useEffect(() => { track("visit"); }, [view]);

  const active = selected ? cards.find((c) => c.id === selected) ?? null : null;
  const activeId = active?.id;
  // Move focus into the card when it opens and back to where it was when it closes.
  useEffect(() => {
    if (!activeId || !opener.current) return;
    card.current?.focus({ preventScroll: true });
    return () => { if (opener.current?.isConnected) opener.current.focus({ preventScroll: true }); };
  }, [activeId]);
  const any = toQuery(filters) !== "";
  const query = toQuery(filters);
  const other = view === "map" ? homePath(lang === "es" ? "en" : "es") : pagePath(lang === "es" ? "en" : "es", view);
  const hasSubs = (s: string) => cards.some((c) => c.subs.includes(s));

  // On a phone, Discover hides search and filters until one is in use, to leave room for the picture.
  const controls = view !== "favorites" && (
    <div className="relative z-20 space-y-2 border-b border-line bg-paper py-2.5">
      <div className={`gap-2 px-4 ${view === "discover" && !any ? "hidden min-[900px]:flex" : "flex"}`}>
        <input type="search" value={filters.q} onChange={(e) => set({ q: e.target.value })} placeholder={t.search} aria-label={t.search}
          className="min-h-11 w-full min-w-0 rounded-md bg-white px-3 text-base ring-1 ring-line placeholder:text-soft min-[900px]:max-w-sm" />
        {any && <button className="shrink-0 px-2 text-sm font-bold underline" onClick={() => write(NO_FILTERS)}>{t.clear}</button>}
      </div>
      <div className="scroll-hide flex gap-2 overflow-x-auto px-4 py-0.5">
        {CATEGORIES.map((c) => (
          <button key={c} className={chip} aria-pressed={filters.category === c} onClick={() => set({ category: filters.category === c ? null : c, sub: null })}>
            <Icon name={c} className="size-4" />{CATEGORY_NAME[lang][c]}
          </button>
        ))}
      </div>
      <div className={`scroll-hide gap-2 overflow-x-auto px-4 py-0.5 ${view === "discover" && !any ? "hidden min-[900px]:flex" : "flex"}`}>
        {(["kids", "dogs", "free"] as const).map((k) => <button key={k} className={chip} aria-pressed={filters[k]} onClick={() => set({ [k]: !filters[k] })}>{t[k]}</button>)}
        {filters.category && SUBCATEGORIES[filters.category].filter(hasSubs).map((s) => (
          <button key={s} className={`${chip} border-l-4 border-sign`} aria-pressed={filters.sub === s} onClick={() => set({ sub: filters.sub === s ? null : s })}>{SUBCATEGORY_NAME[lang][s]}</button>
        ))}
      </div>
    </div>
  );
  const empty = <p className="p-6 text-center font-semibold text-soft">{view === "favorites" ? t.noFavorites : t.noResults}</p>;
  const count = <p aria-live="polite" className="text-sm font-semibold text-soft">{list.length} {list.length === 1 ? t.result : t.results}</p>;

  if (view === "map") return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <Suspense><QueryWatcher /></Suspense>
      <Header lang={lang} view={view} other={other} query={query} otherQuery={toQuery(filters, selected)} />
      {controls}
      <main className={`relative flex min-h-0 flex-1 ${active ? "has-card" : ""}`}>
        <h1 className="sr-only">{title}</h1>
        <section aria-label={t.results} id="place-list" className={`${listOpen ? "absolute inset-0 z-20 block bg-paper" : "hidden"} shrink-0 overflow-y-auto border-line min-[900px]:static min-[900px]:block min-[900px]:w-[380px] min-[900px]:border-r`}>
          <div className="flex items-center justify-between px-4 pt-3">{count}<button className="min-h-11 px-2 font-bold underline min-[900px]:hidden" onClick={() => setListOpen(false)}>{t.map}</button></div>
          {!list.length && empty}
          <ul className="p-2">
            {list.map((c) => (
              <li key={c.id}><button onClick={() => select(c.id)} aria-pressed={c.id === selected} className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-white aria-pressed:bg-sign">
                <Picture card={c} lang={lang} sizes="64px" className="size-16 shrink-0 rounded-md" />
                <span className="min-w-0"><span className="block font-bold">{c.name}</span><span className="block text-sm text-soft">{c.area}, {c.province}</span></span>
              </button></li>
            ))}
          </ul>
          <div className="p-4 pt-0"><FeaturedSlot lang={lang} /></div>
        </section>
        <div className="relative min-w-0 flex-1">
          <MapView cards={list} lang={lang} flat={flat} selected={selected} onSelect={select} resetKey={resetKey} />
          <div className="absolute top-3 left-3 flex gap-2">
            <button aria-expanded={listOpen} aria-controls="place-list" onClick={() => setListOpen(true)} className="min-h-11 rounded-md bg-white px-3 text-sm font-bold shadow ring-1 ring-line min-[900px]:hidden">{t.list}</button>
            <div className="flex overflow-hidden rounded-md bg-white shadow ring-1 ring-line">
              {[false, true].map((f) => <button key={String(f)} aria-pressed={flat === f} onClick={() => setFlat(f)} className="min-h-11 min-w-12 px-3 text-sm font-bold aria-pressed:bg-forest aria-pressed:text-white">{f ? t.view2d : t.view3d}</button>)}
            </div>
            <button onClick={() => { select(null); setReset((n) => n + 1); }} className="min-h-11 rounded-md bg-white px-3 text-sm font-bold shadow ring-1 ring-line">{t.reset}</button>
          </div>
          {!list.length && <div className="absolute inset-x-4 top-20 mx-auto max-w-sm rounded-lg bg-white shadow min-[900px]:hidden">{empty}</div>}
          {active && (
            <article ref={card} tabIndex={-1} aria-label={active.name} onKeyDown={(e) => { if (e.key === "Escape") select(null); }} data-testid="place-card" className="outline-none absolute inset-x-2 bottom-2 z-10 max-h-[62%] overflow-y-auto rounded-xl bg-paper p-4 shadow-xl min-[900px]:right-auto min-[900px]:left-4 min-[900px]:w-[400px] min-[900px]:bottom-4">
              <button onClick={() => select(null)} aria-label={t.close} className="absolute top-2 right-2 grid size-11 place-items-center text-2xl leading-none">×</button>
              <div className="flex gap-3 pr-10">
                <Picture card={active} lang={lang} sizes="96px" className="size-20 shrink-0 rounded-lg" />
                <div className="min-w-0"><h2 className="text-xl leading-tight font-black">{active.name}</h2><p className="text-sm text-soft">{active.area}, {active.province}</p>
                  <Link href={placePath(lang, active)} className="mt-1 inline-block py-1 font-bold text-leaf underline underline-offset-4">{t.details}</Link></div>
              </div>
              <p className="my-3 leading-snug">{lang === "es" ? active.text_es : active.text_en}</p>
              <Labels card={active} lang={lang} />
              <div className="mt-2"><DogSource card={active} lang={lang} /></div>
              <div className="mt-3"><Actions card={active} lang={lang} /></div>
            </article>
          )}
        </div>
      </main>
    </div>
  );

  if (view === "discover") return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <Suspense><QueryWatcher /></Suspense>
      <Header lang={lang} view={view} other={other} query={query} otherQuery={toQuery(filters, selected)} />
      {controls}
      <h1 className="sr-only">{title}</h1>
      <Feed key={query} cards={list} start={selected} lang={lang} empty={empty} />
    </div>
  );

  return (
    <>
      <Suspense><QueryWatcher /></Suspense>
      <Header lang={lang} view={view} other={other} query={query} />
      {controls}
      <main className="mx-auto max-w-7xl p-1 min-[900px]:p-4">
        <div className="flex items-baseline justify-between px-3 py-3"><h1 className="text-2xl font-black">{title}</h1>{count}</div>
        {!list.length && empty}
        <ul className="grid grid-cols-3 gap-1 min-[900px]:grid-cols-4 min-[900px]:gap-2 min-[1200px]:grid-cols-5">
          {list.map((c, i) => (
            <Fragment key={c.id}>
              <li><Link prefetch={false} href={view === "favorites" ? placePath(lang, c) : pagePath(lang, "discover") + toQuery(filters, c.id)} className="group relative block aspect-[4/5]">
                <Picture card={c} lang={lang} sizes="(min-width: 900px) 25vw, 33vw" className="size-full" eager={i < 6} />
                <span className="absolute inset-x-0 bottom-0 bg-forest/90 px-2 py-1.5 text-[13px] leading-tight font-bold text-white group-hover:bg-sign group-hover:text-forest">{c.name}</span>
                {c.dogs === "welcome" && <span className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-sign"><Icon name="paw" className="size-4" /><span className="sr-only">{t.dogsWelcome}</span></span>}
              </Link></li>
              {i === 8 && view === "explore" && <li className="col-span-full p-2"><FeaturedSlot lang={lang} /></li>}
            </Fragment>
          ))}
        </ul>
      </main>
    </>
  );
}

function Feed({ cards, start, lang, empty }: { cards: Card[]; start: string | null; lang: Lang; empty: React.ReactNode }) {
  const box = useRef<HTMLElement>(null);
  const t = DICT[lang];
  // Only the slides around the visible one are drawn in full; the rest hold their place.
  const [at, setAt] = useState(() => Math.max(0, cards.findIndex((c) => c.id === start)));
  const [shown, setShown] = useState(start);
  if (start !== shown) { setShown(start); const i = cards.findIndex((c) => c.id === start); if (i >= 0) setAt(i); }
  useEffect(() => {
    if (start) document.getElementById(`feed-${start}`)?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [start]);
  if (!cards.length) return <main>{empty}</main>;
  return (
    <main ref={box} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollTop / e.currentTarget.clientHeight))} tabIndex={0} aria-label={t.discover} className="min-h-0 flex-1 snap-y snap-mandatory overflow-y-auto bg-forest">
      {cards.map((c, i) => (
        <article key={c.id} id={`feed-${c.id}`} className="relative mx-auto flex h-full max-w-xl snap-start snap-always flex-col bg-paper">
          {Math.abs(i - at) > 2 ? <h2><Link prefetch={false} href={placePath(lang, c)} tabIndex={-1}>{c.name}</Link></h2> : <>
          <Picture card={c} lang={lang} sizes="(min-width: 600px) 576px, 100vw" className="min-h-0 flex-1" eager={i === 0} credit />
          <div className="max-h-[65%] space-y-3 overflow-y-auto p-4">
            <div><h2 className="text-2xl leading-tight font-black"><Link href={placePath(lang, c)}>{c.name}</Link></h2><p className="text-sm text-soft">{c.area}, {c.province}</p></div>
            <p className="leading-snug">{lang === "es" ? c.text_es : c.text_en}</p>
            <Labels card={c} lang={lang} /><DogSource card={c} lang={lang} />
            {c.videos.length > 0 && <p className="flex flex-wrap gap-3 text-sm font-bold">{c.videos.map((v) => <a key={v.url} href={v.url} onClick={() => track("video", c.id)} target="_blank" rel="noopener" className="text-leaf underline">{{ youtube: "YouTube", tiktok: "TikTok", instagram: "Instagram" }[v.platform]}: {v.author}</a>)}</p>}
            <Actions card={c} lang={lang} />
          </div></>}
        </article>
      ))}
    </main>
  );
}
