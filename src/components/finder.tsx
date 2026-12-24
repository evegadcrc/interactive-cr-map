"use client";
import { useRef } from "react";
import { NO_FILTERS, type Filters } from "@/lib/filter";
import { CATEGORY_NAME, DICT, SUBCATEGORY_NAME, type Lang } from "@/lib/i18n";
import { CATEGORIES, SUBCATEGORIES } from "@/lib/schema";
import { Icon } from "./icon";

/** One button that says what is being shown, and one sheet behind it with every way to narrow it. */
export function Finder({ lang, filters, count, hasSub, onChange }: { lang: Lang; filters: Filters; count: number; hasSub: (s: string) => boolean; onChange: (f: Filters) => void }) {
  const t = DICT[lang], box = useRef<HTMLDialogElement>(null);
  const set = (p: Partial<Filters>) => onChange({ ...filters, ...p });
  const parts = [filters.q.trim(), filters.sub ? SUBCATEGORY_NAME[lang][filters.sub] : filters.category && CATEGORY_NAME[lang][filters.category], ...(["kids", "dogs", "free"] as const).filter((k) => filters[k]).map((k) => t[k])].filter(Boolean);
  const pick = "press min-h-11 rounded-full px-4 text-left ring-1 ring-line hover:ring-ink aria-pressed:bg-ink aria-pressed:text-white aria-pressed:ring-ink";
  return (<>
    <div className="flex h-12 w-full items-center rounded-full bg-white shadow-[0_4px_24px_rgb(19_32_27/0.12)] min-[900px]:h-11 min-[900px]:w-[360px] min-[900px]:shadow-none min-[900px]:ring-1 min-[900px]:ring-line">
      <button aria-haspopup="dialog" onClick={() => box.current?.showModal()} className="flex h-full min-w-0 flex-1 items-center gap-3 rounded-full pl-4 text-left"><Icon name="search" className="size-5 shrink-0" /><span className="truncate">{parts.join(", ") || t.prompt}</span>{!parts.length && <Icon name="filter" className="mr-4 ml-auto size-5 shrink-0" />}</button>
      {parts.length > 0 && <button aria-label={t.clear} onClick={() => onChange(NO_FILTERS)} className="grid size-11 shrink-0 place-items-center"><Icon name="close" className="size-5" /></button>}
    </div>
    <dialog ref={box} aria-label={t.prompt} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }} className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-white text-ink min-[900px]:mx-auto min-[900px]:mt-16 min-[900px]:mb-auto min-[900px]:w-[560px] min-[900px]:rounded-3xl">
      <form method="dialog" className="p-5 min-[900px]:p-8">
        <div className="flex items-center gap-2 border-b border-ink">
          <input type="search" autoComplete="off" value={filters.q} onChange={(e) => set({ q: e.target.value })} aria-label={t.search} placeholder={t.search} className="h-14 min-w-0 flex-1 bg-transparent text-title outline-none placeholder:text-soft" />
          <button aria-label={t.close} className="-mr-2.5 grid size-11 place-items-center"><Icon name="close" /></button>
        </div>
        <fieldset className="mt-7"><legend className="mb-3 text-small text-soft">{t.what}</legend>
          <div className="flex flex-wrap gap-2">{CATEGORIES.map((c) => <button type="button" key={c} className={pick} aria-pressed={filters.category === c} onClick={() => set({ category: filters.category === c ? null : c, sub: null })}>{CATEGORY_NAME[lang][c]}</button>)}</div>
        </fieldset>
        {filters.category && SUBCATEGORIES[filters.category].some(hasSub) && <fieldset className="mt-7"><legend className="mb-3 text-small text-soft">{CATEGORY_NAME[lang][filters.category]}</legend>
          <div className="flex flex-wrap gap-2">{SUBCATEGORIES[filters.category].filter(hasSub).map((s) => <button type="button" key={s} className={pick} aria-pressed={filters.sub === s} onClick={() => set({ sub: filters.sub === s ? null : s })}>{SUBCATEGORY_NAME[lang][s]}</button>)}</div>
        </fieldset>}
        <fieldset className="mt-7"><legend className="mb-3 text-small text-soft">{t.only}</legend>
          <div className="flex flex-wrap gap-2">{(["kids", "dogs", "free"] as const).map((k) => <button type="button" key={k} className={pick} aria-pressed={filters[k]} onClick={() => set({ [k]: !filters[k] })}>{t[k]}</button>)}</div>
        </fieldset>
        <button className="press sticky bottom-0 mt-9 h-13 w-full rounded-full bg-ink font-medium text-white hover:bg-ink/85" aria-live="polite">{count ? `${t.show} ${count} ${count === 1 ? t.result : t.results}` : t.noResults}</button>
      </form>
    </dialog>
  </>);
}
