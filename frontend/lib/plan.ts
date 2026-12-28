"use client";

import { getPlan, includes, type Feature, type PlanId } from "@/content/plans";
import { createStore, useHydrated } from "./store";

type ByMonth = Record<string, number>;
/** `talk` is in seconds. Both are counted by month, such as "2026-12". */
type State = { plan: PlanId; talk: ByMonth; interviews: ByMonth };

/**
 * The plan is a choice in this browser, for trying out the plans. Nothing is paid, and the server does not check it.
 * With real subscriptions, the plan and what was used have to come from the server.
 */
const store = createStore<State>("curated:plan", { plan: "futurense", talk: {}, interviews: {} });

const thisMonth = () => new Date().toLocaleDateString("en-CA").slice(0, 7);

export const choosePlan = (plan: PlanId) => store.set({ plan });
export const clearUsage = () => store.set({ talk: {}, interviews: {} });

function spend(what: "talk" | "interviews", amount: number) {
  const used = store.read()[what];
  store.set({ [what]: { ...used, [thisMonth()]: (used[thisMonth()] ?? 0) + amount } });
}
export const countInterview = () => spend("interviews", 1);
export const countTalk = (seconds: number) => spend("talk", seconds);

export function usePlan() {
  const ready = useHydrated();
  const { plan: id, talk, interviews } = store.useValue();
  const plan = getPlan(id);
  const { count, per } = plan.interviews;
  const taken = per === "ever" ? Object.values(interviews).reduce((a, b) => a + b, 0) : (interviews[thisMonth()] ?? 0);
  return {
    plan,
    /** False in the prerendered page, when the plan is not known yet. Nothing is locked until then. */
    ready,
    locked: (feature: Feature) => ready && !includes(plan, feature),
    secondsLeft: Math.max(0, plan.talkMinutes * 60 - (talk[thisMonth()] ?? 0)),
    interviewsLeft: Math.max(0, count - taken),
  };
}
