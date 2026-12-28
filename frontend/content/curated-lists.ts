import { questions, type Question } from "./curated-30";
import { hrRound } from "./curated/hr-round";
import { llmBasics } from "./curated/llm-basics";
import { systemDesign } from "./curated/system-design";
import { topics, type TopicSlug } from "./curriculum";

/** Like a question in Curated 30, but it needs no topic, and no lesson if none covers it. */
export type ListQuestion = Omit<Question, "topic" | "lesson"> & { lesson?: string };

export type QuestionList = {
  slug: string;
  name: string;
  /** One line for the cards on Home. */
  summary: string;
  /** Opens the list's own page. */
  intro: string;
  /** `topic` only sets the icon. */
  groups: { title: string; topic?: TopicSlug; questions: ListQuestion[] }[];
};

export const curated30: QuestionList = {
  slug: "curated-30",
  name: "Curated 30",
  summary: "The interview questions worth preparing first, ten per topic.",
  intro: "Short on time? Start here. Ten questions each on RAG, Behaviour and Agents.",
  groups: topics.map((t) => ({ title: t.name, topic: t.slug, questions: questions.filter((q) => q.topic === t.slug) })),
};

/**
 * Every list, in the order the cards show them. To add one, create content/curated/<slug>.ts and add it here.
 * Ticks and stars are saved by question id, so an id must not be used twice.
 */
export const curatedLists: QuestionList[] = [curated30, llmBasics, systemDesign, hrRound];

export const questionsOf = (list: QuestionList) => list.groups.flatMap((g) => g.questions);

/** Curated 30 keeps its first address, because reminders already sent to learners link to it. */
export const listHref = (list: QuestionList) => (list.slug === curated30.slug ? "/curated-30" : `/curated/${list.slug}`);
