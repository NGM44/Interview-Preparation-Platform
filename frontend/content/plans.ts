/**
 * The subscription plans, what each one includes, and its limits. Gates, limits and the table on /plans all read
 * this file, so a change here changes the whole site.
 */
export type PlanId = "free" | "premium" | "futurense";

export type Plan = {
  id: PlanId;
  name: string;
  summary: string;
  /** What it adds to the plan before it. */
  adds: string[];
  /** Minutes with Mate in lessons and with the voice agent, each month. */
  talkMinutes: number;
  /** Mock interviews from a job description. `ever` counts all of them, `month` starts again every month. */
  interviews: { count: number; per: "ever" | "month" };
  /** The most questions in one of them. */
  questions: number;
};

/** From the smallest to the largest. Each plan has everything in the ones before it. */
export const plans: Plan[] = [
  {
    id: "free",
    name: "Freemium",
    summary: "Learn everything on the site, and try Mate.",
    adds: ["All lessons, labs and curated questions", "10 minutes with Mate each month", "Practice with Mate on RAG", "One trial mock interview"],
    talkMinutes: 10,
    interviews: { count: 1, per: "ever" },
    questions: 5,
  },
  {
    id: "premium",
    name: "Premium",
    summary: "Practise for real interviews with Mate.",
    adds: ["Mate without a time limit", "Every practice set", "10 mock interviews a month, with full feedback", "Clone real interviews", "Training on your weak answers"],
    talkMinutes: Infinity,
    interviews: { count: 10, per: "month" },
    questions: 15,
  },
  {
    id: "futurense",
    name: "Futurense AI",
    summary: "Prepare with people from the industry too.",
    adds: ["Unlimited mock interviews", "Live interviews with a person on Google Meet", "Real Industry Talks with a mentor", "Reminders and follow-up from the Futurense team"],
    talkMinutes: Infinity,
    interviews: { count: Infinity, per: "month" },
    questions: 15,
  },
];

/** What a live interview costs in Futurense points, with an expert whose topic is not completed yet. */
export const livePoints = 50;

/** The practice set that is open on every plan. */
export const freePracticeSet = "rag";

/** The smallest plan that includes each feature. A feature that is not listed is open to everyone. */
export const needs = {
  allPractice: "premium",
  skillInterview: "premium",
  clone: "premium",
  feedback: "premium",
  weaknesses: "premium",
  activityLog: "premium",
  industryTalk: "futurense",
} satisfies Record<string, PlanId>;

export type Feature = keyof typeof needs;

export const getPlan = (id: PlanId) => plans.find((p) => p.id === id) ?? plans[0];
export const includes = (plan: Plan, feature: Feature) => plans.indexOf(plan) >= plans.indexOf(getPlan(needs[feature]));

const interviewsOf = ({ interviews: { count, per } }: Plan) => (count === Infinity ? "Unlimited" : per === "ever" ? `${count} trial` : `${count} a month`);

/** The table on /plans. A `feature` row gets its ticks from `needs`. */
export const comparison: { title: string; rows: { name: string; feature?: Feature; value?: (plan: Plan) => string | boolean }[] }[] = [
  {
    title: "Learn",
    rows: [
      { name: "Lessons, quizzes and videos", value: () => true },
      { name: "Interactive labs", value: () => true },
      { name: "Curated question lists", value: () => true },
      { name: "Interview experiences", value: () => true },
      { name: "Progress and badges", value: () => true },
      { name: "Mate in lessons, and the voice agent", value: (p) => (p.talkMinutes === Infinity ? "No limit" : `${p.talkMinutes} min a month`) },
    ],
  },
  {
    title: "Practise with Mate",
    rows: [
      { name: "Practice sets", value: (p) => (includes(p, "allPractice") ? "All" : "RAG") },
      { name: "Mock interviews for a job", value: interviewsOf },
      { name: "Questions in each interview", value: (p) => `Up to ${p.questions}` },
      { name: "Results", value: (p) => (includes(p, "feedback") ? "Full feedback" : "Scores only") },
      { name: "Second opinion on your scores", feature: "feedback" },
      { name: "Mock interview for a finished skill", feature: "skillInterview" },
      { name: "Clone the Interview", feature: "clone" },
      { name: "Weaknesses and training", feature: "weaknesses" },
      { name: "Activity log", feature: "activityLog" },
    ],
  },
  {
    title: "With people",
    rows: [
      { name: "Live Mock Interview on Google Meet", value: () => "1 expert, more by topic" },
      { name: "Real Industry Talk with a mentor", feature: "industryTalk" },
      { name: "Reminders by WhatsApp, email and AI call", value: (p) => p.id === "futurense" },
      { name: "Follow-up from the Futurense team", value: (p) => p.id === "futurense" },
    ],
  },
];
