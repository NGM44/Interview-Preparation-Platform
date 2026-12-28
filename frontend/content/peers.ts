import type { TopicSlug } from "./curriculum";
import { firstInterviewer, secondInterviewer } from "./interviewers";

/**
 * The students on /live, who practise with each other on Google Meet. Everyone here is made up, but
 * interviews are booked with the real accounts in interviewers.ts. Only add people who agreed to be shown to other students.
 */
export type Peer = {
  id: string;
  name: string;
  background: string;
  /** The job they prepare for. */
  goal: string;
  /** What they practise. It is the topic that the booking form starts with. */
  topic: TopicSlug;
  /** When they usually have time. */
  free: string;
  /**
   * The Google account they were added with under "Interviewers" on /live. Interviews are then booked with them.
   * Without it, the learner picks one of the interviewers in the form.
   */
  email?: string;
};

/** The page says that they are made up. Turn it off once these are real people. */
export const samplePeers = true;

export const peers: Peer[] = [
  { id: "nisha", name: "Nisha Verma", background: "Backend developer, 3 years", goal: "RAG Engineer", topic: "rag", free: "Weekday evenings", email: firstInterviewer },
  { id: "kabir", name: "Kabir Anand", background: "Data analyst, 2 years", goal: "Applied AI Engineer", topic: "rag", free: "Weekends", email: secondInterviewer },
  { id: "tara", name: "Tara Pillai", background: "Frontend developer, 4 years", goal: "AI Agent Engineer", topic: "agents", free: "Early mornings", email: firstInterviewer },
  { id: "imran", name: "Imran Qureshi", background: "M.Tech student", goal: "Machine Learning Engineer", topic: "agents", free: "Weekday afternoons", email: secondInterviewer },
  { id: "leela", name: "Leela Joshi", background: "QA engineer, 5 years", goal: "AI Product Engineer", topic: "behaviour", free: "Weekends", email: firstInterviewer },
  { id: "dev", name: "Dev Malhotra", background: "Recent graduate", goal: "Junior AI Engineer", topic: "behaviour", free: "Any evening", email: secondInterviewer },
];
