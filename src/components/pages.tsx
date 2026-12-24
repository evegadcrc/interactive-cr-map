import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { byPicture, CARDS, getPlace, inCategory, nearby, PLACES, toCard, type FullPlace } from "@/lib/places";
import { CATEGORY_NAME, categoryFromSlug, categoryPath, DICT, HOT_SPRING_NOTICE, homePath, pagePath, placePath, STATIC_SLUG, WARNING_SHORT, WARNING_TEXT, type Lang } from "@/lib/i18n";
import { CATEGORIES, WARNINGS, type Category, type Source } from "@/lib/schema";
import { SITE_URL } from "@/lib/site";
import { meta } from "@/lib/seo";
import { Explorer, type View } from "./explorer";
import { Footer, Header } from "./header";
import { TrackVisit } from "./track-visit";
import { openQuestions } from "@/lib/open-questions";
import { Actions, Picture, Warnings } from "./place-bits";

const OTHER = { es: "en", en: "es" } as const;
const TITLE: Record<Lang, Record<View, string>> = {
  es: { map: "Lugares para visitar en Costa Rica: mapa de playas, cataratas y montañas", explore: "Fotos de lugares en Costa Rica", discover: "Descubrir lugares en Costa Rica", favorites: "Lugares guardados" },
  en: { map: "Places to visit in Costa Rica: map of beaches, waterfalls and mountains", explore: "Photos of places in Costa Rica", discover: "Discover places in Costa Rica", favorites: "Saved places" },
};
type Slug = Exclude<View, "map">;
const slugView = (lang: Lang, slug: string) => (Object.entries(STATIC_SLUG[lang]) as [Slug | "credits", string][]).find(([, s]) => s === slug)?.[0];
const find = (lang: Lang, category: string, id: string) => {
  const p = getPlace(id), c = categoryFromSlug(lang, category);
  return p && c === p.categories[0] ? p : null;
};

function Json({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

/* Home */
export const homeMeta = (lang: Lang) => meta({ lang, title: TITLE[lang].map, description: DICT[lang].tagline, paths: { es: homePath("es"), en: homePath("en") } });
export function HomePage({ lang }: { lang: Lang }) {
  return (<>
    <Json data={{ "@context": "https://schema.org", "@type": "WebSite", name: DICT[lang].site, url: SITE_URL + homePath(lang), inLanguage: lang }} />
    <Explorer lang={lang} view="map" cards={CARDS} title={TITLE[lang].map} />
    <noscript><ul>{CATEGORIES.map((c) => <li key={c}><a href={categoryPath(lang, c)}>{CATEGORY_NAME[lang][c]}</a></li>)}</ul></noscript>
  </>);
}

/* /fotos, /descubrir, /guardados and one page per category */
export const slugParams = (lang: Lang) => [...Object.values(STATIC_SLUG[lang]), ...CATEGORIES.map((c) => categoryPath(lang, c).split("/").pop()!)].map((category) => ({ category }));
export function slugMeta(lang: Lang, slug: string): Metadata {
  const v = slugView(lang, slug);
  if (v) return meta({ lang, title: `${v === "credits" ? DICT[lang].credits : TITLE[lang][v]} | ¿Adónde vamos?`, description: DICT[lang].tagline, paths: { es: pagePath("es", v), en: pagePath("en", v) } });
  const c = categoryFromSlug(lang, slug);
  if (!c) return {};
  const n = inCategory(c).length, name = CATEGORY_NAME[lang][c];
  return meta({
    lang, paths: { es: categoryPath("es", c), en: categoryPath("en", c) },
    title: lang === "es" ? `${name} en Costa Rica: ${n} lugares | ¿Adónde vamos?` : `${name} in Costa Rica: ${n} places | ¿Adónde vamos?`,
    description: lang === "es" ? `${n} lugares por provincia, con acceso, precio y si se permiten perros, cada dato con su fuente.` : `${n} places by province, with access, price and dog rules, each with its source.`,
  });
}
export function SlugPage({ lang, slug }: { lang: Lang; slug: string }) {
  const v = slugView(lang, slug);
  if (v === "credits") return <CreditsPage lang={lang} />;
  if (v) return <Explorer lang={lang} view={v} cards={CARDS} title={TITLE[lang][v]} />;
  const c = categoryFromSlug(lang, slug);
  if (!c) notFound();
  return <CategoryPage lang={lang} category={c} />;
}

function CategoryPage({ lang, category }: { lang: Lang; category: Category }) {
  const t = DICT[lang], places = byPicture(inCategory(category)), name = CATEGORY_NAME[lang][category];
  return (<>
    <TrackVisit />
    <Header lang={lang} other={categoryPath(OTHER[lang], category)} />
    <main className="mx-auto max-w-[1240px] px-5 min-[900px]:px-8">
      <Json data={{ "@context": "https://schema.org", "@type": "ItemList", name, itemListElement: places.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: SITE_URL + placePath(lang, p) })) }} />
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3 pt-8 pb-8 min-[900px]:pt-16 min-[900px]:pb-12">
        <h1 className="text-[40px] leading-none min-[900px]:text-[64px]"><span className="sr-only">{lang === "es" ? "Lugares en Costa Rica: " : "Places in Costa Rica: "}</span>{name}</h1>
        <Link className="py-2 underline decoration-line underline-offset-8 hover:decoration-ink" href={`${homePath(lang)}?c=${category}`}>{t.goMap}</Link>
      </div>
      <Tiles places={places} lang={lang} />
    </main>
    <Footer lang={lang} />
  </>);
}

function Tiles({ places, lang, row = false }: { places: FullPlace[]; lang: Lang; row?: boolean }) {
  return <ul className={`${row ? "min-[900px]:grid-cols-4" : "min-[900px]:grid-cols-3"} grid grid-cols-2 gap-x-3 gap-y-7 min-[900px]:gap-x-6 min-[900px]:gap-y-12`}>{places.map((p) => <li key={p.id}><Link prefetch={false} href={placePath(lang, p)} className="zoom block">
    <Picture card={toCard(p)} lang={lang} sizes="(min-width: 900px) 390px, 50vw" className="aspect-[4/5] rounded-2xl" />
    <h3 className="mt-2.5 leading-snug tracking-normal">{p.name}</h3><p className="text-small text-soft">{p.province}</p>
  </Link></li>)}</ul>;
}

function CreditsPage({ lang }: { lang: Lang }) {
  return (<>
    <Header lang={lang} other={pagePath(OTHER[lang], "credits")} />
    <main className="mx-auto max-w-[760px] px-5 pt-8 min-[900px]:pt-16"><h1 className="mb-8 text-[40px] leading-none">{DICT[lang].credits}</h1>
      <ul className="divide-y divide-line">{PLACES.filter((p) => p.photo).map((p) => <li key={p.id} className="flex flex-wrap justify-between gap-x-6 py-3"><Link href={placePath(lang, p)}>{p.name}</Link><PhotoCredit p={p} /></li>)}</ul>
      <p className="mt-8 text-small text-soft">{DICT[lang].terrain}: <a className="underline decoration-line underline-offset-4 hover:decoration-ink" href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles</a>, Mapzen, AWS.</p>
      <p className="mt-2 text-small text-soft">{DICT[lang].satellite}: <a className="underline decoration-line underline-offset-4 hover:decoration-ink" href="https://cloudless.eox.at" target="_blank" rel="noopener">Sentinel-2 cloudless</a>, EOX IT Services GmbH, <a className="underline decoration-line underline-offset-4 hover:decoration-ink" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> (Copernicus Sentinel 2016).</p>
      <p className="mt-2 text-small text-soft">{lang === "es" ? "Lugares y ubicaciones" : "Places and locations"}: <a className="underline decoration-line underline-offset-4 hover:decoration-ink" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>, ODbL.</p>
    </main><Footer lang={lang} />
  </>);
}

function PhotoCredit({ p }: { p: FullPlace }) {
  const f = p.photo!, a = "underline decoration-line underline-offset-4 hover:decoration-ink";
  return <span className="text-small text-soft"><a className={a} href={f.page_url} target="_blank" rel="noopener">{f.author}</a>, <a className={a} href={f.license_url} target="_blank" rel="noopener">{f.license}</a></span>;
}

/* Place */
export const placeParams = (lang: Lang) => PLACES.map((p) => ({ category: placePath(lang, p).split("/").at(-2)!, place: p.id }));
export function placeMeta(lang: Lang, category: string, id: string): Metadata {
  const p = find(lang, category, id);
  if (!p) return {};
  return meta({
    lang, title: `${lang === "en" && p.name_en ? p.name_en : p.name}, ${p.province} | ¿Adónde vamos?`, description: lang === "es" ? p.text_es : p.text_en,
    paths: { es: placePath("es", p), en: placePath("en", p) }, hidden: p.listed,
    image: p.photo ? { url: p.photo.src, width: p.photo.width, height: p.photo.height, alt: lang === "es" ? p.photo.alt_es : p.photo.alt_en } : undefined,
  });
}

type Row = { label: string; text: string; warn?: boolean; note?: Source; source: Source };

/** Only what is known. Everything else goes in one line under the list. */
function facts(p: FullPlace, lang: Lang): Row[] {
  const t = DICT[lang], rows: Row[] = [];
  for (const k of WARNINGS) { const f = p.warnings[k]; if (f.source) rows.push({ label: WARNING_SHORT[lang][k], text: WARNING_TEXT[lang][k][f.value], warn: f.value === "yes", source: f.source }); }
  rows.sort((a, b) => Number(b.warn) - Number(a.warn));
  for (const k of ["price", "hours"] as const) { const f = p[k]; if (f) rows.push({ label: t[k], text: f[lang], source: f.source }); }
  if (!p.price && p.free.source && p.free.value === "yes") rows.push({ label: t.price, text: t.free, source: p.free.source });
  if (p.dogs.source) rows.push({ label: t.dogsWord, text: p.dogs.value === "welcome" ? t.dogsWelcome : t.dogsNo, note: p.dogs.value === "welcome" ? p.dogs.source : undefined, source: p.dogs.source });
  if (p.kids.source) rows.push({ label: t.kids, text: t[p.kids.value], source: p.kids.source });
  return rows;
}

export function PlacePage({ lang, category, id }: { lang: Lang; category: string; id: string }) {
  const p = find(lang, category, id);
  if (!p) notFound();
  const t = DICT[lang], card = toCard(p), main = p.categories[0], rows = facts(p, lang), hot = p.categories.includes("hot-springs");
  const open = [...openQuestions(card, lang), ...(!p.price && p.free.value !== "yes" ? [t.price.toLowerCase()] : []), ...(!p.hours ? [t.hours.toLowerCase()] : []), ...(p.kids.value === "unknown" ? [lang === "es" ? "si es para niños" : "good for kids"] : [])];
  const sources = [...new Map([...(p.official_url ? [{ name: new URL(p.official_url).hostname.replace(/^www\./, ""), url: p.official_url, checked_on: "", published: null }] : []), ...rows.map((r) => r.source), ...p.subcategories.map((s) => s.source), ...(hot ? [HOT_SPRING_NOTICE.source] : []), ...p.links].map((s) => [s.url, s])).values()];
  return (<>
    <TrackVisit place={p.id} />
    <main>
      <Json data={[{
        "@context": "https://schema.org", "@type": main === "beaches" ? "Beach" : main === "parks" ? "Park" : "TouristAttraction", name: p.name, ...(p.name_en && { alternateName: p.name_en }),
        description: lang === "es" ? p.text_es : p.text_en, url: SITE_URL + placePath(lang, p), geo: { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lon },
        address: { "@type": "PostalAddress", addressRegion: p.province, addressLocality: p.area, addressCountry: "CR" },
        ...(p.photo && { image: SITE_URL + p.photo.src }), ...(p.free.value !== "unknown" && { isAccessibleForFree: p.free.value === "yes" }), ...(p.official_url && { sameAs: p.official_url }),
      }, {
        "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: t.site, item: SITE_URL + homePath(lang) },
          { "@type": "ListItem", position: 2, name: CATEGORY_NAME[lang][main], item: SITE_URL + categoryPath(lang, main) },
          { "@type": "ListItem", position: 3, name: p.name, item: SITE_URL + placePath(lang, p) }],
      }]} />
      <div className="relative">
        <Header lang={lang} other={placePath(OTHER[lang], p)} over />
        <Picture card={card} lang={lang} sizes="100vw" className="h-[48dvh] min-h-[300px] min-[900px]:h-[70dvh]" eager />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-ink/80 via-ink/68 via-35% to-transparent" />
      </div>
      <div className="mx-auto grid max-w-[1240px] gap-x-20 px-5 pt-8 min-[900px]:grid-cols-[1.15fr_1fr] min-[900px]:px-8 min-[900px]:pt-14">
        <div>
          <h1 className="text-[40px] leading-[1.02] min-[900px]:text-[64px]">{lang === "en" && p.name_en ? p.name_en : p.name}</h1>
          <p className="mt-3 text-soft">{p.area.includes(p.province) ? p.area : `${p.area}, ${p.province}`}</p>
          <p className="mt-6 max-w-[34em] text-[19px] leading-[1.55]">{lang === "es" ? p.text_es : p.text_en}</p>
          <Warnings card={card} lang={lang} className="mt-5 min-[900px]:hidden" />
          <div className="mt-8"><Actions card={{ id: p.id, name: p.name, lat: p.lat, lon: p.lon, categories: p.categories }} lang={lang} />{card.approx && <p className="mt-3 text-small text-soft">{t.approx}</p>}</div>
        </div>
        <section className="mt-14 min-[900px]:mt-3"><h2 className="text-title">{t.before}</h2>
          {hot && <p className="mt-4 text-warn">{HOT_SPRING_NOTICE[lang]}</p>}
          <dl className="mt-4 divide-y divide-line border-y border-line">{rows.map((r) => <div key={r.label} className="grid grid-cols-[7.5rem_1fr] gap-4 py-3.5"><dt className="text-soft first-letter:uppercase">{r.label}</dt><dd className={r.warn ? "font-medium text-warn" : ""}>{r.text}{r.note && <a className="block text-small text-soft underline decoration-line underline-offset-4" href={r.note.url} target="_blank" rel="noopener">{r.note.name}, {t.checked} {r.note.checked_on}</a>}</dd></div>)}</dl>
          {open.length > 0 && <p className="mt-4 text-small text-soft">{t.unknown}: {open.join(", ")}.</p>}
          <details className="mt-3 text-small"><summary className="py-2 underline decoration-line underline-offset-4 hover:decoration-ink">{t.sources}</summary>
            <ul className="mt-2 space-y-2 text-soft">{sources.map((s) => <li key={s.url}><a className="text-ink underline decoration-line underline-offset-4" href={s.url} target="_blank" rel="noopener">{s.name}</a>{s.published ? `, ${t.published} ${s.published}` : ""}{s.checked_on ? `, ${t.checked} ${s.checked_on}` : ""}</li>)}
              {p.photo && <li>{t.photoBy}: <PhotoCredit p={p} /></li>}</ul></details>
        </section>
      </div>
      <section className="mx-auto max-w-[1240px] px-5 pt-20 min-[900px]:px-8 min-[900px]:pt-32"><div className="mb-6 flex items-baseline justify-between"><h2 className="text-title">{t.nearby}</h2><Link className="py-2 underline decoration-line underline-offset-8 hover:decoration-ink" href={`${homePath(lang)}?p=${p.id}`}>{t.goMap}</Link></div>
        <Tiles places={nearby(p)} lang={lang} row />
        <Link href={categoryPath(lang, main)} className="mt-12 inline-block py-2 underline decoration-line underline-offset-8 hover:decoration-ink">{t.more} {CATEGORY_NAME[lang][main]}</Link>
      </section>
    </main>
    <Footer lang={lang} />
  </>);
}

export function NotFoundPage() {
  return (<><Header lang="es" other={homePath("en")} /><main className="px-5 py-32 text-center">
    <h1 className="text-[40px] leading-none">{DICT.es.notFound}</h1><Link className="mt-4 inline-block py-2 underline underline-offset-8" href={homePath("es")}>{DICT.es.home}</Link>
    <div lang="en" className="mt-12 text-soft"><p>{DICT.en.notFound}</p><a className="inline-block py-2 underline underline-offset-8" href={homePath("en")}>{DICT.en.home}</a></div>
  </main></>);
}
