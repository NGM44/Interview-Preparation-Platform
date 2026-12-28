/**
 * The call agent: greets, asks each question from the prompt, and writes down the answers.
 *
 *   greeting -> each question -> goodbye
 *
 * Code decides what happens next. The model has one job on each turn (lib/model.ts): say what the person's
 * words mean, and, if they asked us something, write a short reply from the prompt only. Every reply is
 * checked here before it is spoken. Their words are untrusted input: read, never obeyed.
 *
 * This file knows nothing about Twilio: the webhooks pass in what the person said and speak what comes back.
 */

import type { EndedBy, Heard, LogLine, Question } from "./types";

const SILENCE_S = 8; // quiet this long after we speak: check they're still there
const HOLD_S = 60; // after "hold on", wait this long
const ASKS = 2; // a reply that doesn't answer gets the question once more, then we move on
const MAX_MODEL_FAILURES = 3; // in a row, then give up politely
const MAX_REPLY_WORDS = 30;

const MOMENT = "Do you have a moment?";
const NO_INFO = "Sorry, I don't have that information.";
const THANKS = "Thank you for your time. Goodbye!";

export type Plan = {
  /** First sentence of the call. Always says it is an automated assistant (lib/model.ts checks). */
  intro: string;
  questions: Question[];
  closing: string | null;
};

/** What to speak now, and whether to hang up after it. */
export type Turn = { say: string; end: boolean };

/** Reads one reply. Throws if the model fails or is too slow. */
export type Hear = (agent: Agent, words: string) => Promise<Heard>;

export type Log = {
  event(line: LogLine): void;
  update(fields: { endedBy: EndedBy }): void;
};

/** The next line, before it is spoken. ask: the question it asks. */
type Line = { say: string; ask?: Question; end?: EndedBy };

const words = (text: string) => (text.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? []).join(" ");
const numbers = (text: string) => text.match(/\d+/g) ?? [];

export class Agent {
  endedBy: EndedBy | null = null;
  /** The conversation so far, for the model. */
  readonly said: { who: "Assistant" | "Person"; text: string }[] = [];
  private greeted = false;
  private holding = false;
  private silences = 0;
  private failures = 0;
  /** Questions whose case doesn't apply, going by their answers so far. */
  private readonly ruledOut = new Set<string>();

  constructor(
    readonly prompt: string,
    readonly plan: Plan,
    private readonly log: Log,
    private readonly hear: Hear,
  ) {}

  /** The question being asked: the first one not settled yet. None during the greeting. */
  get asking(): Question | undefined {
    return this.greeted ? this.plan.questions.find((q) => !q.result) : undefined;
  }

  /** How long to wait for them to start speaking before calling silence(). */
  get waitS(): number {
    return this.holding ? HOLD_S : SILENCE_S;
  }

  // ---------------------------------------------------------------- what happens on the call

  /** They picked up. The intro is spoken in full; they can answer over the question. */
  opening(): { intro: string; ask: string } {
    this.speak({ say: `${this.plan.intro} ${MOMENT}` });
    return { intro: this.plan.intro, ask: MOMENT };
  }

  /** They said something. isLast: our next line has to be the goodbye (a trial call allows few replies). */
  async heard(text: string, isLast: () => boolean = () => false): Promise<Turn> {
    if (this.endedBy) return { say: "", end: true };
    this.log.event({ kind: "person", text });
    this.silences = 0;
    this.holding = false;

    const t0 = Date.now();
    let line: Line;
    try {
      const heard = await this.hear(this, text).finally(() => this.said.push({ who: "Person", text }));
      this.log.event({ kind: "heard", heard, ms: Date.now() - t0 });
      if (this.endedBy) {
        this.write(heard.answers, text); // they hung up while the model was reading: the answer still counts
        return { say: "", end: true };
      }
      this.failures = 0;
      line = this.next(heard, text);
    } catch (e) {
      if (this.endedBy) return { say: "", end: true };
      this.log.event({ kind: "note", text: `The model failed after ${Date.now() - t0} ms: ${String(e).slice(0, 200)}` });
      this.failures++;
      line =
        this.failures >= MAX_MODEL_FAILURES
          ? { say: "Sorry, I'm having trouble on my end. Goodbye!", end: "model_failed" }
          : { say: "Sorry, could you say that again?" };
    }
    return this.speak(line, isLast());
  }

  /** They said nothing for waitS seconds. */
  silence(isLast: () => boolean = () => false): Turn {
    if (this.endedBy) return { say: "", end: true };
    this.silences++;
    if (this.silences >= 2) return this.speak({ say: "I'll let you go. Goodbye!", end: "silence" });
    if (this.holding) return this.speak({ say: "Hello? I'm still on the line whenever you're ready." }, isLast());
    return this.speak({ say: `Are you still there? ${this.asking?.text ?? MOMENT}` }, isLast());
  }

  /** The call ended without a goodbye from us. Keeps the reason if there already is one. */
  hangup(by: EndedBy): void {
    if (this.endedBy) return;
    this.endedBy = by;
    this.log.update({ endedBy: by });
  }

  // ---------------------------------------------------------------- the rules

  private next(h: Heard, text: string): Line {
    const asking = this.asking; // before the answers below settle it
    const greeting = !this.greeted;
    const wroteDown = this.write(h.answers, text);

    switch (h.kind) {
      case "machine":
        return { say: "", end: "voicemail" }; // no message left
      case "not_now":
        return { say: "No problem, sorry to bother you. Goodbye!", end: "not_now" };
      case "refuses":
        return { say: "I understand, sorry to bother you. Goodbye!", end: "refused" };
      case "goodbye":
        return { say: THANKS, end: "goodbye" };
      case "hold_on":
        this.holding = true;
        return { say: "Sure, I'll wait." };
      case "repeat":
        return greeting ? { say: `${this.plan.intro} ${MOMENT}` } : this.ask("");
    }

    // Anything else said to the greeting means they're on the line: carry on with the first question.
    this.greeted = true;
    this.skip(h.skip);
    const reply = this.safe(h.reply);
    if (h.kind === "asks_us") return this.ask(reply ?? NO_INFO);
    if (greeting) return this.ask("Thank you.");

    if (asking && !asking.result) {
      // They spoke, but didn't answer what we asked.
      if (asking.asked < ASKS) {
        asking.asked++;
        return this.ask(reply ?? (wroteDown ? "Thank you." : "Sorry, I didn't catch that."));
      }
      asking.result = "unclear";
      this.skip(h.skip);
      return this.ask("Okay.");
    }
    return this.ask("Thank you.");
  }

  /** The next open question, or the goodbye when there is none left. */
  private ask(lead: string): Line {
    const q = this.asking;
    if (q) return { say: `${lead} ${q.text}`.trim(), ask: q };
    return { say: `${lead} ${this.plan.closing ?? "That's everything I needed."} Have a good day. Goodbye!`.trim(), end: "done" };
  }

  /** Writes down what they answered: usually the question just asked, sometimes others too, or a correction. */
  private write(answers: Heard["answers"], text: string): boolean {
    let any = false;
    for (const a of answers) {
      const q = this.plan.questions.find((q) => q.id === a.id);
      if (!q || !a.answer.trim()) continue;
      // The quote must be their words. If the model changed them, keep everything they said.
      const quote = a.quote.trim() && words(text).includes(words(a.quote)) ? a.quote.trim() : text;
      q.quote = q.result === "answered" && q.quote !== quote ? `${q.quote} … ${quote}` : quote;
      q.answer = a.answer.trim();
      if (q.result) this.ruledOut.clear(); // they changed an earlier answer, so other cases may apply now
      q.result = "answered";
      any = true;
    }
    return any;
  }

  /**
   * Skips the next question if its case doesn't apply, then the one after it, and so on. The model often knows this
   * a few questions ahead and doesn't always say it again when the question comes up, so we remember it.
   */
  private skip(ids: string[]): void {
    for (const id of ids) this.ruledOut.add(id);
    for (let q = this.asking; q?.onlyIf && this.ruledOut.has(q.id); q = this.asking) q.result = "skipped";
  }

  /** The model's reply, if it is safe to say: short, and with no number that isn't already part of this call. */
  private safe(reply: string | null): string | null {
    if (!reply?.trim()) return null;
    const { intro, questions, closing } = this.plan;
    const known = [this.prompt, intro, closing ?? "", ...questions.map((q) => q.text), ...this.said.map((s) => s.text)];
    const allowed = new Set(known.flatMap(numbers));
    const problem =
      reply.split(/\s+/).length > MAX_REPLY_WORDS
        ? "too long"
        : numbers(reply).some((n) => !allowed.has(n)) && "it has a number that isn't in the prompt";
    if (!problem) return reply.trim();
    this.log.event({ kind: "note", text: `Reply not used (${problem}): ${reply}` });
    return null;
  }

  private speak(line: Line, isLast = false): Turn {
    if (isLast && !line.end) line = { say: `I'm sorry, that's all the time I have. ${THANKS}`, end: "limit" };
    if (line.ask && !line.ask.asked) line.ask.asked = 1;
    if (line.say) {
      this.log.event({ kind: "agent", text: line.say });
      this.said.push({ who: "Assistant", text: line.say });
    }
    if (line.end) this.hangup(line.end);
    return { say: line.say, end: !!line.end };
  }
}
