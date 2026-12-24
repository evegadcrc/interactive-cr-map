"use client";
import { useCallback, useSyncExternalStore } from "react";
import { track } from "@/lib/track";

const KEY = "adonde-vamos:favorites";
const EMPTY: string[] = [];
let raw: string | null = null;
let list: string[] = EMPTY;
const read = () => {
  let now: string | null = null;
  try { now = localStorage.getItem(KEY); } catch { return list; }
  if (now !== raw) {
    raw = now;
    try { const v = JSON.parse(now ?? "[]"); list = Array.isArray(v) ? v.filter((x) => typeof x === "string") : EMPTY; } catch { list = EMPTY; }
  }
  return list;
};
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn); window.addEventListener("storage", fn);
  return () => { listeners.delete(fn); window.removeEventListener("storage", fn); };
};

/** Saved places, kept on this device only. */
export function useFavorites() {
  const favorites = useSyncExternalStore(subscribe, read, () => EMPTY);
  const toggle = useCallback((id: string) => {
    const has = read().includes(id);
    const next = has ? read().filter((x) => x !== id) : [...read(), id];
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { list = next; }
    if (!has) track("favorite", id);
    listeners.forEach((fn) => fn());
  }, []);
  return { favorites, toggle };
}
