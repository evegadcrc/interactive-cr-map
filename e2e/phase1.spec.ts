import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { placePath } from "../src/lib/i18n";
import type { Place } from "../src/lib/schema";

const places: Place[] = JSON.parse(readFileSync("data/build/places.json", "utf8"));
const pick = (f: (p: Place) => boolean) => places.find(f)!;
const mapReady = (page: Page) => expect(page.getByTestId("map")).toHaveAttribute("data-ready", "true", { timeout: 25_000 });

test("map loads, opens a shared place, switches to 2D and back out to the country", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const p = places[0];
  await page.goto(`/?p=${p.id}`);
  await mapReady(page);
  await expect(page.getByTestId("place-card").getByRole("heading", { name: p.name })).toBeVisible();
  await page.getByRole("button", { name: "Cambiar a vista 2D" }).click();
  await expect(page.getByRole("button", { name: "Cambiar a vista 3D" })).toBeVisible();
  await page.getByRole("button", { name: "Ver todo el país" }).click();
  await expect(page.getByTestId("place-card")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Ver todo el país" })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("category, subcategory and two filters show only matching places", async ({ page }) => {
  const p = pick((x) => x.dogs.value === "welcome" && x.free.value === "yes" && x.subcategories.length > 0 && x.categories[0] !== "pets");
  const sub = p?.subcategories[0].id ?? "dog-park", cat = p?.categories[0] ?? "pets";
  const want = places.filter((x) => x.categories.includes(cat) && x.subcategories.some((s) => s.id === sub) && x.dogs.value === "welcome" && x.free.value === "yes").map((x) => x.name).sort();
  await page.goto(`/fotos?c=${cat}&s=${sub}&dogs=1&free=1`);
  await expect(page.locator("main li")).toHaveCount(want.length);
  const got = await page.locator('main a[href*="p="] > span').allTextContents();
  expect(got.sort()).toEqual(want);
});

test("unchecked access says so; a 4x4 warning shows on card, page and Discover", async ({ page }) => {
  const u = pick((x) => x.warnings["4x4"].value === "unknown");
  for (const url of [placePath("es", u), `/?p=${u.id}`, `/descubrir?p=${u.id}`]) {
    await page.goto(url);
    const scope = url.startsWith("/descubrir") ? page.locator(`#feed-${u.id}`) : url.startsWith("/?") ? page.getByTestId("place-card") : page.locator("main");
    await expect(scope.getByText(/^Sin confirmar: acceso/)).toBeVisible();
  }
  const w = pick((x) => x.warnings["4x4"].value === "yes");
  for (const url of [placePath("es", w), `/?p=${w.id}`, `/descubrir?p=${w.id}`]) {
    await page.goto(url);
    const scope = url.startsWith("/descubrir") ? page.locator(`#feed-${w.id}`) : url.startsWith("/?") ? page.getByTestId("place-card") : page.locator("main");
    await expect(scope.getByText("Se necesita 4x4").filter({ visible: true }).first()).toBeVisible();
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

test("the finder works by keyboard, and unknown addresses give a 404", async ({ page, request }) => {
  await page.goto("/fotos");
  await page.getByRole("button", { name: "Buscar o filtrar" }).press("Enter");
  await page.getByRole("searchbox").fill("guanacaste");
  await page.getByRole("button", { name: "Playas", exact: true }).press("Enter");
  await expect(page).toHaveURL(/q=guanacaste&c=beaches/);
  const n = places.filter((p) => p.categories.includes("beaches") && p.province === "Guanacaste").length;
  await page.getByRole("button", { name: `Ver ${n} lugares` }).press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  // Long lists arrive a screenful at a time while scrolling, and must end complete.
  expect(n).toBeGreaterThan(48);
  await expect.poll(async () => { await page.locator("main li").last().scrollIntoViewIfNeeded(); return page.locator("main li").count(); }).toBe(n);
  for (const u of ["/playas/no-existe", "/no-existe", "/en/no/such/page"]) expect((await request.get(u)).status(), u).toBe(404);
});

test("the logo clears old filters and closes the open card", async ({ page }) => {
  await page.goto(`/?c=beaches&dogs=1&p=${places[0].id}`);
  await expect(page.getByTestId("place-card")).toBeVisible();
  await expect(page.getByRole("button", { name: "Playas, Con perro" })).toBeVisible();
  await page.getByRole("link", { name: "¿Adónde vamos?" }).click();
  await expect(page.getByTestId("place-card")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Buscar o filtrar" })).toBeVisible();
});

test("a place opens by keyboard; on a wide screen Escape closes it and returns focus", async ({ page, isMobile }) => {
  if (isMobile) {
    await page.goto("/fotos");
    await page.locator("main li a").first().press("Enter");
    await expect(page).toHaveURL(/descubrir\?p=/);
    return;
  }
  await page.goto("/");
  await page.locator("#place-list li button").first().press("Enter");
  await expect(page.getByTestId("place-card")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("place-card")).toHaveCount(0);
  await expect(page.locator("#place-list li button").first()).toBeFocused();
});

test("unknown price, hours, dog rules and swimming safety are named on the page", async ({ page }) => {
  const p = pick((x) => !x.price && !x.hours && x.free.value !== "yes" && x.dogs.value === "unknown" && x.categories.includes("beaches") && x.warnings["strong-currents"].value === "unknown");
  await page.goto(placePath("es", p));
  const line = page.locator("main").getByText(/^Sin confirmar:/);
  for (const w of ["seguridad para nadar", "perros", "precio", "horario"]) await expect(line).toContainText(w);
});

test("text on white meets 4.5:1 contrast", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  const lum = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
  for (const name of ["ink", "soft", "warn"]) expect(1.05 / (lum(css.match(new RegExp(`--color-${name}: (#\\w{6})`))![1]) + 0.05), name).toBeGreaterThan(4.5);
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

test("hot springs carry the head-above-water notice on card, page and Discover, and name unknown swimming safety", async ({ page }) => {
  const h = pick((x) => x.categories.includes("hot-springs") && x.warnings["strong-currents"].value === "unknown");
  for (const [url, scope] of [[placePath("es", h), "main"], [`/?p=${h.id}`, '[data-testid="place-card"]'], [`/descubrir?p=${h.id}`, `#feed-${h.id}`]]) {
    await page.goto(url);
    await expect(page.locator(scope).getByText(/la cabeza fuera del agua/).filter({ visible: true }).first()).toBeVisible();
    await expect(page.locator(scope).getByText(/^Sin confirmar:.*seguridad para nadar/)).toBeVisible();
  }
});

test("on a phone, confirmed warnings come before the directions button", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a wide screen shows them beside the button");
  await page.goto(placePath("es", pick((x) => x.warnings["4x4"].value === "yes")));
  const warning = await page.getByTestId("warnings").getByText("Se necesita 4x4").boundingBox();
  const go = await page.getByText("Cómo llegar").first().boundingBox();
  expect(warning!.y).toBeLessThan(go!.y);
});

test("map credits stay reachable while a place card is open", async ({ page }) => {
  await page.goto(`/?p=${places[0].id}`);
  await mapReady(page);
  await expect(page.getByTestId("place-card")).toBeVisible();
  await page.locator(".maplibregl-ctrl-attrib-button").click({ trial: true });
  // The location button must not sit on top of, or under, the other round buttons.
  const boxes = await Promise.all([page.getByRole("button", { name: "Buscar mi ubicación" }), page.getByRole("button", { name: "Cambiar a vista 2D" }), page.getByRole("button", { name: "Ver todo el país" })].map((b) => b.boundingBox()));
  const tops = boxes.map((b) => b!.y).sort((a, b) => a - b);
  expect(tops[1] - tops[0]).toBeGreaterThanOrEqual(48);
  expect(tops[2] - tops[1]).toBeGreaterThanOrEqual(48);
});
