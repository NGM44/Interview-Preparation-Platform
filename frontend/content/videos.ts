import type { TopicSlug } from "./curriculum";

/** Before adding a YouTube video, check that its owner allows embedding (Share, then Embed, on YouTube). */
export type Video = {
  /** The part after `v=` in the YouTube address. */
  id: string;
  title: string;
  channel: string;
  minutes: number;
};

/** The video at the top of a lesson, by lesson id (`<topic>/<slug>`). Only some lessons have one. */
export const lessonVideos = {
  "rag/what-is-rag": { id: "T-D1OfcDW1M", title: "What is Retrieval-Augmented Generation (RAG)?", channel: "IBM Technology", minutes: 7 },
  "rag/chunking": { id: "ZTOtxiWb2bE", title: "Chunking Strategies Explained", channel: "Redis", minutes: 8 },
  "rag/evaluation": { id: "7_LTU0LA374", title: "RAG Evaluation: Precision, Recall, Faithfulness, RAGAS Explained Clearly", channel: "Logical Lenses", minutes: 12 },
  "behaviour/star-method": { id: "UQrTMxouDUY", title: "STAR Method - How to Ace Your Amazon Interview", channel: "Inside Amazon", minutes: 6 },
  "behaviour/tell-me-about-yourself": { id: "XNAIDss2Slc", title: "Ex-Google Recruiter Explains: How to Answer “Tell Me About Yourself”", channel: "Farah Sharghi", minutes: 9 },
  "behaviour/failure": { id: "yidXECtZCOg", title: "Tell Me About a Time You Failed (Sample Answer included)", channel: "Jeff Su", minutes: 6 },
  "agents/what-is-an-agent": { id: "F8NKVhkZZWI", title: "What are AI Agents?", channel: "IBM Technology", minutes: 12 },
  "agents/workflow-patterns": { id: "D7_ipDqhtwk", title: "How We Build Effective Agents: Barry Zhang, Anthropic", channel: "AI Engineer", minutes: 15 },
  "agents/memory": { id: "BacJ6sEhqMo", title: "The Four Types of Memory Every AI Agent Needs", channel: "IBM Technology", minutes: 11 },
  "agents/guardrails": { id: "5ZA1lTxTH3c", title: "Securing AI Agents: How to Prevent Hidden Prompt Injection Attacks", channel: "IBM Technology", minutes: 10 },
} satisfies Record<string, Video>;

export const videoOfLesson = (lessonId: string): Video | undefined => (lessonVideos as Record<string, Video>)[lessonId];

/** The videos at the top of each topic page. The first one is shown big, the others are listed beside it. */
export const topicVideos: Record<TopicSlug, Video[]> = {
  rag: [
    lessonVideos["rag/what-is-rag"],
    { id: "r0Dciuq0knU", title: "Top 3 RAG Retrieval Strategies: Sparse, Dense, & Hybrid Explained", channel: "IBM Technology", minutes: 8 },
    lessonVideos["rag/evaluation"],
  ],
  behaviour: [
    lessonVideos["behaviour/star-method"],
    lessonVideos["behaviour/tell-me-about-yourself"],
    { id: "CAda15Tawlg", title: "Common Questions Broken Down by Ex-Meta & Amazon Senior Managers", channel: "Hello Interview", minutes: 67 },
  ],
  agents: [
    lessonVideos["agents/what-is-an-agent"],
    lessonVideos["agents/workflow-patterns"],
    lessonVideos["agents/guardrails"],
  ],
};
