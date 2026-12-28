/**
 * The call in progress: start it, answer Twilio's webhooks, finish it. One call at a time.
 *
 *   startCall()  prompt -> plan -> Twilio dials
 *   voice()      they picked up: greet them
 *   turn()       what they said -> what the agent says next
 *   status()     Twilio says where the call is; finish() settles it when it is over
 *
 * The call lives in this process's memory (and in data/calls, as a record), so run a single server.
 */

import { randomBytes, randomUUID } from "node:crypto";
import { Agent, type Turn } from "./agent";
import { UserError } from "./errors";
import { hear, makePlan, warmUp } from "./model";
import { phoneNumber } from "./phone";
import { CallLog, loadCall, newId } from "./store";
import * as tw from "./twilio";
import { type CallRecord, type EndedBy, isOver, TRIAL_REPLIES } from "./types";

/**
 * How long Twilio may be kept waiting for the next line. If the model needs longer, we say something short and have
 * Twilio come back for the answer. A trial call gives up after 5 s, and every come-back uses up one of its few
 * replies, so there we wait as long as is safe: on real trial calls, answers sent after 3.6 s still arrived in time.
 * A paid account has neither limit, so there we speak up before the silence gets awkward.
 */
const WAIT_MS = { trial: 3500, paid: 900 };
const COME_BACK_MS = 3500;

const WATCH_EVERY_MS = 5_000;
const NEVER_CONNECTED: Record<string, EndedBy> = {
  busy: "busy",
  "no-answer": "no_answer",
  failed: "failed",
  canceled: "canceled",
};

type Live = {
  log: CallLog;
  agent: Agent;
  trial: boolean;
  /** Secret in this call's webhook URLs; see fromTwilio(). */
  key: string;
  /** Twilio's id for the call. */
  sid: string;
  /** Webhook URLs given to Twilio so far, not counting the first. */
  hops: number;
  /** The agent working out what to say to their last words. */
  thinking: Promise<Turn> | null;
  finishing: boolean;
};

// On globalThis because Next.js can load this file more than once: once per route, and again after an edit in dev.
declare global {
  var voiceCalls: { appId: string; live: Live | null; starting: boolean } | undefined;
}
const app = (globalThis.voiceCalls ??= { appId: randomUUID(), live: null, starting: false });

const sleep = (ms: number) => new Promise<null>((done) => setTimeout(done, ms, null));

// ------------------------------------------------------------------ from the page

export async function startCall(typedNumber: unknown, typedPrompt: unknown): Promise<{ id: string }> {
  const to = phoneNumber(String(typedNumber ?? ""));
  if (!to) throw new UserError(422, "Enter the full phone number with its country code, like +91 98765 43210.");
  const prompt = String(typedPrompt ?? "").trim();
  if (!prompt) throw new UserError(422, "Write a prompt: who is calling, and what to ask.");
  if (prompt.length > 4000) throw new UserError(422, "The prompt is too long. Keep it under 4,000 characters.");
  if (app.live || app.starting) throw new UserError(409, "A call is already in progress. Wait for it to end first.");

  app.starting = true;
  try {
    const s = tw.settings();
    const [plan, trial] = await Promise.all([makePlan(prompt), tw.isTrial(s), checkPublicAddress(s.base)]);

    const id = newId();
    const key = randomBytes(18).toString("base64url");
    const sid = await tw.dial(s, to, query(id, key), trial);

    const log = new CallLog({
      id,
      startedAt: new Date().toISOString(),
      to,
      prompt,
      trial,
      callSid: sid,
      status: "queued",
      endedBy: null,
      durationS: null,
      questions: plan.questions, // the agent fills in the answers here
      events: [],
    });
    const agent = new Agent(prompt, plan, log, hear);
    const live: Live = { log, agent, trial, key, sid, hops: 0, thinking: null, finishing: false };
    app.live = live;
    log.event({ kind: "status", text: "Calling" });
    watch(live, s).catch((e) => console.error("[calls] lost track of the call:", e));
    return { id };
  } finally {
    app.starting = false;
  }
}

export async function hangUp(id: string): Promise<void> {
  const live = liveCall(id);
  if (!live) throw new UserError(404, "That call has already ended.");
  const talking = live.log.record.status === "in-progress";
  live.log.event({ kind: "status", text: "You hung up" });
  live.agent.hangup("app");
  try {
    await tw.endCall(tw.settings(), live.sid, talking ? "completed" : "canceled");
  } catch (e) {
    // Trial accounts can't end a call this way. The agent is done, so the next webhook hangs up instead.
    console.warn("[calls] Twilio didn't end the call right away:", e instanceof Error ? e.message : e);
  }
}

export function getCall(id: string): CallRecord {
  const call = liveCall(id)?.log.record ?? loadCall(id);
  if (!call) throw new UserError(404, "No such call.");
  return settled(call);
}

/** A call the app was following when it stopped can't go on: show it as over. */
function settled(call: CallRecord): CallRecord {
  if (isOver(call.status) || liveCall(call.id)) return call;
  return { ...call, status: "failed", endedBy: call.endedBy ?? "failed" };
}

// ------------------------------------------------------------------ from Twilio (app/api/twilio/[event])

export const liveCall = (id: string | null): Live | null => (app.live && app.live.log.record.id === id ? app.live : null);
export const appId = () => app.appId;

const query = (id: string, key: string) => `call=${id}&key=${key}`;

/** The URL for their next words. Counted when it is given out, because a trial call only gets a few. */
function turnUrl(s: tw.Settings, live: Live, comeBack = false): string {
  live.hops++;
  return `${s.base}/api/twilio/turn?${query(live.log.record.id, live.key)}${comeBack ? "&back=1" : ""}`;
}

export function voice(s: tw.Settings, live: Live | null): Response {
  if (!live || live.agent.endedBy) return tw.speakAndHangUp("");
  live.log.update({ status: "in-progress" });
  live.log.event({ kind: "status", text: "They picked up" });
  warmUp();
  const { intro, ask } = live.agent.opening();
  return tw.speakAndListen(s, turnUrl(s, live), live.agent.waitS, ask, intro);
}

export async function turn(s: tw.Settings, live: Live | null, words: string, cameBack: boolean): Promise<Response> {
  if (!live || (live.agent.endedBy && !live.thinking)) return tw.speakAndHangUp("");
  const { agent } = live;
  const isLast = () => live.trial && live.hops >= TRIAL_REPLIES;

  if (!cameBack || !live.thinking) {
    live.thinking = words ? agent.heard(words, isLast) : Promise.resolve(agent.silence(isLast));
  }
  const patience = cameBack ? COME_BACK_MS : live.trial ? WAIT_MS.trial : WAIT_MS.paid;
  const next = await Promise.race([live.thinking, sleep(patience)]);
  if (!next && isLast()) {
    // No URL left to come back on. The agent still writes down their answer when the model is done.
    agent.hangup("limit");
    return tw.speakAndHangUp("Thank you for your time. Goodbye!");
  }
  if (!next) {
    const filler = cameBack || live.trial ? "One moment." : "Okay.";
    live.log.event({ kind: "agent", text: filler, filler: true });
    return tw.speakAndComeBack(turnUrl(s, live, true), filler);
  }
  live.thinking = null;
  return next.end ? tw.speakAndHangUp(next.say) : tw.speakAndListen(s, turnUrl(s, live), agent.waitS, next.say);
}

export async function status(live: Live | null, callStatus: string, durationS: number | null): Promise<void> {
  if (!live) return;
  if (isOver(callStatus)) await finish(live, callStatus, durationS);
  else if (callStatus === "ringing") ringing(live);
}

/** Twilio's updates can arrive late: never take a call that was picked up back to ringing. */
function ringing(live: Live): void {
  if (live.log.record.status === "queued") live.log.update({ status: "ringing" });
}

/** The line is closed: record it and make room for the next call. */
async function finish(live: Live, callStatus: string, durationS: number | null): Promise<void> {
  if (live.finishing) return; // the status webhook and watch() can both get here
  live.finishing = true;
  live.agent.hangup(NEVER_CONNECTED[callStatus] ?? "hangup"); // keeps the reason it already has
  try {
    await live.thinking; // they may have hung up right after an answer the model is still reading
  } finally {
    live.log.update({ status: callStatus, durationS });
    live.log.event({ kind: "status", text: "Call ended" });
    app.live = null;
  }
}

/** Asks Twilio how the call is doing, because a trial sends only the last status webhook, and any can get lost. */
async function watch(live: Live, s: tw.Settings): Promise<void> {
  const until = Date.now() + (tw.MAX_CALL_S + 120) * 1000;
  while (app.live === live && Date.now() < until) {
    await sleep(WATCH_EVERY_MS);
    const call = await tw.fetchCall(s, live.sid).catch(() => null);
    if (!call) continue;
    if (isOver(call.status)) return finish(live, call.status, call.durationS);
    if (call.status === "ringing") ringing(live);
  }
  await finish(live, "completed", null); // Twilio cuts every call off before this, so it must be over
}

/**
 * Makes sure Twilio will reach this app before anyone's phone rings. Without the tunnel (or with it still pointing
 * at another app) the person would pick up and hear only an error message.
 */
async function checkPublicAddress(base: string): Promise<void> {
  const ping = () =>
    fetch(`${base}/api/twilio/ping`, {
      headers: { "ngrok-skip-browser-warning": "1" },
      signal: AbortSignal.timeout(8_000),
    })
      .then((r) => r.text())
      .catch((e) => {
        console.warn("[calls] no reply from the public address:", e?.cause?.message ?? e?.message ?? e);
        return null;
      });
  const reply = (await ping()) ?? (await ping()); // one lost request is no reason to refuse the call
  if (reply === null)
    throw new UserError(
      503,
      `No answer from ${base} in 2 tries, so nobody was called. This computer's internet connection is probably ` +
        "unstable. Pause big downloads or switch networks, then try again.",
    );
  if (reply !== app.appId)
    throw new UserError(
      503,
      `Twilio can't reach this app at ${base}, so nobody was called. Open that address with "npm run tunnel", and ` +
        "make sure no other app, such as voice-call-agent, is still using it.",
    );
}
