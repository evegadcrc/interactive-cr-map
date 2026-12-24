import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CARDS, getPlace, inCategory, nearby, PLACES, toCard, type FullPlace } from "@/lib/places";
import { CATEGORY_NAME, categoryFromSlug, categoryPath, DICT, HOT_SPRING_NOTICE, homePath, pagePath, placePath, STATIC_SLUG, SUBCATEGORY_NAME, WARNING_TEXT, type Lang } from "@/lib/i18n";
import { CATEGORIES, WARNINGS, type Category, type Source } from "@/lib/schema";
import { SITE_URL } from "@/lib/site";
import { meta } from "@/lib/seo";
import { hasWater } from "@/lib/filter";
import { Explorer } from "./explorer";
import { Header, type View } from "./header";
import { TrackVisit } from "./track-visit";
import { Actions, FeaturedSlot, Labels, Picture } from "./place-bits";

const OTHER = { es: "en", en: "es" } as const;
const TITLE: Record<Lang, Record<View, string>> = {
  es: { map: "Lugares para visitar en Costa Rica: mapa de playas, cataratas y montañas", explore: "Fotos de lugares", discover: "Descubrir lugares en Costa Rica", favorites: "Lugares guardados" },
  en: { map: "Places to visit in Costa Rica: map of beaches, waterfalls and mountains", explore: "Photos of places", discover: "Discover places in Costa Rica", favorites: "Saved places" },
};
type Slug = "explore" | "discover" | "favorites";
const slugView = (lang: Lang, slug: string) => (Object.entries(STATIC_SLUG[lang]) as [Slug, string][]).find(([, s]) => s === slug)?.[0];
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
  if (v) return meta({ lang, title: `${TITLE[lang][v]} | ¿Adónde vamos?`, description: DICT[lang].tagline, paths: { es: pagePath("es", v), en: pagePath("en", v) } });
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
  if (v) return <Explorer lang={lang} view={v} cards={CARDS} title={TITLE[lang][v]} />;
  const c = categoryFromSlug(lang, slug);
  if (!c) notFound();
  return <CategoryPage lang={lang} category={c} />;
}

function CategoryPage({ lang, category }: { lang: Lang; category: Category }) {
  const t = DICT[lang], places = inCategory(category), name = CATEGORY_NAME[lang][category];
  const provinces = [...new Set(places.map((p) => p.province))].sort((a, b) => a.localeCompare(b, "es"));
  return (<>
    <TrackVisit />
    <Header lang={lang} other={categoryPath(OTHER[lang], category)} />
    <main className="mx-auto max-w-6xl px-4 pb-16">
      <Json data={{ "@context": "https://schema.org", "@type": "ItemList", name, itemListElement: places.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: SITE_URL + placePath(lang, p) })) }} />
      <h1 className="mt-8 text-4xl font-black min-[900px]:text-5xl">{lang === "es" ? `${name} en Costa Rica` : `${name} in Costa Rica`}</h1>
      <p className="mt-3"><Link className="font-bold text-leaf underline underline-offset-4" href={`${homePath(lang)}?c=${category}`}>{lang === "es" ? "Ver en el mapa" : "See on the map"}</Link></p>
      {provinces.map((pr) => (
        <section key={pr} className="mt-10"><h2 className="border-b-4 border-sign pb-1 text-2xl font-black">{pr}</h2>
          <ul className="mt-4 grid gap-6 min-[600px]:grid-cols-2 min-[900px]:grid-cols-3">{places.filter((p) => p.province === pr).map((p) => <li key={p.id}><Tile p={p} lang={lang} /></li>)}</ul></section>
      ))}
      <div className="mt-10"><FeaturedSlot lang={lang} /></div>
      <nav className="mt-10 flex flex-wrap gap-x-5 gap-y-2">{CATEGORIES.filter((c) => c !== category).map((c) => <Link key={c} className="py-1 font-semibold underline" href={categoryPath(lang, c)}>{CATEGORY_NAME[lang][c]}</Link>)}</nav>
      <p className="sr-only">{t.site}</p>
    </main>
  </>);
}

function Tile({ p, lang }: { p: FullPlace; lang: Lang }) {
  return (<Link href={placePath(lang, p)} className="group block">
    <Picture card={toCard(p)} lang={lang} sizes="(min-width: 900px) 33vw, 100vw" className="aspect-[3/2] rounded-lg" />
    <h3 className="mt-2 text-lg font-bold group-hover:underline">{p.name}</h3><p className="text-sm text-soft">{p.area}, {p.province}</p>
    <p className="mt-1 text-[15px] leading-snug">{lang === "es" ? p.text_es : p.text_en}</p>
  </Link>);
}

/* Place */
export const placeParams = (lang: Lang) => PLACES.map((p) => ({ category: placePath(lang, p).split("/").at(-2)!, place: p.id }));
export function placeMeta(lang: Lang, category: string, id: string): Metadata {
  const p = find(lang, category, id);
  if (!p) return {};
  return meta({
    lang, title: `${lang === "en" && p.name_en ? p.name_en : p.name}, ${p.province} | ¿Adónde vamos?`, description: lang === "es" ? p.text_es : p.text_en,
    paths: { es: placePath("es", p), en: placePath("en", p) },
    image: p.photo ? { url: p.photo.src, width: p.photo.width, height: p.photo.height, alt: lang === "es" ? p.photo.alt_es : p.photo.alt_en } : undefined,
  });
}

function Cite({ s, lang }: { s: Source | null; lang: Lang }) {
  if (!s) return null;
  const t = DICT[lang];
  return <span className="block text-xs text-soft">{t.source}: <a className="underline" href={s.url} target="_blank" rel="noopener">{s.name}</a>. {t.checked} {s.checked_on}{s.published ? `. ${t.published} ${s.published}` : ""}</span>;
}

export function PlacePage({ lang, category, id }: { lang: Lang; category: string; id: string }) {
  const p = find(lang, category, id);
  if (!p) notFound();
  const t = DICT[lang], w = WARNING_TEXT[lang], card = toCard(p), main = p.categories[0];
  const rows: [string, string, Source | null][] = [
    ...WARNINGS.filter((k) => k !== "strong-currents" || hasWater(p.categories) || p.warnings[k].value !== "unknown").map((k) => [w[k][p.warnings[k].value], p.warnings[k].value, p.warnings[k].source] as [string, string, Source | null]),
    [{ welcome: t.dogsWelcome, "not-allowed": t.dogsNo, unknown: t.dogsUnknown }[p.dogs.value], p.dogs.value, p.dogs.source],
    [`${t.kids}: ${t[p.kids.value].toLowerCase()}`, p.kids.value, p.kids.source],
    [`${t.free}: ${t[p.free.value].toLowerCase()}`, p.free.value, p.free.source],
  ];
  return (<>
    <TrackVisit place={p.id} />
    <Header lang={lang} other={placePath(OTHER[lang], p)} />
    <main className="mx-auto max-w-5xl pb-16">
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
      <Picture card={card} lang={lang} sizes="(min-width: 1024px) 1024px, 100vw" className="h-[42vh] min-h-64 min-[1024px]:mt-4 min-[1024px]:rounded-xl" eager credit />
      <div className="grid gap-10 px-4 pt-6 min-[900px]:grid-cols-[1.2fr_1fr]">
        <div>
          <Link href={categoryPath(lang, main)} className="inline-block py-1 font-bold text-leaf underline underline-offset-4">{CATEGORY_NAME[lang][main]}</Link>
          <h1 className="mt-1 text-4xl leading-none font-black min-[900px]:text-5xl">{p.name}</h1>
          <p className="mt-2 text-soft">{lang === "en" && p.name_en ? `${p.name_en}. ` : ""}{p.area}, {p.province}{card.approx ? `. ${t.approx}` : ""}</p>
          <p className="mt-5 text-lg leading-relaxed">{lang === "es" ? p.text_es : p.text_en}</p>
          <div className="mt-5"><Labels card={card} lang={lang} /></div>
          <div className="mt-5"><Actions card={{ id: p.id, name: p.name, lat: p.lat, lon: p.lon, categories: p.categories }} lang={lang} /></div>
          <p className="mt-3"><Link className="py-1 font-bold underline underline-offset-4" href={`${homePath(lang)}?p=${p.id}`}>{t.goMap}</Link></p>
          {p.subcategories.length > 0 && <ul className="mt-5 flex flex-wrap gap-2 text-sm">{p.subcategories.map((s) => <li key={s.id} className="rounded border border-line bg-white px-2 py-1"><a href={s.source.url} title={s.source.name} target="_blank" rel="noopener">{SUBCATEGORY_NAME[lang][s.id]}</a></li>)}</ul>}
          {p.videos.length > 0 && <section className="mt-8"><h2 className="text-xl font-black">{t.videos}</h2><ul className="mt-2 space-y-2">{p.videos.map((v) => <li key={v.url}><a className="underline" href={v.url} target="_blank" rel="noopener">{v.title}</a> <span className="text-sm text-soft">{v.author}, {v.platform}</span></li>)}</ul></section>}
          {p.links.length > 0 && <section className="mt-8"><h2 className="text-xl font-black">{t.links}</h2><ul className="mt-2 space-y-2">{p.links.map((l) => <li key={l.url}><a className="underline" href={l.url} target="_blank" rel="noopener">{l.name}</a></li>)}</ul></section>}
        </div>
        <section><h2 className="text-xl font-black">{t.before}</h2>
          {p.categories.includes("hot-springs") && <div className="mt-3 rounded-lg bg-sign p-4"><p className="font-bold">{HOT_SPRING_NOTICE[lang]}</p><Cite s={HOT_SPRING_NOTICE.source} lang={lang} /></div>}
          <dl className="mt-3 divide-y divide-line border-y border-line">
            {(["price", "hours"] as const).map((k) => <div key={k} className="py-3"><dt className="font-bold">{t[k]}</dt><dd className={p[k] ? "" : "text-soft"}>{p[k]?.[lang] ?? t.unknown}<Cite s={p[k]?.source ?? null} lang={lang} /></dd></div>)}
          </dl>
          <ul className="divide-y divide-line">{rows.map(([label, value, source]) => <li key={label} className="py-3"><span className={value === "unknown" ? "text-soft" : "font-bold"}>{label}</span><Cite s={source} lang={lang} /></li>)}</ul>
          <div className="mt-6"><FeaturedSlot lang={lang} /></div>
        </section>
      </div>
      <section className="mt-12 px-4"><h2 className="text-2xl font-black">{t.nearby}</h2><ul className="mt-4 grid grid-cols-2 gap-4 min-[900px]:grid-cols-4">{nearby(p).map((q) => <li key={q.id}><Link href={placePath(lang, q)} className="group block"><Picture card={toCard(q)} lang={lang} sizes="(min-width: 900px) 25vw, 50vw" className="aspect-square rounded-lg" /><span className="mt-2 block leading-tight font-bold group-hover:underline">{q.name}</span></Link></li>)}</ul></section>
    </main>
  </>);
}

export function NotFoundPage() {
  return (<><Header lang="es" other={homePath("en")} /><main className="px-4 py-24 text-center">
    <h1 className="text-3xl font-black">{DICT.es.notFound}</h1><Link className="mt-3 inline-block py-2 font-bold underline" href={homePath("es")}>{DICT.es.goMap}</Link>
    <div lang="en" className="mt-10"><p className="text-xl font-bold">{DICT.en.notFound}</p><a className="mt-2 inline-block py-2 font-bold underline" href={homePath("en")}>{DICT.en.goMap}</a></div>
  </main></>);
}
