"use client";

import { questions } from "@/content/curated-30";
import { lessonsOf, type Topic } from "@/content/curriculum";
import { PASS_MARK, vocabulary } from "@/content/practice";
import { candidateStore as store } from "./candidate";
import type { SessionSummary } from "./evals";
import type { Clone } from "./experiences";
import type { PracticePlan } from "./practice-plan";
import { messageOf, postJson, request, useServer } from "./server";
import { useHydrated } from "./store";
import type { Mark } from "./voice-client";

/** A lower score puts a question on the weakness list. Reaching PASS_MARK in training takes it off. */
export const WEAK_BELOW = 7;

export type Answer = {
  id: string;
  /** As the interview calls it, which is often not a name the site has. See `coverOf` for that. */
  topic: string;
  /** Id of the lesson that covers it, `<topic>/<slug>`, as far as the server can tell. */
  lesson?: string | null;
  question: string;
  points: string[];
  trap: string | null;
  origin: "library" | "web";
  /** Pages the question was verified against. */
  sources: string[];
  answer: string;
  marks: Mark[];
  /** A mistake in the answer, corrected. */
  wrong: string | null;
  feedback: string;
  score: number;
  /** The best score in training since the interview. */
  trained: number | null;
};

export type Interview = {
  id: string;
  role: string;
  company: string | null;
  /** In seconds. */
  created: number;
  finished: number | null;
  total: number;
  topics: string[];
  /** Only what has been answered: the other questions stay a secret. */
  answers: Answer[];
};

export type Candidate = { id: string; name: string; experience: string; interviews: Interview[] };

/** Loads something about the candidate from the server. `data` is null when there is nothing. */
function useFromServer<T>(path: (candidate: string) => string) {
  const hydrated = useHydrated();
  const { id } = store.useValue();
  const found = useServer<T>(id ? path(id) : null);
  return { ...found, loading: !hydrated || found.loading };
}

export const useCandidate = () => useFromServer<Candidate>((id) => `/candidates/${id}`);

/** Every conversation the candidate had with Mate, newest first. */
export const useSessionLog = () => useFromServer<SessionSummary[]>((id) => `/candidates/${id}/sessions`);

/** The weak questions of one interview, or of all of them, ready to practise. */
export const useWeaknessPlan = (interview: string) =>
  useFromServer<PracticePlan>((id) => `/candidates/${id}/weaknesses${interview === "all" ? "" : `?interview=${encodeURIComponent(interview)}`}`);

type Details = { name: string; experience: string };

/** Saves an interview whose questions are known, so nothing has to be prepared. Returns its id. */
async function saveInterview(path: string, body: Details): Promise<string> {
  const response = await postJson(path, { ...body, candidate: store.read().id || null });
  if (!response.ok) throw new Error("The server is running an older version. Restart it, then try again.");
  const { id, candidate } = await response.json();
  store.set({ id: candidate });
  return id;
}

/** Starts an interview with the questions of an experience. */
export const cloneInterview = (clone: Clone, { name, experience }: Details) => saveInterview("/interviews/clone", { ...clone, name, experience });

/** Starts an interview on one topic, with its questions from Curated 30. */
export async function startSkillInterview(topic: Topic, { name, experience }: Details) {
  const own = new Set(questions.filter((q) => q.topic === topic.slug).map((q) => q.id));
  const library: PracticePlan["parts"] = await fetch("/question-library").then((r) => r.json());
  const parts = library.map((part) => ({ ...part, questions: part.questions.filter((q) => own.has(q.id)) })).filter((part) => part.questions.length);
  const details = { name, experience, role: topic.interviewRole, terms: vocabulary, parts };
  return saveInterview("/interviews/skill", details);
}

/** Whether an interview was started by `startSkillInterview`. One for a real job can have the same role, but not the same topics. */
export function isSkillInterview({ role, company, topics }: Interview, topic: Topic) {
  const lessons = lessonsOf(topic).map((l) => l.title);
  return !company && role === topic.interviewRole && topics.every((t) => lessons.includes(t));
}

export const finishInterview = (id: string) => request(`/interviews/${id}/finish`, { method: "POST" });
export const deleteInterview = (id: string) => request(`/interviews/${id}`, { method: "DELETE" });
export const saveTraining = (question: string, score: number) => postJson(`/questions/${question}/training`, { score });

export const isWeak = (a: Answer) => a.score < WEAK_BELOW && (a.trained ?? 0) < PASS_MARK;
export const average = (answers: Answer[]) => Math.round((answers.reduce((sum, a) => sum + a.score, 0) / answers.length) * 10) / 10;
export const titleOf = ({ role, company }: Interview) => (company ? `${role}, ${company}` : role);
export const dateOf = ({ created }: Interview) =>
  new Date(created * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** A step in preparing an interview, as the server reports it. */
export type Step =
  | { stage: "saved"; candidate: string }
  | { stage: "reading" }
  | { stage: "checking"; role: string; company: string | null; topics: string[]; total: number; library: number; web: number }
  | { stage: "checked"; done: number; result: "correct" | "fixed" | "dropped" }
  | { stage: "ready"; id: string }
  | { stage: "failed"; message: string };

export type NewInterview = { name: string; experience: string; count: number; text: string; file: File | null };

const toBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new Error("This file can't be read."));
    reader.readAsDataURL(file);
  });

/** Sends the job description, and reports each step until the interview is ready. */
export async function prepareInterview({ file, ...details }: NewInterview, onStep: (step: Step) => void, signal: AbortSignal) {
  try {
    const [library, data] = await Promise.all([fetch("/question-library", { signal }).then((r) => r.json()), file && toBase64(file)]);
    const response = await postJson("/interviews", { ...details, candidate: store.read().id || null, file: data, library }, signal);
    const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
    let text = "";
    let last: Step | undefined;
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      const lines = (text + part.value).split("\n");
      text = lines.pop()!;
      for (const line of lines) {
        last = JSON.parse(line) as Step;
        if (last.stage === "saved") store.set({ id: last.candidate });
        onStep(last);
      }
    }
    if (last?.stage !== "ready" && last?.stage !== "failed") throw new Error("The server stopped before the questions were ready. Try again.");
  } catch (cause) {
    if (!signal.aborted) onStep({ stage: "failed", message: messageOf(cause) });
  }
}
