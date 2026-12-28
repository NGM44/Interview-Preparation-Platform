import { questions as curated } from "@/content/curated-30";
import { getLesson, getTopic, topics } from "@/content/curriculum";
import { genai, spellOut, type PracticePart, type PracticeQuestion } from "@/content/practice";
import { getLessonSource } from "./content";

export type PracticeSet = { slug: string; name: string; summary: string };
type Part = Omit<PracticePart, "questions"> & { questions: PracticeQuestion[] };
export type PracticePlan = {
  title: string;
  parts: Part[];
  /** Names that speech recognition should expect, when they differ from the usual ones. */
  vocabulary?: string[];
};

/** Everything that can be practised: the GenAI interview, then each topic. */
export const practiceSets: PracticeSet[] = [
  { slug: "genai", name: "GenAI interview", summary: "Large language models, embeddings, retrieval, vector databases (Pinecone, Weaviate, FAISS) and frameworks (LangChain, Semantic Kernel, DSPy)." },
  ...topics.map((t) => ({ slug: t.slug, name: t.name, summary: t.tagline })),
];

function curatedQuestion(id: string): PracticeQuestion {
  const { question, answer, trap } = curated.find((q) => q.id === id)!;
  return { id, question: spellOut(question), points: answer.map(spellOut), trap };
}

export function getPlan(slug: string): PracticePlan | undefined {
  if (slug === "genai")
    return {
      title: "Generative Artificial Intelligence",
      parts: genai.map((part) => ({ ...part, questions: part.questions.map((q) => (typeof q === "string" ? curatedQuestion(q) : q)) })),
    };

  const topic = getTopic(slug);
  if (!topic) return undefined;
  const asked = curated.filter((q) => q.topic === topic.slug);
  return {
    title: topic.title,
    // One part per lesson, in the order the questions come. Mate explains it from the lesson text.
    parts: [...new Set(asked.map((q) => q.lesson))].map((id) => {
      const lesson = getLesson(id)!;
      return {
        title: lesson.title,
        notes: `${lesson.summary}\n\n${getLessonSource(lesson.topic, lesson.slug).source}`,
        questions: asked.filter((q) => q.lesson === id).map((q) => curatedQuestion(q.id)),
      };
    }),
  };
}

/** Every question on the site once, grouped by what it is about. Mock interviews pick from these. */
export function getLibrary(): Part[] {
  const seen = new Set<string>();
  // The topics come first: their notes are whole lessons.
  return [...topics.map((t) => t.slug), "genai"].flatMap((slug) => getPlan(slug)!.parts).flatMap((part) => {
    const questions = part.questions.filter((q) => !seen.has(q.id));
    questions.forEach((q) => seen.add(q.id));
    return questions.length ? [{ ...part, questions }] : [];
  });
}

export const questionIds = (slug: string) => getPlan(slug)!.parts.flatMap((part) => part.questions.map((q) => q.id));
