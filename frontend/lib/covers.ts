import { questions } from "@/content/curated-30";
import { allLessons, getLesson, getTopic } from "@/content/curriculum";
import { genai, spellOut } from "@/content/practice";
import type { Answer } from "./interviews";

/** Where the site teaches something: a lesson of RAG, Behaviour or Agents, or else a part of the GenAI practice set. */
export type Cover = { title: string; href: string; action: string; area: { name: string; href: string } };

const lessonOf = new Map(questions.map((q) => [spellOut(q.question), q.lesson]));
const partOf = new Map(genai.flatMap((part) => part.questions.flatMap((q) => (typeof q === "string" ? [] : [[q.question, part.title] as const]))));

/**
 * What to learn for an answer, or null if the site doesn't cover it. An interview for a real job names its topics itself,
 * and a cloned one has rounds, so the name of the topic is not enough. The site knows the lesson of its own questions.
 * For the others, the server finds the lesson that is closest in meaning.
 */
export function coverOf({ question, topic, lesson: closest }: Answer): Cover | null {
  const lesson = getLesson(lessonOf.get(question) ?? "") ?? allLessons.find((l) => l.title === topic) ?? getLesson(closest ?? "");
  if (lesson) return { title: lesson.title, href: lesson.href, action: "Read the lesson", area: { name: getTopic(lesson.topic)!.name, href: `/${lesson.topic}` } };
  const part = partOf.get(question);
  return part ? { title: part, href: "/practice/genai", action: "Practise with Mate", area: { name: "GenAI interview", href: "/practice" } } : null;
}
