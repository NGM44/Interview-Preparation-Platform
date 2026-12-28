"use client";

import { lessonsOf, type Topic, type TopicSlug } from "@/content/curriculum";
import type { Channel } from "./reminders";
import { createStore } from "./store";

/** A Real Industry Talk, which is a call with a mentor, that the learner asked for. Times are in milliseconds, like `Date.now()`. */
export type CallRequest = { times: [number, number]; note: string; channel: Exclude<Channel, "call"> };
/** `course` is a slug from content/courses.ts, or empty. */
type Profile = { name: string; course: string; calls: Partial<Record<TopicSlug, CallRequest>> };

const store = createStore<Profile>("curated:profile", { name: "", course: "", calls: {} });

export const useProfile = store.useValue;
export const setName = (name: string) => store.set({ name: name.trim() });
export const setCourse = (course: string) => store.set({ course });
export const saveCall = (topic: TopicSlug, call: CallRequest) => store.set({ calls: { ...store.read().calls, [topic]: call } });
export const removeCall = (topic: TopicSlug) => store.set({ calls: { ...store.read().calls, [topic]: undefined } });

/** How far a learner is through a topic. The Real Industry Talk and the skill's mock interview unlock when `complete` is true. */
export function skillProgress(topic: Topic, marks: Record<string, true>) {
  const lessons = lessonsOf(topic);
  const done = lessons.filter((l) => marks[l.id]).length;
  return {
    done,
    total: lessons.length,
    percent: Math.floor((done / lessons.length) * 100), // rounded down, so 100% always means finished
    complete: done === lessons.length,
    next: lessons.find((l) => !marks[l.id]),
  };
}
