import { getLesson } from "./curriculum";
import { questions } from "./curated-30";
import { cohort, type Student } from "./students";
import { daysAgo, latestMock, READY_STREAK, statusOf, streak, weakestSkill } from "@/lib/students";

/**
 * Reminder wording for /admin/student. To add a template, add an entry to
 * `templates`. A learner is only offered the templates that fit them.
 */
export type Facts = ReturnType<typeof factsFor>;

export type Template = {
  id: string;
  name: string;
  /** Shown to staff, to help them pick. */
  when: string;
  fits: (student: Student) => boolean;
  subject: (f: Facts) => string;
  message: (f: Facts) => string;
  /**
   * What the voice agent is told before it calls: who it calls for, why, and every question to ask. It writes down
   * the answers. Keep it to five questions, because a Twilio trial call has room for only nine replies.
   */
  callPrompt: (f: Facts) => string;
};

/** Filled in for a learner with no number of their own. The sample learners have none, so every test call rings this one. Set it in .env.local. */
export const defaultPhone = process.env.NEXT_PUBLIC_DEFAULT_PHONE ?? "";

// Used until a learner has a weak answer of their own.
const warmUp = { question: "beh-about-yourself", score: 0, redo: undefined, missing: "a clear line from past work to this job" };

/** Everything a template can mention. `origin` makes the links work wherever the site is hosted. */
export function factsFor(student: Student, origin: string) {
  const last = latestMock(student);
  const weak = student.weak ?? warmUp;
  const question = questions.find((q) => q.id === weak.question)!;
  const lesson = getLesson(question.lesson)!;
  const skill = last && weakestSkill(last);
  return {
    first: student.name.split(" ")[0],
    lastMock: daysAgo(last?.daysAgo ?? 0),
    question: question.question,
    missing: weak.missing,
    score: weak.score,
    redo: weak.redo,
    answerUrl: `${origin}/curated-30#${question.id}`,
    lessonTitle: lesson.title,
    lessonUrl: `${origin}${lesson.href}`,
    skill: skill?.name.toLowerCase() ?? "",
    tip: skill?.tip ?? "",
    streak: streak(student),
    interviewsInDays: cohort.interviewsInDays,
  };
}

// Keep both texts short: a message should fit on a phone screen, and a call prompt needs only the reason, the questions and the closing line.
const script = (...parts: string[]) => parts.join("\n\n");
const caller = (f: Facts, why: string) => `Call ${f.first} for ${cohort.name}. ${why}`;
const ask = (...questions: string[]) => ["Ask:", ...questions.map((q) => `- ${q}`)].join("\n");
const strongAnswer = (f: Facts) => `Tip at the end: include ${f.missing}.`;

export const templates: Template[] = [
  {
    id: "quiet",
    name: "Gone quiet",
    when: "No mock for a week",
    fits: (s) => statusOf(s) === "quiet",
    subject: () => "One question to get you going again",
    message: (f) => script(`Hi ${f.first}, your last mock was ${f.lastMock}. Try this out loud: “${f.question}”`, `Then compare: ${f.answerUrl}`),
    callPrompt: (f) =>
      script(
        caller(f, `Last mock interview: ${f.lastMock}.`),
        ask("What got in the way?", f.question, "Which day this week can you do a mock?"),
        strongAnswer(f),
      ),
  },
  {
    id: "first-mock",
    name: "First mock",
    when: "No mock yet",
    fits: (s) => statusOf(s) === "new",
    subject: () => "Your first mock interview",
    message: (f) =>
      script(`Hi ${f.first}, can you do your first ten-minute mock by tomorrow evening?`, `Warm up: “${f.question}”`, `Then compare: ${f.answerUrl}`),
    callPrompt: (f) =>
      script(
        caller(f, "No mock interview yet."),
        ask("Is anything stopping you?", f.question, "Which day can you do a ten-minute mock?"),
        "At the end: a low first score is normal.",
      ),
  },
  {
    id: "redo",
    name: "Redo the weak answer",
    when: "Weak answer not redone",
    fits: (s) => Boolean(s.weak) && s.weak?.redo === undefined,
    subject: () => "One answer worth doing again",
    message: (f) => script(`Hi ${f.first}, try this one again: “${f.question}”`, `Missing last time: ${f.missing}.`, `Read first: ${f.lessonUrl}`),
    callPrompt: (f) =>
      script(
        caller(f, "One mock interview answer is worth redoing."),
        ask(f.question, "Which day can you redo it in the app?"),
        strongAnswer(f),
      ),
  },
  {
    id: "progress",
    name: "Good progress",
    when: "Second try scored higher",
    fits: (s) => s.weak?.redo !== undefined && s.weak.redo > s.weak.score && statusOf(s) !== "ready",
    subject: () => "Your second attempt was better",
    message: (f) => script(`Hi ${f.first}, you went from ${f.score} to ${f.redo} out of 10 on “${f.question}”`, `Next tip: ${f.tip}`),
    callPrompt: (f) =>
      script(
        caller(f, `Their second try at one answer went from ${f.score} to ${f.redo} out of 10.`),
        ask("What did you change?", "Which day will you do your next mock interview?"),
        `Tip at the end: ${f.tip}`,
      ),
  },
  {
    id: "interviews",
    name: "Interviews are close",
    when: "Not ready yet",
    fits: (s) => statusOf(s) === "quiet" || statusOf(s) === "practising",
    subject: (f) => `Interviews open in ${f.interviewsInDays} days`,
    message: (f) =>
      script(
        `Hi ${f.first}, interviews open in ${f.interviewsInDays} days. You have ${f.streak} of the ${READY_STREAK} cleared mocks in a row you need. Can you do one this week?`,
        `Tip: ${f.tip}`,
      ),
    callPrompt: (f) =>
      script(
        caller(f, `Interviews open in ${f.interviewsInDays} days. They have cleared ${f.streak} of the ${READY_STREAK} mocks in a row they need.`),
        ask("Which day this week can you do a mock?", f.question),
        `Tip at the end: ${f.tip}`,
      ),
  },
  {
    id: "mentor",
    name: "Book a mentor mock",
    when: "Ready for a live mock",
    fits: (s) => statusOf(s) === "ready",
    subject: () => "You are ready for a live mock",
    message: (f) =>
      script(`Hi ${f.first}, you cleared ${f.streak} mocks in a row. Well done! Next is a live one with a mentor.`, "Which two times this week suit you for a Google Meet?"),
    callPrompt: (f) =>
      script(
        caller(f, `They cleared ${f.streak} mock interviews in a row. Next is a live one with a mentor.`),
        ask("Which day this week suits you?", "What time?", "What is a backup day and time?"),
        "At the end: a Google Meet invite will follow.",
      ),
  },
  {
    id: "check-in",
    name: "Check in",
    when: "Fits anyone",
    fits: () => true,
    subject: () => "How is your interview practice going?",
    message: (f) => `Hi ${f.first}, how is your interview practice going? If you are stuck, just reply.`,
    callPrompt: (f) =>
      script(
        caller(f, "A check-in on interview practice."),
        ask("How is it going?", "What would help most this week?"),
        "At the end: the team will read your answers.",
      ),
  },
];

/** Best fit first. The first one is preselected. */
export const templatesFor = (student: Student) => templates.filter((t) => t.fits(student));
