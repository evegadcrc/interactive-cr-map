import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { placePath } from "../src/lib/i18n";
import type { Place } from "../src/lib/schema";

const places: Place[] = JSON.parse(readFileSync("data/build/places.json", "utf8"));
const pick = (f: (p: Place) => boolean) => places.find(f)!;
const mapReady = (page: Page) => expect(page.getByTestId("map")).toHaveAttribute("data-ready", "true", { timeout: 25_000 });

test("map loads, opens a shared place, and switches between 3D and 2D", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const p = places[0];
  await page.goto(`/?p=${p.id}`);
  await mapReady(page);
  await expect(page.getByTestId("place-card").getByRole("heading", { name: p.name })).toBeVisible();
  await page.getByRole("button", { name: "2D" }).click();
  await expect(page.getByRole("button", { name: "2D" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Ver todo el país" }).click();
  await expect(page.getByTestId("place-card")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("category, subcategory and two filters show only matching places", async ({ page }) => {
  const p = pick((x) => x.dogs.value === "welcome" && x.free.value === "yes" && x.subcategories.length > 0 && x.categories[0] !== "pets");
  const sub = p?.subcategories[0].id ?? "dog-park", cat = p?.categories[0] ?? "pets";
  const want = places.filter((x) => x.categories.includes(cat) && x.subcategories.some((s) => s.id === sub) && x.dogs.value === "welcome" && x.free.value === "yes").map((x) => x.name).sort();
  await page.goto(`/fotos?c=${cat}&s=${sub}&dogs=1&free=1`);
  await expect(page.getByText(new RegExp(`^${want.length} lugar`))).toBeVisible();
  const got = await page.locator('main a[href*="p="] > span:first-of-type').allTextContents();
  expect(got.sort()).toEqual(want);
});

test("unchecked access says so; a 4x4 warning shows on card, page and Discover", async ({ page }) => {
  const u = pick((x) => x.warnings["4x4"].value === "unknown");
  await page.goto(placePath("es", u));
  await expect(page.getByText("Acceso sin confirmar").first()).toBeVisible();
  const w = pick((x) => x.warnings["4x4"].value === "yes");
  for (const url of [placePath("es", w), `/?p=${w.id}`, `/descubrir?p=${w.id}`]) {
    await page.goto(url);
    const scope = url.startsWith("/descubrir") ? page.locator(`#feed-${w.id}`) : url.startsWith("/?") ? page.getByTestId("place-card") : page.locator("main");
    await expect(scope.getByText("Se necesita 4x4").first()).toBeInViewport();
  }
});

test("every dogs-welcome page names its source and date", async ({ request }) => {
  const dogs = places.filter((p) => p.dogs.value === "welcome");
  expect(dogs.length).toBeGreaterThan(5);
  await Promise.all(dogs.map(async (p) => {
    const html = await (await request.get(placePath("es", p))).text();
    expect(html, p.id).toContain(p.dogs.source!.url.replace(/&/g, "&amp;"));
    expect(html, p.id).toContain(p.dogs.source!.checked_on);
  }));
});

test("every place has its own page in both languages with a share picture", async ({ request }) => {
  test.setTimeout(60_000);
  for (let i = 0; i < places.length; i += 20) await Promise.all(places.slice(i, i + 20).flatMap((p) => (["es", "en"] as const).map(async (l) => {
    const r = await request.get(placePath(l, p));
    expect(r.status(), `${l} ${p.id}`).toBe(200);
    const html = await r.text();
    expect(html).toContain('property="og:image"');
    expect(html).toContain('hrefLang="en"');
  })));
});

test("favorites stay on the device after a reload", async ({ page }) => {
  const p = places[1];
  await page.goto(placePath("es", p));
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await page.goto("/guardados");
  await page.reload();
  await expect(page.getByRole("link", { name: p.name })).toBeVisible();
});

test("no sideways scrolling on any kind of page", async ({ page }) => {
  for (const u of ["/", "/fotos", "/descubrir", "/guardados", "/playas", "/en/hot-springs", placePath("es", places[0]), placePath("en", places[2])]) {
    await page.goto(u);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), u).toBeLessThanOrEqual(0);
  }
});

test("works by keyboard, and unknown addresses give a 404", async ({ page, request }) => {
  await page.goto("/fotos");
  await page.getByRole("searchbox").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/c=mountains/);
  expect((await request.get("/playas/no-existe")).status()).toBe(404);
  expect((await request.get("/no-existe")).status()).toBe(404);
});

test("header links clear old filters and close the open card", async ({ page }) => {
  await page.goto(`/?c=beaches&dogs=1&p=${places[0].id}`);
  await expect(page.getByTestId("place-card")).toBeVisible();
  await page.getByRole("link", { name: "Mapa", exact: true }).click();
  await expect(page.getByTestId("place-card")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Playas", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "¿Adónde vamos?" }).click();
  await expect(page.getByRole("button", { name: "Playas", exact: true })).toHaveAttribute("aria-pressed", "false");
});

test("a place opens from the list by keyboard; Escape closes it and returns focus", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) await page.getByRole("button", { name: "Lista" }).press("Enter");
  await page.locator("#place-list li button").first().press("Enter");
  await expect(page.getByTestId("place-card")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("place-card")).toHaveCount(0);
  if (!isMobile) await expect(page.locator("#place-list li button").first()).toBeFocused();
});

test("unknown price, hours and dog rules say so, on the page and in Discover", async ({ page }) => {
  const p = pick((x) => !x.price && !x.hours && x.dogs.value === "unknown");
  await page.goto(placePath("es", p));
  await expect(page.locator("dd").getByText("Sin confirmar")).toHaveCount(2);
  await page.goto(`/descubrir?p=${p.id}`);
  await expect(page.locator(`#feed-${p.id}`).getByText(/^Sin confirmar: perros/)).toBeInViewport();
});

test("Discover on any screen shows a way out of a filter that matches nothing", async ({ page }) => {
  await page.goto("/descubrir?q=zzz");
  await page.getByRole("button", { name: "Quitar filtros" }).click();
  await expect(page.locator("article").first()).toBeVisible();
});

test("no place suggests swimming where strong currents are reported", () => {
  const bad = places.filter((p) => p.warnings["strong-currents"].value === "yes" && p.subcategories.some((s) => /^(swimming|calm)/.test(s.id)));
  expect(bad.map((p) => p.id)).toEqual([]);
});
