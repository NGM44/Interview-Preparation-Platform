import type { TopicSlug } from "./curriculum";
import { firstInterviewer, secondInterviewer } from "./interviewers";

/**
 * The subject matter experts on /live, who interview learners on Google Meet. Everyone here is made up, but
 * interviews are booked with the real accounts in interviewers.ts.
 */
export type Expert = {
  id: string;
  name: string;
  role: string;
  years: number;
  industry: string;
  /** Completing this topic opens interviews with them. */
  topic: TopicSlug;
  /** Open to everyone from the start, without completing the topic. */
  open?: true;
  /** What they are good at within the topic. */
  domains: string[];
  /**
   * The Google account they were added with under "Interviewers" on /live. Interviews are then booked with them.
   * Without it, the learner picks one of the interviewers in the form.
   */
  email?: string;
};

/** The page says that they are made up. Turn it off once these are real people. */
export const sampleExperts = true;

export const experts: Expert[] = [
  { id: "ananya", name: "Ananya Rao", role: "Principal AI Engineer", years: 12, industry: "Banking", topic: "rag", open: true, domains: ["Document search", "Hybrid retrieval", "Evaluation"], email: firstInterviewer },
  { id: "vikram", name: "Vikram Sethi", role: "Search Architect", years: 15, industry: "Healthcare", topic: "rag", domains: ["Chunking", "Embeddings", "Data privacy"], email: secondInterviewer },
  { id: "meera", name: "Meera Iyer", role: "Staff Machine Learning Engineer", years: 10, industry: "E-commerce", topic: "agents", domains: ["Tool design", "Planning", "Cost control"], email: firstInterviewer },
  { id: "arjun", name: "Arjun Nair", role: "Head of AI Platform", years: 14, industry: "Software", topic: "agents", domains: ["Multi-agent systems", "Guardrails", "Monitoring"], email: secondInterviewer },
  { id: "kavya", name: "Kavya Menon", role: "Engineering Manager", years: 13, industry: "Financial technology", topic: "behaviour", domains: ["Leadership", "Conflict", "STAR stories"], email: firstInterviewer },
  { id: "rohan", name: "Rohan Gupta", role: "Talent Partner", years: 11, industry: "Consulting", topic: "behaviour", domains: ["HR rounds", "Career changes", "Salary talks"], email: secondInterviewer },
];
