/**
 * The interview topics live here. They are not shown on the Curriculum page, which is for
 * engineering and M.Tech subjects. To add a lesson:
 *   1. add an entry to a module below
 *   2. create content/<topic>/<slug>.mdx
 * Order in this file is the reading order.
 */
export type Level = "Basic" | "Core" | "Advanced";
export type TopicSlug = "rag" | "behaviour" | "agents";

export type Lesson = {
  slug: string;
  title: string;
  /** Shorter label for the sidebar. */
  short: string;
  summary: string;
  level: Level;
};

export type Module = { title: string; lessons: Lesson[] };

export type Topic = {
  slug: TopicSlug;
  name: string;
  title: string;
  tagline: string;
  description: string;
  outcomes: string[];
  /** Who Mate interviews in the mock interview that this topic unlocks on /profile. Said out loud. */
  interviewRole: string;
  modules: Module[];
};

export const topics: Topic[] = [
  {
    slug: "rag",
    name: "RAG",
    title: "Retrieval-Augmented Generation",
    tagline: "Make a model answer from your documents instead of its memory.",
    description:
      "Follow a question from raw documents to a cited answer. You start with the plain pipeline, then improve retrieval one step at a time, and finish by measuring whether any of it helped.",
    outcomes: [
      "Draw the indexing and query pipelines from memory",
      "Choose a chunking and search strategy, and defend it",
      "Tell a retrieval failure from a generation failure",
    ],
    interviewRole: "RAG Engineer",
    modules: [
      {
        title: "Foundations",
        lessons: [
          { slug: "what-is-rag", title: "What RAG is and when to use it", short: "What is RAG", summary: "The problem it solves, and when a longer prompt or fine-tuning is the better choice.", level: "Basic" },
          { slug: "the-pipeline", title: "The RAG pipeline, end to end", short: "The pipeline", summary: "Two paths, indexing and querying, and what each stage hands to the next.", level: "Basic" },
        ],
      },
      {
        title: "Better retrieval",
        lessons: [
          { slug: "chunking", title: "Chunking documents", short: "Chunking", summary: "How to split text so each piece can be found and still makes sense alone.", level: "Core" },
          { slug: "embeddings", title: "Embeddings and vector search", short: "Embeddings", summary: "How text becomes vectors, how nearest-neighbour search works, and where it breaks.", level: "Core" },
          { slug: "hybrid-search", title: "Hybrid search and reranking", short: "Hybrid search", summary: "Combine keyword and vector results, then let a stronger model reorder them.", level: "Core" },
          { slug: "query-rewriting", title: "Rewriting the query", short: "Query rewriting", summary: "Fix vague, multi-part and follow-up questions before you search.", level: "Core" },
        ],
      },
      {
        title: "In production",
        lessons: [
          { slug: "grounded-answers", title: "Generating grounded answers", short: "Grounded answers", summary: "Prompt structure, citations, and teaching the model to say it does not know.", level: "Core" },
          { slug: "evaluation", title: "Evaluating and debugging RAG", short: "Evaluation", summary: "Measure retrieval and generation separately so you know which one to fix.", level: "Advanced" },
        ],
      },
    ],
  },
  {
    slug: "behaviour",
    name: "Behaviour",
    title: "Behavioural Interviews",
    tagline: "Turn your own experience into clear, specific answers.",
    description:
      "Behavioural rounds reward preparation more than charm. You learn what is being scored, build a small set of real stories, and practise fitting them to the questions that come up most.",
    outcomes: [
      "Know what the interviewer is writing down",
      "Prepare six stories that cover most questions",
      "Answer conflict and failure questions without dodging",
    ],
    interviewRole: "AI Engineer, behavioural round",
    modules: [
      {
        title: "Foundations",
        lessons: [
          { slug: "what-is-scored", title: "What behavioural interviews score", short: "What is scored", summary: "Why companies ask about your past, and the signals they listen for.", level: "Basic" },
          { slug: "star-method", title: "Answering with STAR", short: "STAR method", summary: "A structure that keeps your answer short and puts the weight on what you did.", level: "Basic" },
          { slug: "story-bank", title: "Building a story bank", short: "Story bank", summary: "Prepare six stories once and reuse them across dozens of questions.", level: "Core" },
        ],
      },
      {
        title: "The questions that come up",
        lessons: [
          { slug: "tell-me-about-yourself", title: "Tell me about yourself", short: "About yourself", summary: "A ninety-second opening that steers the rest of the interview.", level: "Basic" },
          { slug: "conflict", title: "Conflict and disagreement", short: "Conflict", summary: "Show that you can disagree, stay fair to the other person, and move on.", level: "Core" },
          { slug: "failure", title: "Failure and feedback", short: "Failure", summary: "Pick a real failure, own your part, and prove that something changed.", level: "Core" },
          { slug: "leadership", title: "Ownership and leading without authority", short: "Leadership", summary: "Demonstrate influence and scope when nobody reported to you.", level: "Advanced" },
        ],
      },
    ],
  },
  {
    slug: "agents",
    name: "Agents",
    title: "AI Agents",
    tagline: "Give a model tools and a goal, and keep it under control.",
    description:
      "An agent is a model calling tools in a loop. The loop is easy to write and hard to make reliable, so most of this topic is about tools, context, limits and measurement.",
    outcomes: [
      "Write the agent loop without a framework",
      "Decide when a fixed workflow beats an agent",
      "Limit the damage a wrong or hijacked agent can do",
    ],
    interviewRole: "AI Agent Engineer",
    modules: [
      {
        title: "Foundations",
        lessons: [
          { slug: "what-is-an-agent", title: "What makes something an agent", short: "What is an agent", summary: "The line between a single call, a workflow and an agent, and why it matters.", level: "Basic" },
          { slug: "the-loop", title: "The agent loop", short: "The agent loop", summary: "The few lines of code at the centre of every agent, and how they stop.", level: "Basic" },
          { slug: "tool-design", title: "Designing tools a model can use", short: "Tool design", summary: "Names, descriptions, parameters and errors, written for a model as the reader.", level: "Core" },
        ],
      },
      {
        title: "Building with agents",
        lessons: [
          { slug: "workflow-patterns", title: "Workflow patterns to try first", short: "Workflow patterns", summary: "Chaining, routing, parallel calls and evaluator loops: often all you need.", level: "Core" },
          { slug: "planning", title: "Planning and reflection", short: "Planning", summary: "ReAct, plan-then-execute and self-correction, and what each one costs.", level: "Core" },
          { slug: "memory", title: "Memory and context", short: "Memory", summary: "Decide what stays in the window, what gets summarised and what is stored outside.", level: "Core" },
          { slug: "multi-agent", title: "Multi-agent systems", short: "Multi-agent", summary: "When splitting work across agents pays off, and when it only adds cost.", level: "Advanced" },
        ],
      },
      {
        title: "In production",
        lessons: [
          { slug: "guardrails", title: "Guardrails and prompt injection", short: "Guardrails", summary: "Assume the agent will be fooled, and design so that it does not matter much.", level: "Advanced" },
          { slug: "evaluation", title: "Evaluating agents", short: "Evaluation", summary: "Score outcomes, read traces, and run every task more than once.", level: "Advanced" },
        ],
      },
    ],
  },
];

export type LessonRef = Lesson & { id: string; href: string; topic: TopicSlug; index: number };

export const lessonsOf = (topic: Topic): LessonRef[] =>
  topic.modules
    .flatMap((m) => m.lessons)
    .map((l, index) => ({ ...l, index, topic: topic.slug, id: `${topic.slug}/${l.slug}`, href: `/${topic.slug}/${l.slug}` }));

export const allLessons: LessonRef[] = topics.flatMap(lessonsOf);
export const getTopic = (slug: string) => topics.find((t) => t.slug === slug);
export const getLesson = (id: string) => allLessons.find((l) => l.id === id);
