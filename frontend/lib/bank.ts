"use client";

import { request, useServer } from "./server";

/** What can be wrong with a new question. The same names as in ../backend/examiner.py. */
export const faults: Record<string, string> = {
  false: "Says something false",
  unclear: "Unclear",
  off: "Off the topic",
  incomplete: "A main idea is missing",
  unspeakable: "Hard to answer out loud",
  tied: "Only fits one company",
  unproven: "Not proven by its sources",
};

/** A question that was written because an interview needed it. */
export type NewQuestion = {
  id: string;
  topic: string;
  question: string;
  /** What the interview wanted to check. */
  brief: string;
  points: string[];
  trap: string | null;
  origin: "lesson" | "web";
  sources: string[];
  /** In seconds. */
  created: number;
  state: "judging" | "ready" | "unsure" | "approved" | "rejected";
  verdict: { passed: boolean; faults: { kind: string; explanation: string }[]; proof: (string | null)[]; personal: boolean } | null;
  failed: string | null;
  /** In how many later interviews it was used again. */
  used: number;
  /** It is checked again before its next use. */
  old: boolean;
};

export type Counts = { needed: number; known: number; lesson: number; web: number; nothing: number; searches: number; avoided: number };

export type Bank = {
  questions: NewQuestion[];
  /** What had to be looked up on the web, most often first. */
  gaps: { topic: string; brief: string; times: number; last: number }[];
  /** The last 30 days, and the 30 before. */
  month: Counts;
  before: Counts;
};

const someJudging = ({ questions }: Bank) => questions.some((q) => q.state === "judging");
export const useBank = () => useServer<Bank>("/bank", someJudging);
export const decide = (id: string, decision: "approve" | "reject" | "judge") => request(`/bank/${id}/${decision}`, { method: "POST" });
