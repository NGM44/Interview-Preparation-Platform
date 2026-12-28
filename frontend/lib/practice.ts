"use client";

import { PASS_MARK } from "@/content/practice";
import { createStore } from "./store";

type State = {
  /** The best score out of 10 for each question. The same question counts in every set that asks it. */
  best: Record<string, number>;
  /** Whether Mate explains the basics of a part before it asks. */
  explainFirst: boolean;
};

const store = createStore<State>("curated:practice", { best: {}, explainFirst: true });

export const useScores = () => store.useValue().best;
export const useExplainFirst = () => store.useValue().explainFirst;
export const setExplainFirst = (explainFirst: boolean) => store.set({ explainFirst });
export const readPractice = store.read;
export const passed = (score: number | undefined) => score !== undefined && score >= PASS_MARK;

export function saveScore(id: string, score: number) {
  const { best } = store.read();
  if (score > (best[id] ?? -1)) store.set({ best: { ...best, [id]: score } });
}

export function clearScores(ids: string[]) {
  store.set({ best: Object.fromEntries(Object.entries(store.read().best).filter(([id]) => !ids.includes(id))) });
}
