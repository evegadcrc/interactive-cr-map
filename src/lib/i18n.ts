import type { Category, Warning } from "./schema";

export const LANGS = ["es", "en"] as const;
export type Lang = (typeof LANGS)[number];

/** URL slugs per language. Spanish lives at the root, English under /en. */
export const CATEGORY_SLUG: Record<Lang, Record<Category, string>> = {
  es: { mountains: "montanas", waterfalls: "cataratas", rivers: "rios", beaches: "playas", parks: "parques", viewpoints: "miradores", culture: "cultura", "hot-springs": "aguas-termales", pets: "mascotas" },
  en: { mountains: "mountains", waterfalls: "waterfalls", rivers: "rivers", beaches: "beaches", parks: "parks", viewpoints: "viewpoints", culture: "culture", "hot-springs": "hot-springs", pets: "pets" },
};

export const CATEGORY_NAME: Record<Lang, Record<Category, string>> = {
  es: { mountains: "Montañas y volcanes", waterfalls: "Cataratas", rivers: "Ríos y pozas", beaches: "Playas", parks: "Parques y refugios", viewpoints: "Miradores", culture: "Cultura e historia", "hot-springs": "Aguas termales", pets: "Mascotas" },
  en: { mountains: "Mountains and volcanoes", waterfalls: "Waterfalls", rivers: "Rivers and swimming holes", beaches: "Beaches", parks: "Parks and refuges", viewpoints: "Viewpoints", culture: "Culture and history", "hot-springs": "Hot springs", pets: "Pets" },
};

export const SUBCATEGORY_NAME: Record<Lang, Record<string, string>> = {
  es: {
    "hiking-easy": "Caminata fácil", "hiking-moderate": "Caminata moderada", "hiking-hard": "Caminata difícil", camping: "Acampar", sunrise: "Amanecer", birdwatching: "Observación de aves", biking: "Bicicleta",
    "swimming-allowed": "Se permite nadar", "easy-access": "Acceso fácil", canyoning: "Cañonismo",
    rafting: "Rafting", tubing: "Tubing", kayaking: "Kayak", "swimming-holes": "Pozas",
    snorkeling: "Snorkel", diving: "Buceo", surfing: "Surf", "calm-water": "Agua tranquila", "turtle-nesting": "Desove de tortugas",
    wildlife: "Vida silvestre", "guided-walks": "Caminatas guiadas", "wheelchair-access": "Acceso en silla de ruedas",
    sunset: "Atardecer", "restaurant-with-view": "Restaurante con vista",
    churches: "Iglesias", museums: "Museos", "craft-towns": "Pueblos artesanos", archaeology: "Arqueología",
    "hot-springs-free": "Gratis", "hot-springs-paid": "De pago", "hot-springs-family": "Familiares",
    "dog-park": "Parques para perros", "dog-beach": "Playas con perro", "dog-mountain": "Montaña con perro", "dog-cafe": "Cafés con perro",
  },
  en: {
    "hiking-easy": "Easy hike", "hiking-moderate": "Moderate hike", "hiking-hard": "Hard hike", camping: "Camping", sunrise: "Sunrise", birdwatching: "Birdwatching", biking: "Biking",
    "swimming-allowed": "Swimming allowed", "easy-access": "Easy access", canyoning: "Canyoning",
    rafting: "Rafting", tubing: "Tubing", kayaking: "Kayaking", "swimming-holes": "Swimming holes",
    snorkeling: "Snorkeling", diving: "Diving", surfing: "Surfing", "calm-water": "Calm water", "turtle-nesting": "Turtle nesting",
    wildlife: "Wildlife", "guided-walks": "Guided walks", "wheelchair-access": "Wheelchair access",
    sunset: "Sunset", "restaurant-with-view": "Restaurant with a view",
    churches: "Churches", museums: "Museums", "craft-towns": "Craft towns", archaeology: "Archaeology",
    "hot-springs-free": "Free", "hot-springs-paid": "Paid", "hot-springs-family": "Family",
    "dog-park": "Dog parks", "dog-beach": "Dog beaches", "dog-mountain": "Mountains with dogs", "dog-cafe": "Dog cafés",
  },
};

/** What a place page says for each answer to each warning. */
export const WARNING_TEXT: Record<Lang, Record<Warning, { yes: string; no: string; unknown: string }>> = {
  es: {
    "4x4": { yes: "Se necesita 4x4", no: "No hace falta 4x4", unknown: "Acceso sin confirmar" },
    "rainy-season": { yes: "En época lluviosa el paso puede cerrarse", no: "Acceso normal en época lluviosa", unknown: "Época lluviosa sin confirmar" },
    "strong-currents": { yes: "Corrientes fuertes, nadar es peligroso", no: "Sin corrientes fuertes reportadas", unknown: "Seguridad para nadar sin confirmar" },
    "booking-required": { yes: "Hay que reservar", no: "No hace falta reservar", unknown: "Reserva sin confirmar" },
    "guide-required": { yes: "Hay que ir con guía", no: "Se puede ir sin guía", unknown: "Guía sin confirmar" },
  },
  en: {
    "4x4": { yes: "4x4 needed", no: "No 4x4 needed", unknown: "Access not confirmed" },
    "rainy-season": { yes: "Road or crossing may close in rainy season", no: "Normal access in rainy season", unknown: "Rainy season not confirmed" },
    "strong-currents": { yes: "Strong currents, swimming is dangerous", no: "No strong currents reported", unknown: "Swimming safety not confirmed" },
    "booking-required": { yes: "Booking required", no: "No booking needed", unknown: "Booking not confirmed" },
    "guide-required": { yes: "Guide required", no: "No guide needed", unknown: "Guide not confirmed" },
  },
};

const es = {
  site: "¿Adónde vamos?", tagline: "Playas, cataratas y montañas de Costa Rica, con acceso, precio y seguridad revisados.",
  map: "Mapa", explore: "Fotos", discover: "Descubrir", favorites: "Guardados", credits: "Créditos de fotos",
  prompt: "Buscar o filtrar", search: "Lugar o provincia", what: "Tipo de lugar", only: "Solo lugares", clear: "Quitar filtros", result: "lugar", results: "lugares", show: "Ver", more: "Ver más en",
  kids: "Para niños", dogs: "Con perro", free: "Gratis", view3d: "3D", view2d: "2D", viewSwitch: "Cambiar a vista", reset: "Ver todo el país",
  directions: "Cómo llegar", save: "Guardar", saved: "Guardado", share: "Compartir", copied: "Enlace copiado", close: "Cerrar", back: "Volver",
  yes: "Sí", no: "No", unknown: "Sin confirmar", dogsWord: "Perros", dogsWelcome: "Bienvenidos", dogsNo: "No se permiten", dogsUnknown: "perros", openToPublic: "si está abierto al público",
  price: "Precio", hours: "Horario", before: "Antes de ir", sources: "Fuentes y enlaces", checked: "revisado", published: "publicado", nearby: "Cerca",
  approx: "Ubicación aproximada", terrain: "Relieve de la zona", satellite: "Vista satelital de la zona", photoBy: "Foto",
  noResults: "Ningún lugar cumple con todo eso.", noFavorites: "Aquí aparecen los lugares que usted guarde.",
  mapError: "El mapa no pudo cargar. Los lugares siguen disponibles en Fotos.", language: "English", notFound: "Esta página no existe", goMap: "Ver en el mapa", home: "Ir al inicio",
};
export type Dict = typeof es;
const en: Dict = {
  site: "¿Adónde vamos?", tagline: "Beaches, waterfalls and mountains in Costa Rica, with access, price and safety checked.",
  map: "Map", explore: "Photos", discover: "Discover", favorites: "Saved", credits: "Photo credits",
  prompt: "Search or filter", search: "Place or province", what: "Kind of place", only: "Only places that are", clear: "Clear filters", result: "place", results: "places", show: "Show", more: "See more in",
  kids: "Good for kids", dogs: "Dogs welcome", free: "Free", view3d: "3D", view2d: "2D", viewSwitch: "Switch to", reset: "Show the whole country",
  directions: "Directions", save: "Save", saved: "Saved", share: "Share", copied: "Link copied", close: "Close", back: "Back",
  yes: "Yes", no: "No", unknown: "Not confirmed", dogsWord: "Dogs", dogsWelcome: "Welcome", dogsNo: "Not allowed", dogsUnknown: "dogs", openToPublic: "whether it is open to the public",
  price: "Price", hours: "Hours", before: "Before you go", sources: "Sources and links", checked: "checked", published: "published", nearby: "Nearby",
  approx: "Approximate location", terrain: "Terrain of the area", satellite: "Satellite view of the area", photoBy: "Photo",
  noResults: "No place matches all of that.", noFavorites: "Places you save will show up here.",
  mapError: "The map couldn't load. The places are still available in Photos.", language: "Español", notFound: "This page doesn't exist", goMap: "See on the map", home: "Go to the home page",
};
export const DICT: Record<Lang, Dict> = { es, en };

/** Short names used in "Not confirmed: ..." on the small cards. */
export const WARNING_SHORT: Record<Lang, Record<Warning, string>> = {
  es: { "4x4": "acceso", "rainy-season": "época lluviosa", "strong-currents": "seguridad para nadar", "booking-required": "reserva", "guide-required": "guía" },
  en: { "4x4": "access", "rainy-season": "rainy season", "strong-currents": "swimming safety", "booking-required": "booking", "guide-required": "guide" },
};

/** Ministry of Health advice that applies to every natural hot spring. */
export const HOT_SPRING_NOTICE = {
  short: { es: "Mantenga la cabeza fuera del agua", en: "Keep your head above the water" },
  es: "En aguas termales naturales mantenga siempre la cabeza fuera del agua y vigile a los niños: una ameba poco común puede entrar por la nariz.",
  en: "In natural hot springs, always keep your head above water and watch children: a rare amoeba can enter through the nose.",
  source: { name: "Ministerio de Salud", url: "https://www.ministeriodesalud.go.cr/index.php/prensa/42-noticias-2020/392-autoridades-aclaran-que-no-estamos-en-alerta-sanitaria-por-meningitis-amebiana-aguas-termales-son-seguras-sin-sumergir-la-cabeza", published: "2020-02-20", checked_on: "2026-12-23" },
};

export const STATIC_SLUG = {
  es: { explore: "fotos", discover: "descubrir", favorites: "guardados", credits: "creditos" },
  en: { explore: "photos", discover: "discover", favorites: "saved", credits: "credits" },
} as const;

const root = (lang: Lang) => (lang === "es" ? "" : "/en");
export const homePath = (lang: Lang) => root(lang) || "/";
export const pagePath = (lang: Lang, page: keyof (typeof STATIC_SLUG)["es"]) => `${root(lang)}/${STATIC_SLUG[lang][page]}`;
export const categoryPath = (lang: Lang, c: Category) => `${root(lang)}/${CATEGORY_SLUG[lang][c]}`;
export const placePath = (lang: Lang, p: { id: string; categories: readonly Category[] }) => `${categoryPath(lang, p.categories[0])}/${p.id}`;
export const categoryFromSlug = (lang: Lang, slug: string) =>
  (Object.entries(CATEGORY_SLUG[lang]) as [Category, string][]).find(([, s]) => s === slug)?.[0] ?? null;
