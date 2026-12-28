/**
 * Real Industry Talks on /profile: a call with a mentor. A learner unlocks one per skill by finishing its lessons.
 * Fill in `mentorContact` so requests are addressed to the placement team. While a
 * value is missing, the learner picks the contact in WhatsApp or the email app.
 */
export const mentorContact: { email?: string; /** With country code, for example "+91...". */ phone?: string } = {};

export type CallFacts = { name: string; skill: string; lessons: number; times: string[]; note: string };

export const callSubject = (f: CallFacts) => `Real Industry Talk request: ${f.skill}`;

export const callMessage = (f: CallFacts) =>
  [
    `Hi, this is ${f.name}. I have finished all ${f.lessons} lessons in ${f.skill} and would like to book my Real Industry Talk with a mentor.`,
    `These times suit me:\n${f.times.map((time, i) => `${i + 1}. ${time}`).join("\n")}`,
    f.note && `I would like to talk about: ${f.note}`,
  ]
    .filter(Boolean)
    .join("\n\n");
