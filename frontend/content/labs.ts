import { getLesson, type TopicSlug } from "./curriculum";

/**
 * Labs shown in the "Interactive Lab" section of each topic.
 * To add one: add an entry here, then map its slug to a component in
 * components/labs/index.tsx. Link to it from a lesson with <LabLink slug="..." />.
 */
export type LabSlug = "chunking" | "embeddings" | "hybrid-search" | "star-checker" | "story-bank" | "agent-loop" | "prompt-injection";

export type Lab = {
  slug: LabSlug;
  topic: TopicSlug;
  title: string;
  summary: string;
  /** Id of the lesson it goes with, `<topic>/<slug>`. */
  lesson: string;
};

export const labs: Lab[] = [
  { slug: "chunking", topic: "rag", lesson: "rag/chunking", title: "Chunking lab", summary: "Cut one document five ways, see what gets stored, then ask it a question and compare what each way finds." },
  { slug: "embeddings", topic: "rag", lesson: "rag/embeddings", title: "Embeddings lab", summary: "Type sentences, see which ones land close together, and find the cases where meaning gets blurred." },
  { slug: "hybrid-search", topic: "rag", lesson: "rag/hybrid-search", title: "Hybrid search lab", summary: "Run keyword and vector search side by side, merge them, and see when merging helps or hurts." },
  { slug: "star-checker", topic: "behaviour", lesson: "behaviour/star-method", title: "STAR answer lab", summary: "Write an answer, check its balance and wording as you type, then practise it against the clock." },
  { slug: "story-bank", topic: "behaviour", lesson: "behaviour/story-bank", title: "Story bank lab", summary: "Map your stories to the signals interviewers score, find the gaps, then try a mock round." },
  { slug: "agent-loop", topic: "agents", lesson: "agents/the-loop", title: "Agent loop lab", summary: "Break a tool, change the limits, and watch what the loop does and what it costs." },
  { slug: "prompt-injection", topic: "agents", lesson: "agents/guardrails", title: "Prompt injection lab", summary: "Give an agent tools, let a web page attack it, and find the defences that hold when the model is fooled." },
];

export const labHref = (lab: Lab) => `/${lab.topic}/lab/${lab.slug}`;
export const labsOf = (topic: TopicSlug) => labs.filter((l) => l.topic === topic);
export const getLab = (slug: string) => labs.find((l) => l.slug === slug);
export const labOfLesson = (lessonId: string) => labs.find((l) => l.lesson === lessonId);
export const lessonOfLab = (lab: Lab) => getLesson(lab.lesson)!;
