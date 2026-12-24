import { describe, expect, it } from "vitest";
import { matches, NO_FILTERS } from "../src/lib/filter";

const p = { name: "Playa Sámara", name_en: null, province: "Guanacaste" as const, area: "Nicoya", categories: ["beaches" as const], subs: ["surfing"], kids: "yes", dogs: "welcome", free: "unknown" };

describe("matches", () => {
  it("combines a category, a subcategory and two filters", () => {
    const f = { ...NO_FILTERS, category: "beaches" as const, sub: "surfing", kids: true, dogs: true };
    expect(matches(p, f)).toBe(true);
    expect(matches({ ...p, subs: [] }, f)).toBe(false);
    expect(matches({ ...p, kids: "no" }, f)).toBe(false);
  });
  it("never lets an unconfirmed detail pass a filter", () => {
    expect(matches(p, { ...NO_FILTERS, free: true })).toBe(false);
    expect(matches({ ...p, dogs: "unknown" }, { ...NO_FILTERS, dogs: true })).toBe(false);
  });
  it("gathers dog-friendly places from other categories under Pets", () => {
    expect(matches(p, { ...NO_FILTERS, category: "pets" })).toBe(true);
    expect(matches({ ...p, dogs: "not-allowed" }, { ...NO_FILTERS, category: "pets" })).toBe(false);
  });
  it("searches without accents, by place or province", () => {
    expect(matches(p, { ...NO_FILTERS, q: "samara" })).toBe(true);
    expect(matches(p, { ...NO_FILTERS, q: "GUANACASTE playa" })).toBe(true);
    expect(matches(p, { ...NO_FILTERS, q: "limón" })).toBe(false);
  });
});
