"use client";

import { createStore } from "./store";

type ById = Record<string, number>;
/** Futurense points, by what they were earned for and spent on, so that nothing pays or costs twice. */
const store = createStore<{ earned: ById; spent: ById }>("curated:points", { earned: {}, spent: {} });

const sum = (points: ById) => Object.values(points).reduce((a, b) => a + b, 0);

/** What is left to spend. */
export function usePoints() {
  const { earned, spent } = store.useValue();
  return sum(earned) - sum(spent);
}

type Watcher = (points: number, from: DOMRect) => void;
const watchers = new Set<Watcher>();

/** Calls `watch` whenever points are earned, with the place on the screen they come from. */
export function watchPoints(watch: Watcher) {
  watchers.add(watch);
  return () => void watchers.delete(watch);
}

/** Adds points for `id`, and returns how many were new. Doing better at the same thing later adds the difference. */
export function earnPoints(id: string, points: number, from: Element) {
  const { earned } = store.read();
  const gain = points - (earned[id] ?? 0);
  if (gain <= 0) return 0;
  store.set({ earned: { ...earned, [id]: points } });
  watchers.forEach((watch) => watch(gain, from.getBoundingClientRect()));
  return gain;
}

export const spendPoints = (id: string, points: number) => store.set({ spent: { ...store.read().spent, [id]: points } });
export const spentOn = (id: string) => store.read().spent[id] ?? 0;

/** Gives back what was spent on `id`. */
export function refundPoints(id: string) {
  const spent = { ...store.read().spent };
  delete spent[id];
  store.set({ spent });
}
