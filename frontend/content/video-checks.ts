import type { QuizItem } from "@/components/mdx/quiz";

/** A question that stops a video, to see whether the learner is following it. Times are in seconds. */
export type VideoCheck = QuizItem & {
  /** What is being taught when the video stops. The question is about this. */
  topic: string;
  /** When the video stops. About every five minutes, at the end of a sentence. */
  at: number;
  /** Where that topic starts, for "Watch that part again". */
  from: number;
};

/** Futurense points for an answer. A wrong one still earns a little, and a skipped question earns nothing. */
export const CHECK_POINTS = { right: 10, wrong: 2 };

/**
 * The checks of each YouTube video, by its id and in the order they come. A video that is not here plays without any.
 * Ask about the idea being taught just before the stop, not about the speaker's stories or examples.
 */
const videoChecks: Record<string, VideoCheck[]> = {
  // What is Retrieval-Augmented Generation (RAG)?
  "T-D1OfcDW1M": [
    {
      topic: "Keeping answers up to date",
      at: 300,
      from: 270,
      q: "New information comes out after a model was trained. With RAG, what do you do so that its answers stay up to date?",
      options: ["Retrain the model on the new information", "Add the new information to the data store", "Tell the model in the prompt to be more careful"],
      answer: 1,
      why: "With RAG, the model retrieves from the data store before it answers. Updating the store is enough, so there is no need to retrain the model.",
    },
  ],
  // Top 3 RAG Retrieval Strategies: Sparse, Dense, & Hybrid Explained
  r0Dciuq0knU: [
    {
      topic: "Dense retrieval",
      at: 308,
      from: 211,
      q: "How does dense retrieval decide which documents match a query?",
      options: ["It compares their meaning, using vectors", "It counts how often the query’s words appear", "It asks the LLM to read every document"],
      answer: 0,
      why: "An embedding model turns the query and the documents into vectors, and texts with a similar meaning land close together. Counting words is sparse retrieval.",
    },
  ],
  // RAG Evaluation: Precision, Recall, Faithfulness, RAGAS Explained Clearly
  "7_LTU0LA374": [
    {
      topic: "F1 score",
      at: 308,
      from: 215,
      q: "Which two measures does the F1 score combine into one number?",
      options: ["BLEU and ROUGE", "Length and wording", "Precision and recall"],
      answer: 2,
      why: "Precision is how many of the predicted items are correct. Recall is how many of the correct items were found. F1 is the harmonic mean of the two.",
    },
    {
      topic: "RAG evaluation metrics",
      at: 612,
      from: 486,
      q: "What does faithfulness measure in a RAG system?",
      options: ["How much of the retrieved context is relevant", "Whether the retrieved context supports the answer", "How directly the answer responds to the question"],
      answer: 1,
      why: "Faithfulness drops when the answer says something the retrieved context does not. The other two are context precision and answer relevance.",
    },
  ],
};

export const checksOf = (videoId: string): VideoCheck[] => videoChecks[videoId] ?? [];
