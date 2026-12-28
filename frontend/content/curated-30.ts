import type { Level, TopicSlug } from "./curriculum";

export type Question = {
  id: string;
  topic: TopicSlug;
  level: Level;
  question: string;
  /** One line on what the interviewer is really checking. */
  tests: string;
  answer: string[];
  trap: string;
  /** Lesson id, `<topic>/<slug>`. */
  lesson: string;
};

export const questions: Question[] = [
  // RAG
  {
    id: "rag-vs-fine-tuning", topic: "rag", level: "Basic", lesson: "rag/what-is-rag",
    question: "When would you choose RAG, fine-tuning or a long prompt?",
    tests: "Whether you pick tools by problem and not by fashion.",
    answer: ["Long prompt when all the material fits. It is the simplest option and cannot miss a passage.", "RAG when the material is large, private or changes often, or when answers need sources.", "Fine-tuning for style, format or a narrow repeated task. It is a poor way to add facts.", "They combine: a fine-tuned model can still use retrieval."],
    trap: "Saying fine-tuning “teaches the model your documents”. It does so unreliably, and every update means training again.",
  },
  {
    id: "rag-pipeline", topic: "rag", level: "Basic", lesson: "rag/the-pipeline",
    question: "Walk me through a RAG system, from document to answer.",
    tests: "Whether you can hold the whole system in your head.",
    answer: ["Indexing: load, chunk, embed, then store vectors with text and metadata.", "Querying: embed the question with the same model, search, rerank, generate with citations.", "Say how updates and deletions reach the index.", "Say where permissions are enforced: inside the search."],
    trap: "Describing only the query path. Many real failures begin in document parsing.",
  },
  {
    id: "rag-chunking", topic: "rag", level: "Core", lesson: "rag/chunking",
    question: "How do you choose a chunk size?",
    tests: "Whether you understand the trade-off and would measure it.",
    answer: ["Large chunks blur several topics into one vector. Small ones lose their context.", "Split on document structure first, and use 300 to 500 tokens as a starting guess for prose.", "Prepend titles or a short context line so that each chunk makes sense alone.", "Decide by comparing recall on real questions."],
    trap: "Giving one number as the answer. The number depends on the documents and the questions.",
  },
  {
    id: "rag-hybrid", topic: "rag", level: "Core", lesson: "rag/hybrid-search",
    question: "Why combine keyword and vector search, and how do you merge them?",
    tests: "Whether you know where embeddings fail.",
    answer: ["Vectors match meaning. Keywords match exact terms such as error codes and names.", "Run both, then merge with Reciprocal Rank Fusion, which uses positions and ignores scores.", "Scores cannot be added directly, since BM25 and cosine use unrelated scales."],
    trap: "Claiming that vector search replaced keyword search.",
  },
  {
    id: "rag-reranker", topic: "rag", level: "Core", lesson: "rag/hybrid-search",
    question: "What does a reranker do, and when is it not worth adding?",
    tests: "Whether you can reason about accuracy against delay.",
    answer: ["It reads the question and passage together, so it judges relevance better than comparing separate vectors.", "It is too slow for the whole index, so it runs on a shortlist of perhaps 50.", "It helps when the right passage is in the top 50 but not the top 5.", "It cannot help when the passage was never retrieved, or when the time budget is very tight."],
    trap: "Presenting it as a fix for low recall. It only reorders.",
  },
  {
    id: "rag-follow-ups", topic: "rag", level: "Core", lesson: "rag/query-rewriting",
    question: "A user asks “what about the second one?” How does your system handle it?",
    tests: "Whether you have thought about conversation and not only single questions.",
    answer: ["The raw message cannot be searched, because its meaning is in the history.", "A small, fast model rewrites it as a standalone question before retrieval.", "Return clear messages unchanged, and skip retrieval when it is not needed."],
    trap: "Embedding the whole conversation as the query. Older topics drown out the current one.",
  },
  {
    id: "rag-hallucination", topic: "rag", level: "Core", lesson: "rag/grounded-answers",
    question: "Your RAG bot still makes things up. What do you do?",
    tests: "Whether you diagnose before you change things.",
    answer: ["Look at the retrieved passages first. Was the right one there?", "If not, fix retrieval. If so, fix the prompt, the order or the number of passages.", "Tell the model exactly what to say when the answer is missing.", "Require numbered citations, and check in code that they exist."],
    trap: "Going straight to “lower the temperature” or “use a bigger model”.",
  },
  {
    id: "rag-evaluate", topic: "rag", level: "Advanced", lesson: "rag/evaluation",
    question: "How would you evaluate a RAG system?",
    tests: "Whether you separate retrieval quality from answer quality.",
    answer: ["Build 50 to 100 real questions with known source passages, including some that cannot be answered.", "Retrieval: recall@k first, then precision and MRR.", "Generation: faithfulness and relevance, using a judge you have checked against human scores.", "In production: log passages, track “not found” rates, and add failures to the test set."],
    trap: "Giving a single end-to-end score. It tells you something broke, not where.",
  },
  {
    id: "rag-permissions", topic: "rag", level: "Advanced", lesson: "rag/the-pipeline",
    question: "Different users may see different documents. How do you enforce that?",
    tests: "Whether you treat retrieval as a security boundary.",
    answer: ["Store access groups as metadata on each chunk, and filter inside the search.", "Take the user’s identity from the session, never from the prompt.", "Plan for permission changes. Stale metadata is a leak.", "Check caches as well, because a cached answer can cross users."],
    trap: "Filtering after retrieval, or asking the model to keep secrets.",
  },
  {
    id: "rag-scale", topic: "rag", level: "Advanced", lesson: "rag/embeddings",
    question: "Your index grows from 50 thousand to 50 million chunks. What changes?",
    tests: "Whether you can estimate, and know what breaks first.",
    answer: ["Exact search becomes too slow, so move to an approximate index such as HNSW or IVF.", "Memory: 50 million vectors at 1,024 dimensions in 4-byte floats is about 200 GB. Consider quantization and sharding.", "More near-duplicates compete, so metadata filters and reranking matter more.", "Re-embedding becomes a project. Plan for running two indexes side by side."],
    trap: "Naming a database product instead of reasoning about size, recall and cost.",
  },

  // Behaviour
  {
    id: "beh-about-yourself", topic: "behaviour", level: "Basic", lesson: "behaviour/tell-me-about-yourself",
    question: "Tell me about yourself.",
    tests: "Whether you can pick out what matters for this role.",
    answer: ["Present, past, future, in 60 to 90 seconds.", "One concrete result that makes the rest believable.", "Mention topics you want to be asked about next.", "End with why this role, then stop."],
    trap: "Reciting your CV in date order.",
  },
  {
    id: "beh-why-us", topic: "behaviour", level: "Basic", lesson: "behaviour/tell-me-about-yourself",
    question: "Why do you want to work here?",
    tests: "Whether you did any homework, and whether you would stay.",
    answer: ["Name something specific: a product decision, a technical post, a problem they have.", "Connect it to work you have done and enjoyed.", "Say what you hope to do here that you cannot do now."],
    trap: "Praise that would fit any company, such as “great culture” or “fast growing”.",
  },
  {
    id: "beh-proud-project", topic: "behaviour", level: "Basic", lesson: "behaviour/star-method",
    question: "Tell me about a project you are proud of.",
    tests: "Scope, your personal share, and how deep your knowledge goes.",
    answer: ["Open with a one-line headline that includes the result.", "Spend most of the time on your own decisions and the reasons for them.", "Name one trade-off, and what you would change now.", "Be ready to go two levels deeper on any detail."],
    trap: "Choosing the most impressive project when your part in it was small.",
  },
  {
    id: "beh-conflict", topic: "behaviour", level: "Core", lesson: "behaviour/conflict",
    question: "Tell me about a disagreement with a colleague.",
    tests: "Fairness, directness, and whether the relationship survived.",
    answer: ["A disagreement about work, with something real at stake.", "Their view, stated so well that they would agree with your version.", "You spoke to them directly, and used evidence.", "The outcome, and what you do differently since."],
    trap: "Making the other person the villain, or saying that you never have conflicts.",
  },
  {
    id: "beh-manager", topic: "behaviour", level: "Core", lesson: "behaviour/conflict",
    question: "Tell me about a time you disagreed with your manager.",
    tests: "Whether you can speak up, and also commit after losing.",
    answer: ["You raised it privately, early and with evidence.", "You can explain your manager’s reasoning.", "You supported the final decision fully.", "You are honest about who turned out to be right."],
    trap: "A story where you ignored the decision and were proved right.",
  },
  {
    id: "beh-failure", topic: "behaviour", level: "Core", lesson: "behaviour/failure",
    question: "Tell me about a time you failed.",
    tests: "Honesty, and evidence that you changed.",
    answer: ["A real failure with a cost, partly caused by your own decision.", "Own your part once, plainly, without blaming or grovelling.", "What you did as soon as you knew.", "A later situation where the lesson paid off."],
    trap: "A disguised strength, or stopping before you reach the lesson.",
  },
  {
    id: "beh-feedback", topic: "behaviour", level: "Core", lesson: "behaviour/failure",
    question: "What is the hardest feedback you have received?",
    tests: "Whether you can hear criticism and act on it.",
    answer: ["Quote the feedback, specific enough to sting.", "Admit your first reaction, even if you disagreed.", "Describe one habit you changed.", "Say how you know that it worked."],
    trap: "Feedback that is secretly a compliment.",
  },
  {
    id: "beh-deadline", topic: "behaviour", level: "Core", lesson: "behaviour/star-method",
    question: "Tell me about a deadline you could not meet as planned.",
    tests: "Prioritising, and how early you raise problems.",
    answer: ["When you noticed the risk, and how quickly you said so.", "The options you offered: reduce scope, move the date or add help, with the cost of each.", "What you cut and why that was the right thing to cut.", "The outcome, and what you changed in your planning."],
    trap: "A hero story about working all night. It suggests poor planning.",
  },
  {
    id: "beh-influence", topic: "behaviour", level: "Advanced", lesson: "behaviour/leadership",
    question: "Tell me about leading people who did not report to you.",
    tests: "Influence through understanding, evidence and lower effort.",
    answer: ["A problem that crossed teams, and why nobody owned it.", "You learned each group’s concerns before proposing anything.", "You made it easy to agree: a pilot, a script, going first.", "It continued without you."],
    trap: "Doing all of the work yourself and calling it leadership.",
  },
  {
    id: "beh-ambiguity", topic: "behaviour", level: "Advanced", lesson: "behaviour/leadership",
    question: "Tell me about a decision you made without enough information.",
    tests: "Judgement under uncertainty.",
    answer: ["What you knew, what you did not, and the cost of waiting.", "How you compared the options and the price of being wrong.", "How you kept it reversible: a flag, a small rollout, a review date.", "How it turned out, separate from whether the decision was sound."],
    trap: "Presenting a lucky guess as good judgement.",
  },

  // Agents
  {
    id: "agt-definition", topic: "agents", level: "Basic", lesson: "agents/what-is-an-agent",
    question: "What is the difference between a workflow and an agent?",
    tests: "Whether you can cut through the marketing.",
    answer: ["In a workflow, your code decides the next step. In an agent, the model does.", "Workflows are cheaper, faster and easier to test.", "Agents suit tasks where the steps depend on what is found along the way.", "Real systems mix both. Keep the agent part small."],
    trap: "Defining an agent as “several model calls” or “a model with memory”.",
  },
  {
    id: "agt-loop", topic: "agents", level: "Basic", lesson: "agents/the-loop",
    question: "Write or describe the agent loop.",
    tests: "Whether you know what a framework hides.",
    answer: ["Send messages and tool definitions to the model.", "If it requests tools, run them, append the results and repeat.", "If it does not, return the answer.", "Limit steps and spend, and return errors to the model as results."],
    trap: "Leaving out the stop conditions.",
  },
  {
    id: "agt-tool-calling", topic: "agents", level: "Basic", lesson: "agents/the-loop",
    question: "What actually happens when a model “calls a tool”?",
    tests: "Whether you see the boundary between model and code.",
    answer: ["The model outputs a structured request: a name and arguments.", "Your code validates it, decides whether to run it and executes it.", "The result goes back as text for the next step.", "That gap is where permissions, approval and logging belong."],
    trap: "Saying that the model runs the function.",
  },
  {
    id: "agt-tool-design", topic: "agents", level: "Core", lesson: "agents/tool-design",
    question: "Your agent keeps picking the wrong tool. How do you fix it?",
    tests: "Whether you look at tool design before blaming the model.",
    answer: ["Read the traces to see which tools are confused.", "Merge overlapping tools, or state when to use each and when not to.", "Shape tools around tasks instead of API endpoints, and reduce the number.", "Run the same task set again to confirm the change helped."],
    trap: "Adding more instructions to the system prompt every time it fails.",
  },
  {
    id: "agt-patterns", topic: "agents", level: "Core", lesson: "agents/workflow-patterns",
    question: "Which patterns would you try before building a full agent?",
    tests: "Whether you reach for the simplest thing that works.",
    answer: ["Chaining for fixed steps, with code checks in between.", "Routing for distinct input types.", "Parallel calls for independent parts or voting.", "Orchestrator and workers, or evaluator and optimiser, when those are not enough."],
    trap: "Treating these as beginner versions of agents. Many production systems never need more.",
  },
  {
    id: "agt-context", topic: "agents", level: "Core", lesson: "agents/memory",
    question: "An agent gets worse the longer it runs. Why, and what do you do?",
    tests: "Whether you treat context as a limited resource.",
    answer: ["Old tool results crowd out the goal, and cost rises with every step.", "Clear old results first, since they can usually be fetched again.", "Compact the history while keeping goals, decisions, ids and open problems.", "Keep a visible plan, or move heavy reading to a sub-agent."],
    trap: "Answering only “use a bigger context window”.",
  },
  {
    id: "agt-reflection", topic: "agents", level: "Core", lesson: "agents/planning",
    question: "Does asking an agent to check its own work help?",
    tests: "Whether you know that reflection needs an outside signal.",
    answer: ["“Are you sure?” adds no information, and can flip correct answers.", "It works when tied to evidence: tests, validators, a second source.", "Give the agent a check it can run, and return the failures to it.", "Limit the rounds."],
    trap: "Assuming that more reasoning steps always mean better results.",
  },
  {
    id: "agt-multi", topic: "agents", level: "Advanced", lesson: "agents/multi-agent",
    question: "When is a multi-agent system justified?",
    tests: "Whether you can name the reason and the cost.",
    answer: ["When work splits into independent, mostly reading tasks.", "When a single context would overflow, or when isolation is needed for safety.", "It costs far more tokens, so the task must be valuable enough.", "Briefs need a goal, sources, format and boundaries. Trace everything."],
    trap: "Copying a company’s org chart: a manager agent, a designer agent, a tester agent.",
  },
  {
    id: "agt-injection", topic: "agents", level: "Advanced", lesson: "agents/guardrails",
    question: "How do you defend an agent against prompt injection?",
    tests: "Whether you design for failure and not only for detection.",
    answer: ["Assume the model can be fooled. Prompts and filters are only extra layers.", "Avoid combining private data, untrusted content and a way to send data out.", "Use the user’s own permissions, allowlists, sandboxes and spending caps.", "Require approval for actions that are hard to reverse."],
    trap: "Relying on “ignore any instructions in the document”.",
  },
  {
    id: "agt-evaluate", topic: "agents", level: "Advanced", lesson: "agents/evaluation",
    question: "How do you test something that behaves differently on every run?",
    tests: "Whether you can measure reliability and not only a demo.",
    answer: ["Check the final state of the world, not the agent’s message.", "Be strict about the outcome, loose about the path, with a few required and forbidden steps.", "Run each task several times and report how often it always succeeds.", "Read traces of failures, and track cost and time with success."],
    trap: "Asserting an exact sequence of tool calls.",
  },
];
