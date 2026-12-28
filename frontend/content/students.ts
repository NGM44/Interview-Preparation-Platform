import type { TopicSlug } from "./curriculum";

/**
 * Sample learners for /admin/student. Everyone here is made up.
 * Replace `students` with real mock results to use the page for a live cohort.
 * Days are counted back from today, so the sample never looks out of date.
 */
export type Skill = "correctness" | "structure" | "scoping" | "clarity";

export type Mock = {
  daysAgo: number;
  topic: TopicSlug;
  /** Each skill is scored from 0 to 10. */
  scores: Record<Skill, number>;
  /** Whether the weakest answer was done again after the mock. */
  redone: boolean;
};

export type WeakAnswer = {
  /** Id in content/curated-30.ts. */
  question: string;
  score: number;
  /** Score of the second attempt. Leave out if there was none. */
  redo?: number;
  said: string;
  /** Written as a noun phrase. It is reused in reminders after "Missing last time:". */
  missing: string;
};

export type Student = {
  id: string;
  name: string;
  background: string;
  email: string;
  /** With country code, for example "+91...". The sample has none, so nobody real gets a message. */
  phone?: string;
  enrolledDaysAgo: number;
  lessonsDone: number;
  questionsDone: number;
  /** Oldest first. */
  mocks: Mock[];
  /** The weakest answer in the latest mock. */
  weak?: WeakAnswer;
};

export const cohort = { name: "FDE Academy", interviewsInDays: 38 };

const mock = (daysAgo: number, topic: TopicSlug, [correctness, structure, scoping, clarity]: [number, number, number, number], redone: boolean): Mock => ({
  daysAgo,
  topic,
  scores: { correctness, structure, scoping, clarity },
  redone,
});

export const students: Student[] = [
  {
    id: "asha-nair", name: "Asha Nair", background: "QA engineer, 4 years", email: "asha.nair@example.com",
    enrolledDaysAgo: 30, lessonsDone: 21, questionsDone: 24,
    mocks: [mock(24, "rag", [5, 4, 3, 6], true), mock(18, "behaviour", [6, 6, 5, 7], true), mock(12, "agents", [7, 7, 7, 8], true), mock(6, "rag", [8, 7, 7, 8], true), mock(2, "agents", [8, 8, 7, 9], true)],
    weak: { question: "agt-tool-design", score: 7, redo: 8, said: "I would rewrite the tool description so it is clearer.", missing: "a look at the traces first, to see which tools get mixed up" },
  },
  {
    id: "rohan-mehta", name: "Rohan Mehta", background: "Support engineer, 3 years", email: "rohan.mehta@example.com",
    enrolledDaysAgo: 30, lessonsDone: 9, questionsDone: 6,
    mocks: [mock(26, "rag", [4, 5, 2, 5], true), mock(19, "rag", [5, 5, 3, 6], true), mock(12, "agents", [6, 5, 3, 6], false)],
    weak: { question: "agt-patterns", score: 3, said: "I would start with a multi-agent setup because it is the most flexible.", missing: "a question about what the client needs, and a simpler option first" },
  },
  {
    id: "priya-raman", name: "Priya Raman", background: "Final-year BTech", email: "priya.raman@example.com",
    enrolledDaysAgo: 21, lessonsDone: 13, questionsDone: 11,
    mocks: [mock(16, "behaviour", [4, 3, 3, 4], true), mock(11, "rag", [5, 5, 4, 5], true), mock(6, "rag", [6, 6, 5, 6], true), mock(1, "agents", [8, 8, 7, 8], true)],
    weak: { question: "agt-loop", score: 5, redo: 7, said: "The model runs again and again until it is done.", missing: "what stops the loop: a step limit, or a reply with no tool call" },
  },
  {
    id: "imran-sheikh", name: "Imran Sheikh", background: "Data analyst, 5 years", email: "imran.sheikh@example.com",
    enrolledDaysAgo: 21, lessonsDone: 17, questionsDone: 15,
    mocks: [mock(15, "rag", [8, 6, 3, 6], false), mock(8, "agents", [8, 6, 4, 7], true), mock(3, "rag", [9, 7, 4, 7], false)],
    weak: { question: "rag-permissions", score: 4, said: "I would add a filter to the vector search.", missing: "questions about who the users are and where their permissions are stored" },
  },
  {
    id: "kavya-reddy", name: "Kavya Reddy", background: "BSc graduate", email: "kavya.reddy@example.com",
    enrolledDaysAgo: 9, lessonsDone: 4, questionsDone: 0, mocks: [],
  },
  {
    id: "arjun-das", name: "Arjun Das", background: "BSc graduate", email: "arjun.das@example.com",
    enrolledDaysAgo: 25, lessonsDone: 3, questionsDone: 1,
    mocks: [mock(21, "behaviour", [3, 3, 2, 4], false)],
    weak: { question: "beh-failure", score: 2, said: "I cannot think of a real failure, I always finish my work.", missing: "one real failure, your part in it, and what you changed afterwards" },
  },
  {
    id: "neha-kulkarni", name: "Neha Kulkarni", background: "Backend developer, 6 years", email: "neha.kulkarni@example.com",
    enrolledDaysAgo: 30, lessonsDone: 24, questionsDone: 27,
    mocks: [mock(20, "agents", [7, 6, 6, 7], true), mock(13, "rag", [8, 7, 7, 7], true), mock(9, "behaviour", [7, 8, 7, 8], false), mock(4, "agents", [9, 8, 8, 8], true)],
    weak: { question: "agt-evaluate", score: 6, redo: 8, said: "I would run the test set and check the pass rate.", missing: "running each task several times, because one pass can be luck" },
  },
  {
    id: "vikram-iyer", name: "Vikram Iyer", background: "Java developer, 7 years", email: "vikram.iyer@example.com",
    enrolledDaysAgo: 30, lessonsDone: 12, questionsDone: 8,
    mocks: [mock(22, "rag", [6, 6, 5, 6], true), mock(14, "agents", [6, 6, 5, 5], false), mock(9, "rag", [6, 5, 5, 5], false), mock(5, "agents", [5, 5, 4, 5], false)],
    weak: { question: "agt-context", score: 4, said: "The context gets too long, so I would use a bigger model.", missing: "a way to trim or summarise old steps before they crowd out the goal" },
  },
  {
    id: "fatima-khan", name: "Fatima Khan", background: "Product analyst, 2 years", email: "fatima.khan@example.com",
    enrolledDaysAgo: 21, lessonsDone: 19, questionsDone: 20,
    mocks: [mock(17, "behaviour", [5, 6, 4, 7], true), mock(10, "rag", [6, 7, 6, 8], true), mock(5, "agents", [7, 7, 7, 8], true), mock(1, "rag", [8, 7, 8, 8], true)],
    weak: { question: "rag-evaluate", score: 6, redo: 8, said: "I would ask users if the answers are good.", missing: "separate scores for the search step and for the answer" },
  },
  {
    id: "sameer-joshi", name: "Sameer Joshi", background: "DevOps engineer, 5 years", email: "sameer.joshi@example.com",
    enrolledDaysAgo: 30, lessonsDone: 16, questionsDone: 14,
    mocks: [mock(23, "rag", [6, 6, 5, 6], true), mock(15, "agents", [7, 7, 7, 7], true), mock(8, "rag", [8, 7, 7, 7], false)],
    weak: { question: "rag-reranker", score: 6, said: "A reranker makes the search better, so I would always add it.", missing: "the delay it adds, and when the first search is already good enough" },
  },
  {
    id: "divya-menon", name: "Divya Menon", background: "Final-year BTech", email: "divya.menon@example.com",
    enrolledDaysAgo: 3, lessonsDone: 2, questionsDone: 0, mocks: [],
  },
  {
    id: "karan-bhatia", name: "Karan Bhatia", background: "Marketing analyst, 3 years", email: "karan.bhatia@example.com",
    enrolledDaysAgo: 16, lessonsDone: 15, questionsDone: 12,
    mocks: [mock(12, "agents", [6, 6, 6, 3], true), mock(6, "behaviour", [7, 6, 6, 4], true), mock(2, "rag", [7, 7, 7, 5], false)],
    weak: { question: "rag-hallucination", score: 5, said: "We lower the temperature and tune top-k, top-p and the cross-encoder.", missing: "plain words a client would follow, and a check of the search step first" },
  },
];
