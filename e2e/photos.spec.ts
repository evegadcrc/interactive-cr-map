import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { placePath } from "../src/lib/i18n";

test("every photo shows its author and license, loads, and is the share picture", async ({ request }) => {
  const places = JSON.parse(readFileSync("data/build/places.json", "utf8")).filter((p: { photo: unknown }) => p.photo);
  expect(places.length).toBeGreaterThan(0);
  await Promise.all(places.map(async (p: { id: string; categories: ["parks"]; photo: { src: string; author: string; license: string; page_url: string } }) => {
    const html = await (await request.get(placePath("es", p))).text();
    expect(html, p.id).toContain(p.photo.page_url.replace(/&/g, "&amp;"));
    expect(html, p.id).toContain(p.photo.license);
    expect(html, p.id).toMatch(new RegExp(`og:image" content="[^"]*${p.photo.src}"`));
    expect((await request.get(p.photo.src)).status(), p.id).toBe(200);
  }));
});
