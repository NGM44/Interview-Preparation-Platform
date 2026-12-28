"use client";

import { postJson, request, SERVER, useServer } from "./server";

/** From and until, in seconds. */
export type Range = [number, number];

export type LiveInterview = { id: string; name: string; email: string; topic: string; interviewer: string; guests: string[]; starts: number; ends: number; link: string };

export type User = { email: string; role: "expert" | "candidate" };

type Live = {
  user: User;
  /** The Google settings are missing on the server. */
  setup: boolean;
  /** Emails of those who connected their Google Calendar. An interview is in the calendar of the one who is picked. */
  interviewers: string[];
  minutes: number;
  /** Candidates only get their own. */
  interviews: LiveInterview[];
};

/** `busy` is null for somebody whose calendar can't be seen. */
export type Availability = { email: string; busy: Range[] | null };

export const useLive = () => useServer<Live>("/live");

/** When every interviewer and these people are busy. Google asks on behalf of the interviewer who is picked. */
export const useBusy = ([start, end]: Range, interviewer: string, people: string[]) =>
  useServer<Availability[]>(`/live/busy?${new URLSearchParams([["interviewer", interviewer], ["start", `${start}`], ["end", `${end}`], ...people.map((p) => ["person", p])])}`);

export type NewLive = { interviewer: string; name: string; email: string; topic: string; note: string; guests: string[]; starts: number };

/** Google emails everyone in the invite. Returns the id of the interview. */
export async function bookLive(details: NewLive): Promise<string> {
  const { id } = await (await postJson("/live", details)).json();
  return id;
}
export const deleteLive = (id: string) => request(`/live/${id}`, { method: "DELETE" });

/** Google asks which account to add, and comes back to this page. */
export const addInterviewerHref = () => `${SERVER}/google/connect?back=${encodeURIComponent(`${window.location.origin}/live`)}`;
export const removeInterviewer = (email: string) => request(`/live/interviewers/${encodeURIComponent(email)}`, { method: "DELETE" });

// Interviews are offered between these hours, in the time zone of the person who books.
const OPENS = 9;
const CLOSES = 21;
const STEP = 30 * 60;

export function hoursOf(day: Date): Range {
  const at = (hour: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour).getTime() / 1000;
  return [at(OPENS), at(CLOSES)];
}

/** What is left of these hours. Today, that starts at the next half hour. */
export const from = (now: number, [start, end]: Range): Range => [Math.max(start, Math.ceil(now / STEP) * STEP), end];

export function freeTimes([start, end]: Range, busy: Range[]): Range[] {
  const free: Range[] = [];
  let since = start;
  for (const [a, b] of busy.toSorted((x, y) => x[0] - y[0])) {
    if (a > since && since < end) free.push([since, Math.min(a, end)]);
    since = Math.max(since, b);
  }
  if (since < end) free.push([since, end]);
  return free;
}

/** Every start at which nobody is known to be busy. */
export function startTimes([start, end]: Range, minutes: number, people: Availability[]): number[] {
  const starts: number[] = [];
  for (let at = start; at + minutes * 60 <= end; at += STEP) {
    if (people.every(({ busy }) => !busy?.some(([a, b]) => a < at + minutes * 60 && b > at))) starts.push(at);
  }
  return starts;
}

export const timeOf = (at: number) => new Date(at * 1000).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
export const dayOf = (at: number) => new Date(at * 1000).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
