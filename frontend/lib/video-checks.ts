"use client";

import { CHECK_POINTS, checksOf, type VideoCheck } from "@/content/video-checks";
import { earnPoints } from "./points";
import { createStore } from "./store";

type Result = "right" | "wrong" | "skipped";

/** The latest answer to each check, by video id and the second it is asked at. */
const store = createStore<{ results: Record<string, Result> }>("curated:video-checks", { results: {} });
const key = (videoId: string, check: VideoCheck) => `${videoId}@${check.at}`;
const save = (id: string, result: Result) => store.set({ results: { ...store.read().results, [id]: result } });

/** Saves an answer and returns the points it earned. They fly to the wallet from `button`. */
export function answerCheck(videoId: string, check: VideoCheck, option: number, button: Element) {
  const id = key(videoId, check);
  const result = option === check.answer ? "right" : "wrong";
  save(id, result);
  return earnPoints(`video:${id}`, CHECK_POINTS[result], button);
}

/** An answer given earlier is kept. */
export function skipCheck(videoId: string, check: VideoCheck) {
  const id = key(videoId, check);
  if (!store.read().results[id]) save(id, "skipped");
}

/** How many checks a video has, and how many of them had each result. */
export function useCheckScore(videoId: string) {
  const { results } = store.useValue();
  const all = checksOf(videoId).map((check) => results[key(videoId, check)]);
  const count = (result: Result) => all.filter((r) => r === result).length;
  return { total: all.length, right: count("right"), wrong: count("wrong"), skipped: count("skipped") };
}
