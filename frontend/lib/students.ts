import type { Mock, Skill, Student } from "@/content/students";

/** A learner is ready after clearing every skill in this many mocks in a row. */
export const PASS_MARK = 7;
export const READY_STREAK = 3;
export const QUIET_DAYS = 7;

export const skills: { key: Skill; name: string; tip: string }[] = [
  { key: "correctness", name: "Correctness", tip: "Read the lesson again first, and only say what you can defend." },
  { key: "structure", name: "Structure", tip: "Say your main point first, then give the reasons." },
  { key: "scoping", name: "Scoping questions", tip: "Ask two questions about the client's problem before you offer a solution." },
  { key: "clarity", name: "Clarity", tip: "Use short sentences, and explain any term a client would not know." },
];

export type Status = "quiet" | "new" | "practising" | "ready";

/** In the order the placement team should look at them. */
export const statuses: Status[] = ["quiet", "new", "practising", "ready"];

export const cleared = (mock: Mock) => skills.every((s) => mock.scores[s.key] >= PASS_MARK);
export const overall = (mock: Mock) => skills.reduce((sum, s) => sum + mock.scores[s.key], 0) / skills.length;
export const latestMock = (student: Student): Mock | undefined => student.mocks[student.mocks.length - 1];
export const weakestSkill = (mock: Mock) => skills.reduce((low, s) => (mock.scores[s.key] < mock.scores[low.key] ? s : low));

/** Mocks cleared in a row, counting back from the latest one. */
export function streak(student: Student) {
  const firstMiss = [...student.mocks].reverse().findIndex((m) => !cleared(m));
  return firstMiss === -1 ? student.mocks.length : firstMiss;
}

export function statusOf(student: Student): Status {
  const last = latestMock(student);
  if (!last) return "new";
  if (streak(student) >= READY_STREAK) return "ready";
  return last.daysAgo >= QUIET_DAYS ? "quiet" : "practising";
}

const idleDays = (student: Student) => latestMock(student)?.daysAgo ?? student.enrolledDaysAgo;

/** Whoever needs attention most comes first. */
export const byAttention = (a: Student, b: Student) =>
  statuses.indexOf(statusOf(a)) - statuses.indexOf(statusOf(b)) || idleDays(b) - idleDays(a);

export function cohortStats(list: Student[]) {
  const started = list.filter((s) => s.mocks.length > 0);
  const thisWeek = list.flatMap((s) => s.mocks).filter((m) => m.daysAgo < 7);
  return {
    total: list.length,
    ready: list.filter((s) => statusOf(s) === "ready").length,
    quiet: list.filter((s) => statusOf(s) === "quiet").length,
    started: started.length,
    cameBack: started.filter((s) => s.mocks.length > 1).length,
    mocksThisWeek: thisWeek.length,
    redoneThisWeek: thisWeek.filter((m) => m.redone).length,
  };
}

export const daysAgo = (n: number) => (n === 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`);
