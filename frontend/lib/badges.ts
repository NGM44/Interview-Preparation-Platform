"use client";

import { allLessons, lessonsOf, topics, type TopicSlug } from "@/content/curriculum";
import { questions } from "@/content/curated-30";
import { PASS_MARK } from "@/content/practice";
import { average, type Interview } from "./interviews";
import { passed, useScores } from "./practice";
import { useProgress } from "./progress";

export type BadgeId = TopicSlug | "first-lesson" | "curated-30" | "practice" | "first-interview" | "strong-interview";

/** A badge fills up as `value` gets closer to `goal`. Nothing is saved about it: it is worked out from the progress. */
export type Badge = {
  id: BadgeId;
  name: string;
  /** What to do for it. */
  how: string;
  /** Where to do that. */
  href: string;
  /** The topic it is for. Collecting it unlocks that topic's rewards. */
  topic?: TopicSlug;
  value: number;
  goal: number;
  /** Counted from the interviews on the voice server, so it is unknown while that is off. */
  fromServer?: boolean;
};

export const collected = (badge: Badge) => badge.value >= badge.goal;

const PRACTICE_GOAL = 10;
const STRONG_AVERAGE = 8;

/** Every badge, with how far the learner is. Without `interviews`, the interview badges stay empty. */
export function useBadges(interviews: Interview[] = []): Badge[] {
  const { lessons, questions: ticked } = useProgress();
  const scores = useScores();

  const next = allLessons.find((l) => !lessons[l.id]) ?? allLessons[0];
  const finished = interviews.filter((i) => i.finished && i.answers.length);
  const averages = finished.filter((i) => i.answers.length === i.total).map((i) => average(i.answers));

  const badges: Badge[] = [
    { id: "first-lesson", name: "First step", how: "Complete your first lesson", href: next.href, value: allLessons.filter((l) => lessons[l.id]).length, goal: 1 },
    ...topics.map((topic) => {
      const own = lessonsOf(topic);
      return { id: topic.slug, name: topic.name, how: `Complete all ${own.length} ${topic.name} lessons`, href: `/${topic.slug}`, topic: topic.slug, value: own.filter((l) => lessons[l.id]).length, goal: own.length };
    }),
    { id: "curated-30", name: "Curated 30", how: `Tick off all ${questions.length} interview questions`, href: "/curated-30", value: questions.filter((q) => ticked[q.id]).length, goal: questions.length },
    { id: "practice", name: "Sharp answers", how: `Score ${PASS_MARK} or more on ${PRACTICE_GOAL} practice questions`, href: "/practice", value: Object.values(scores).filter(passed).length, goal: PRACTICE_GOAL },
    { id: "first-interview", name: "First interview", how: "Finish a mock interview", href: "/interview", value: finished.length, goal: 1, fromServer: true },
    { id: "strong-interview", name: "Strong interview", how: `Average ${STRONG_AVERAGE} out of 10 in a full mock interview`, href: "/interview", value: Math.max(0, ...averages), goal: STRONG_AVERAGE, fromServer: true },
  ];
  return badges.map((badge) => ({ ...badge, value: Math.min(badge.value, badge.goal) }));
}
