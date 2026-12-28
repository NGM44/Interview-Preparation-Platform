"use client";

import type { TopicSlug } from "@/content/curriculum";
import { createStore } from "./store";

type Marks = Record<string, true>;
/** `starred` holds questions, `topics` the ones starred for the sidebar. */
type Progress = { lessons: Marks; questions: Marks; starred: Marks; topics: Record<string, boolean>; last: string | null; focus: boolean };

const store = createStore<Progress>("curated:progress", { lessons: {}, questions: {}, starred: {}, topics: {}, last: null, focus: false });

/** Topics that start out starred. Only a reader's own changes are saved, so un-starring one is kept as `false`. */
const starredByDefault: Partial<Record<TopicSlug, boolean>> = { rag: true, behaviour: true };
const withDefaults = (topics: Progress["topics"]): Progress["topics"] => ({ ...starredByDefault, ...topics });

export function useProgress(): Progress {
  const progress = store.useValue();
  return { ...progress, topics: withDefaults(progress.topics) };
}

export function toggleTopic(slug: TopicSlug) {
  const { topics } = store.read();
  store.set({ topics: { ...topics, [slug]: !withDefaults(topics)[slug] } });
}

export function toggleMark(kind: "lessons" | "questions" | "starred", id: string) {
  const next = { ...store.read()[kind] };
  if (next[id]) delete next[id];
  else next[id] = true;
  store.set({ [kind]: next });
}

export const setLastLesson = (id: string) => {
  if (store.read().last !== id) store.set({ last: id });
};

export const toggleFocus = () => store.set({ focus: !store.read().focus });
