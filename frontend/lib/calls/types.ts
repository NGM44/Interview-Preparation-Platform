// A phone call as it is saved in data/calls/<id>.json. Shared by the server and the page.

export type Question = {
  id: string;
  text: string;
  /** Ask it only in this case, e.g. "they are coming". */
  onlyIf: string | null;
  /** null until it is settled. "skipped": its onlyIf case didn't apply. */
  result: "answered" | "unclear" | "skipped" | null;
  answer: string | null;
  /** Their own words behind the answer. */
  quote: string | null;
  asked: number;
};

/** Why the call is over. */
export type EndedBy =
  | "done" // every question was asked
  | "limit" // a Twilio trial call ran out of replies
  | "goodbye" // they said goodbye
  | "not_now"
  | "refused"
  | "voicemail"
  | "silence"
  | "hangup" // they hung up
  | "app" // hung up from the page
  | "model_failed"
  // the call never connected:
  | "busy"
  | "no_answer"
  | "failed"
  | "canceled";

/** What the model made of one reply (lib/model.ts). */
export type Heard = {
  kind: "answer" | "unclear" | "hold_on" | "asks_us" | "repeat" | "not_now" | "refuses" | "machine" | "goodbye";
  answers: { id: string; answer: string; quote: string }[];
  /** Upcoming questions whose onlyIf case doesn't apply. */
  skip: string[];
  reply: string | null;
};

/** One line of the call's log. */
export type LogLine =
  | { kind: "status" | "note" | "person"; text: string }
  | { kind: "agent"; text: string; filler?: boolean }
  | { kind: "heard"; heard: Heard; ms: number };

/** t: seconds from the start of the call. */
export type CallEvent = LogLine & { t: number };

export type CallRecord = {
  id: string;
  startedAt: string;
  to: string;
  prompt: string;
  /** A Twilio trial account placed it. */
  trial: boolean;
  callSid: string | null;
  /** Twilio's word for where the call is: queued, ringing, in-progress, completed... */
  status: string;
  /** null while the agent is still working. */
  endedBy: EndedBy | null;
  durationS: number | null;
  questions: Question[];
  events: CallEvent[];
};

/**
 * Twilio ends a trial call at the 10th URL it has to follow after the greeting. Each reply takes one, starting with
 * their hello, and so does each "One moment.". So the 9th is the last reply we can take.
 * https://www.twilio.com/docs/usage/trials/try-out-voice (Max hops)
 */
export const TRIAL_REPLIES = 9;

const OVER = ["completed", "busy", "no-answer", "failed", "canceled"];

/** The phone line is closed. The agent can finish a moment earlier: then endedBy is already set. */
export const isOver = (status: string) => OVER.includes(status);
