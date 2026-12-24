"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Card } from "@/lib/places";
import { matches, NO_FILTERS, type Filters } from "@/lib/filter";
import { DICT, homePath, pagePath, placePath, type Lang } from "@/lib/i18n";
import { CATEGORIES, SUBCATEGORIES, type Category } from "@/lib/schema";
import { track } from "@/lib/track";
import { Finder } from "./finder";
import { Footer, Header } from "./header";
import { Icon } from "./icon";
import { Heads, Picture, SaveButton } from "./place-bits";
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

export type View = "map" | "explore" | "discover" | "favorites";

export function Explorer({ lang, view, cards, title }: { lang: Lang; view: View; cards: Card[]; title: string }) {
  const t = DICT[lang];
  const search = useSyncExternalStore(subscribe, () => location.search, () => "");
  const state = useMemo(() => parse(search), [search]);
  const { place: selected, ...filters } = state;
  const { favorites } = useFavorites();
  const [flat, setFlat] = useState(false);
  const [away, setAway] = useState(false);
  const [resetKey, setReset] = useState(0);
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
  const select = useCallback((id: string | null) => {
    if (id) { track("place_open", id); opener.current = document.activeElement as HTMLElement | null; }
    write(parse(location.search), id);
  }, [write]);
  useEffect(() => { track("visit"); }, [view]);

  const active = selected ? cards.find((c) => c.id === selected) ?? null : null;
  const activeId = active?.id;
  // Move focus into the card when it opens and back to where it was when it closes.
  useEffect(() => {
    if (!activeId || !opener.current) return;
    card.current?.focus({ preventScroll: true });
    return () => { if (opener.current?.isConnected) opener.current.focus({ preventScroll: true }); };
  }, [activeId]);

  const [shown, endMark] = useMore(view === "map" ? 24 : 48, toQuery(filters));
  const query = toQuery(filters), o = lang === "es" ? "en" : "es";
  const other = (view === "map" ? homePath(o) : pagePath(o, view)) + (view === "favorites" ? "" : toQuery(filters, selected));
  const finder = <Finder lang={lang} filters={filters} count={list.length} hasSub={(s) => cards.some((c) => c.subs.includes(s))} onChange={(f) => write(f)} />;
  const empty = <p className="px-5 py-24 text-center text-soft">{view === "favorites" ? t.noFavorites : t.noResults}</p>;
  const tabs = (
    <nav className="fixed bottom-6 left-1/2 z-20 flex -translate-x-1/2 rounded-full bg-ink p-1 text-white shadow-[0_8px_32px_rgb(19_32_27/0.25)]">
      {([["map", homePath(lang)], ["explore", pagePath(lang, "explore")]] as const).map(([v, href]) => <Link key={v} href={href + query} aria-current={v === view ? "page" : undefined} className="press flex h-11 items-center rounded-full px-6 font-medium aria-[current=page]:bg-white aria-[current=page]:text-ink">{t[v]}</Link>)}
    </nav>
  );
  const round = "press grid size-12 place-items-center rounded-full bg-white shadow-[0_4px_24px_rgb(19_32_27/0.12)] text-small font-medium";

  if (view === "map") return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <Suspense><QueryWatcher /></Suspense>
      <Header lang={lang} other={other}><Wide>{finder}</Wide></Header>
      <main className="relative flex min-h-0 flex-1">
        <h1 className="sr-only">{title}</h1>
        <section id="place-list" aria-label={t.results} className="hidden w-[340px] shrink-0 overflow-y-auto px-8 pb-8 min-[900px]:block">
          {!list.length && empty}
          <ul className="space-y-7 pt-2">{list.slice(0, shown).map((c) => <li key={c.id}><button onClick={() => select(c.id)} aria-pressed={c.id === selected} className="zoom block w-full text-left">
            <Picture card={c} lang={lang} sizes="280px" className="aspect-[4/3] rounded-2xl" /><span className="mt-2.5 block font-medium">{c.name}</span><span className="block text-small text-soft">{c.province}</span>
          </button></li>)}</ul>
          {shown < list.length && <div ref={endMark} className="h-px" />}
        </section>
        <div className="relative min-w-0 flex-1 overflow-hidden min-[900px]:rounded-tl-3xl">
          <MapView cards={list} lang={lang} flat={flat} selected={selected} onSelect={select} onAway={setAway} resetKey={resetKey} />
          <div className="absolute inset-x-4 top-3 z-10 min-[900px]:hidden"><Narrow>{finder}</Narrow></div>
          <div className="absolute top-[76px] right-4 z-10 flex flex-col gap-2 min-[900px]:top-4">
            <button aria-label={`${t.viewSwitch} ${flat ? t.view3d : t.view2d}`} onClick={() => setFlat(!flat)} className={round}>{flat ? t.view3d : t.view2d}</button>
            {away && <button aria-label={t.reset} onClick={() => { select(null); setReset((n) => n + 1); }} className={`${round} mt-14`}><Icon name="country" /></button>}
          </div>
          {!list.length && <p className="absolute inset-x-4 top-40 z-10 mx-auto w-fit rounded-full bg-white px-5 py-3 shadow-lg min-[900px]:hidden">{t.noResults}</p>}
          {active && (
            <article ref={card} tabIndex={-1} aria-label={active.name} onKeyDown={(e) => { if (e.key === "Escape") select(null); }} data-testid="place-card" className="absolute inset-x-3 bottom-3 z-30 overflow-hidden rounded-3xl bg-white shadow-[0_12px_48px_rgb(19_32_27/0.2)] outline-none min-[900px]:right-auto min-[900px]:left-6 min-[900px]:bottom-6 min-[900px]:w-[380px]">
              <Link href={placePath(lang, active)} className="zoom block">
                <Picture card={active} lang={lang} sizes="(min-width: 900px) 380px, 100vw" className="aspect-[2/1]" eager />
                <div className="px-5 pt-4 pb-5"><h2 className="text-title">{active.name}</h2><p className="mb-2 text-small text-soft">{active.province}</p><Heads card={active} lang={lang} /></div>
              </Link>
              <button onClick={() => select(null)} aria-label={t.close} className="press absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-white"><Icon name="close" className="size-5" /></button>
            </article>
          )}
        </div>
      </main>
      {!active && tabs}
    </div>
  );

  if (view === "discover") return (
    <div className="relative h-dvh overflow-hidden bg-ink">
      <Suspense><QueryWatcher /></Suspense>
      <h1 className="sr-only">{title}</h1>
      <Link href={pagePath(lang, "explore") + query} aria-label={t.back} className="press absolute top-4 left-4 z-20 grid size-12 place-items-center rounded-full bg-white"><Icon name="back" /></Link>
      {list.length ? <Feed key={query} cards={list} start={selected} lang={lang} /> : <main className="grid h-full place-content-center gap-4 text-center text-white"><p>{t.noResults}</p><button className="press mx-auto h-12 rounded-full bg-white px-6 font-medium text-ink" onClick={() => write(NO_FILTERS)}>{t.clear}</button></main>}
    </div>
  );

  return (<>
    <Suspense><QueryWatcher /></Suspense>
    <Header lang={lang} other={other}>{view === "explore" && <Wide>{finder}</Wide>}</Header>
    {view === "explore" && <div className="sticky top-0 z-20 px-4 py-2 min-[900px]:hidden"><Narrow>{finder}</Narrow></div>}
    <main className="mx-auto max-w-[1240px] px-5 pt-3 min-[900px]:px-8 min-[900px]:pt-8">
      <h1 className={view === "explore" ? "sr-only" : "mb-8 text-[40px] leading-none"}>{title}</h1>
      {!list.length && empty}
      <ul className="grid grid-cols-2 gap-x-3 gap-y-7 min-[900px]:grid-cols-3 min-[900px]:gap-x-6 min-[900px]:gap-y-12">
        {list.slice(0, shown).map((c, i) => <li key={c.id} className="first:col-span-2"><Link prefetch={false} href={view === "favorites" ? placePath(lang, c) : pagePath(lang, "discover") + toQuery(filters, c.id)} className="zoom block">
          <Picture card={c} lang={lang} sizes={i ? "(min-width: 900px) 390px, 50vw" : "(min-width: 900px) 800px, 100vw"} className={`rounded-2xl ${i ? "aspect-[4/5]" : "aspect-[4/5] min-[900px]:aspect-[1.645]"}`} eager={i < 3} />
          <span className="mt-2.5 block leading-snug font-medium">{c.name}</span>
        </Link></li>)}
      </ul>
      {shown < list.length && <div ref={endMark} className="h-px" />}
    </main>
    <Footer lang={lang} />
    {view === "explore" && tabs}
  </>);
}

/** Shows a long list a screenful at a time; more appears before the end comes into view. Starts over when the filters change. */
function useMore(step: number, key: string) {
  const [state, set] = useState({ key, n: step });
  const n = state.key === key ? state.n : step;
  const end = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) set((s) => ({ key, n: (s.key === key ? s.n : step) + step })); }, { rootMargin: "1200px" });
    io.observe(el);
    return () => io.disconnect();
    // A new page of results moves the marker, so it is watched afresh.
  }, [key, step, n]); // eslint-disable-line react-hooks/exhaustive-deps
  return [n, end] as const;
}

/** The finder has one home on a phone and another on a wide screen; only one is ever mounted, so its dialog exists once. */
const wide = "(min-width: 900px)";
const onResize = (fn: () => void) => { const m = matchMedia(wide); m.addEventListener("change", fn); return () => m.removeEventListener("change", fn); };
const useWide = () => useSyncExternalStore(onResize, () => matchMedia(wide).matches, () => false);
function Wide({ children }: { children: React.ReactNode }) { return useWide() ? children : null; }
function Narrow({ children }: { children: React.ReactNode }) { return useWide() ? null : children; }

function Feed({ cards, start, lang }: { cards: Card[]; start: string | null; lang: Lang }) {
  const t = DICT[lang];
  // Only the slides around the visible one are drawn in full; the rest hold their place.
  const [at, setAt] = useState(() => Math.max(0, cards.findIndex((c) => c.id === start)));
  const [shown, setShown] = useState(start);
  if (start !== shown) { setShown(start); const i = cards.findIndex((c) => c.id === start); if (i >= 0) setAt(i); }
  useEffect(() => { if (start) document.getElementById(`feed-${start}`)?.scrollIntoView({ block: "start", behavior: "instant" }); }, [start]);
  return (
    <main onScroll={(e) => setAt(Math.round(e.currentTarget.scrollTop / e.currentTarget.clientHeight))} tabIndex={0} aria-label={t.discover} className="h-full snap-y snap-mandatory overflow-y-auto">
      {cards.map((c, i) => (
        <article key={c.id} id={`feed-${c.id}`} className="relative h-full snap-start snap-always">
          {Math.abs(i - at) > 2 ? <h2><Link prefetch={false} href={placePath(lang, c)} tabIndex={-1}>{c.name}</Link></h2> : <>
            <Picture card={c} lang={lang} sizes="100vw" className="size-full" eager={i === at} />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/75 to-transparent pt-40 text-white">
              <div className="pointer-events-auto mx-auto flex max-w-[1240px] items-end justify-between gap-4 px-5 pb-8 min-[900px]:px-8 min-[900px]:pb-12">
                <Link href={placePath(lang, c)} className="min-w-0"><h2 className="text-[40px] leading-[1.02] min-[900px]:text-[64px]">{c.name}</h2><p className="mt-2 mb-2">{c.province}</p><Heads card={c} lang={lang} light /></Link>
                <SaveButton id={c.id} lang={lang} className="bg-white text-ink" />
              </div>
            </div></>}
        </article>
      ))}
    </main>
  );
}
