"use client";

import { request, useServer } from "./server";
import type { Mark } from "./voice-client";

export type Kind = "interview" | "practice" | "lesson" | "chat";
export const kinds: Record<Kind, string> = { interview: "Mock interview", practice: "Practice", lesson: "Lesson", chat: "Voice agent" };

/** What can be wrong with something Mate said. The same names as in ../backend/judge.py. */
export const faults: Record<string, string> = {
  false: "Said something false",
  misread: "Misunderstood the person",
  ignored: "Did not do what was asked",
  form: "Hard to listen to",
  lesson: "Misquoted the lesson",
  feedback: "Feedback does not fit the answer",
  helped: "Gave a hint",
  judged: "Gave an opinion too early",
};

/** The judge's marks for one answer, next to Mate's. */
export type Opinion = {
  /** Which reply of the session, from 0. */
  turn: number;
  mate: number;
  score: number;
  /** How Mate's score compares with the judge's. */
  opinion: "same" | "generous" | "strict";
  /** The two scores lead to something different, such as the weakness list. */
  decisive: boolean;
  marks: Mark[];
  /** The words that earned each mark. */
  quotes: (string | null)[];
  wrong: string | null;
  reason: string;
};

export type Fault = { turn: number; fault: string; quote: string; explanation: string; serious: boolean };

export type SessionSummary = {
  id: string;
  kind: Kind;
  title: string;
  /** Null until the person has given their name, for a mock interview. */
  name: string | null;
  /** In seconds. */
  started: number;
  seconds: number;
  state: "checking" | "checked" | "failed";
  replies: number;
  /** Seconds between the person's last word and Mate's first, usually and at worst. */
  wait: number | null;
  slowest: number | null;
  errors: number;
  opinions: Record<Opinion["opinion"], number>;
  decisive: number;
  found: string[];
};

export type Turn = {
  /** Null when Mate speaks first, or after a setting was changed. */
  heard: string | null;
  understood: { question: string; kind: string; marks: Mark[] | null; score: number | null; wrong: string | null; feedback: string } | null;
  reply: string;
  /** The end of the reply, if the person interrupted it or left. */
  unheard: string;
  sources: { title: string; url: string }[];
  wait: number | null;
  errors: string[];
};

export type Session = SessionSummary & {
  failed: string | null;
  questions: { id: string; question: string; points: string[] }[];
  /** The score that decides what happens next. */
  line: number | null;
  turns: Turn[];
  answers: Opinion[];
  faults: Fault[];
};

const someChecking = (sessions: SessionSummary[]) => sessions.some((s) => s.state === "checking");
const isChecking = (session: Session) => session.state === "checking";
const stillChecking = ({ checking }: { checking: boolean }) => checking;

export const useSessions = () => useServer<SessionSummary[]>("/sessions", someChecking);
export const useSession = (id: string) => useServer<Session>(`/sessions/${encodeURIComponent(id)}`, isChecking);
/** The judge's marks for a mock interview, by question. */
export const useOpinions = (interview: string) =>
  useServer<{ checking: boolean; opinions: Record<string, Opinion> }>(`/interviews/${encodeURIComponent(interview)}/opinions`, stillChecking);

export const judgeAgain = (id: string) => request(`/sessions/${id}/judge`, { method: "POST" });
export const deleteSession = (id: string) => request(`/sessions/${id}`, { method: "DELETE" });

export const whenOf = ({ started }: SessionSummary) =>
  new Date(started * 1000).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const lengthOf = ({ seconds }: SessionSummary) => (seconds < 90 ? `${seconds} seconds` : `${Math.round(seconds / 60)} minutes`);
export const scoresOf = ({ opinions: { same, generous, strict } }: SessionSummary) => ({ same, total: same + generous + strict });
