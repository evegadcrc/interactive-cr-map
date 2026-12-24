import { hasWater } from "./filter";
import { DICT, WARNING_SHORT, type Lang } from "./i18n";
import type { Card } from "./places";
import { WARNINGS } from "./schema";

/** What nobody has checked yet, in plain words. */
export function openQuestions(card: Pick<Card, "warnings" | "categories" | "dogs" | "listed">, lang: Lang) {
  const list: string[] = WARNINGS.filter((k) => card.warnings[k] === "unknown" && (k !== "strong-currents" || hasWater(card.categories))).map((k) => WARNING_SHORT[lang][k]);
  if (card.dogs === "unknown") list.push(DICT[lang].dogsUnknown);
  if (card.listed) list.splice(1, 0, DICT[lang].openToPublic);
  return list;
}
