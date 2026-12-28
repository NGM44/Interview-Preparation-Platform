/**
 * Everything Twilio: settings, placing and ending calls, checking that a webhook really is from Twilio, and the
 * TwiML that makes it speak and listen.
 *
 * Each turn is one <Gather input="speech">: Twilio speaks our line, waits for a pause in theirs, and posts their
 * words to /api/twilio/turn. That works on every account. (ConversationRelay, Twilio's faster streaming mode, is
 * blocked on trial accounts and needs a WebSocket, which Next.js routes can't serve.)
 */

import { createHash, timingSafeEqual } from "node:crypto";
import twilio from "twilio";
import type VoiceResponse from "twilio/lib/twiml/VoiceResponse";
import { UserError } from "./errors";

export const MAX_CALL_S = 600; // Twilio hangs up after this, whatever happens: caps the cost of one call

// ------------------------------------------------------------------ settings

export type Settings = {
  accountSid: string;
  authToken: string;
  apiKey: string;
  apiSecret: string;
  from: string;
  base: string;
  sttLanguage: string;
};

/** Reads .env.local. Throws a UserError that lists everything missing. */
export function settings(): Settings {
  const env = (name: string) => process.env[name]?.trim() ?? "";
  const s: Settings = {
    accountSid: env("TWILIO_ACCOUNT_SID"),
    authToken: env("TWILIO_AUTH_TOKEN"),
    apiKey: env("TWILIO_API_KEY"),
    apiSecret: env("TWILIO_API_SECRET"),
    from: env("TWILIO_FROM_NUMBER"),
    base: env("PUBLIC_BASE_URL").replace(/\/+$/, ""),
    sttLanguage: env("CALL_STT_LANGUAGE") || "en-US",
  };
  const problems = [
    !env("OPENAI_API_KEY") && "OPENAI_API_KEY is missing.",
    !s.accountSid.startsWith("AC") && "TWILIO_ACCOUNT_SID must be the Account SID, which starts with AC.",
    !s.authToken && "TWILIO_AUTH_TOKEN is missing.",
    !s.apiKey !== !s.apiSecret && "Set both TWILIO_API_KEY and TWILIO_API_SECRET, or neither.",
    !/^\+\d{8,15}$/.test(s.from) && "TWILIO_FROM_NUMBER must look like +14155550100.",
    !s.base.startsWith("https://") && "PUBLIC_BASE_URL must be the https address Twilio can reach, e.g. your ngrok one.",
  ].filter(Boolean);
  if (problems.length) throw new UserError(503, `Fix .env.local and restart the app. ${problems.join(" ")}`);
  return s;
}

// ------------------------------------------------------------------ Twilio's API

/** Also proves the Auth Token is right: with a wrong one every webhook would be refused and the call would just die. */
export async function isTrial(s: Settings): Promise<boolean> {
  try {
    return (await twilio(s.accountSid, s.authToken).api.v2010.accounts(s.accountSid).fetch()).type === "Trial";
  } catch (e) {
    if (e instanceof twilio.RestException && e.status === 401)
      throw new UserError(503, "Twilio refused TWILIO_AUTH_TOKEN. Copy it again from the Twilio Console, under Account info.");
    throw new UserError(502, `Could not reach Twilio: ${e instanceof Error ? e.message : e}`);
  }
}

const client = (s: Settings) =>
  s.apiKey ? twilio(s.apiKey, s.apiSecret, { accountSid: s.accountSid }) : twilio(s.accountSid, s.authToken);

const NOT_VERIFIED =
  "Your Twilio account is a trial, so it can only call numbers you have verified (up to 5). Verify this one in the " +
  "Twilio Console under Voice > Try out Voice, or upgrade the account.";
const REFUSALS: Record<number, string> = {
  21219: NOT_VERIFIED,
  14111: NOT_VERIFIED,
  21210:
    "Twilio won't call from TWILIO_FROM_NUMBER. On a trial, each verified number can get its own Twilio number: see " +
    "Voice > Try out Voice in the Console, and put that one in .env.local.",
  21211: "Twilio says this isn't a valid phone number.",
  21215:
    "Your Twilio account isn't allowed to call this country. A trial can only call the country you signed up in; on a " +
    "paid account, turn the country on under Voice > Settings > Geo permissions.",
};

/** Places the call and returns its SID. query: goes on each webhook URL, so we know which call it is about. */
export async function dial(s: Settings, to: string, query: string, trial: boolean): Promise<string> {
  const call = {
    to,
    from: s.from,
    url: `${s.base}/api/twilio/voice?${query}`,
    statusCallback: `${s.base}/api/twilio/status?${query}`,
  };
  try {
    const { sid } = await client(s).calls.create(
      // A trial refuses every other option ("trial accounts have limited parameter access").
      trial
        ? call
        : { ...call, timeLimit: MAX_CALL_S, statusCallbackEvent: ["initiated", "ringing", "answered", "completed"] },
    );
    return sid;
  } catch (e) {
    if (!(e instanceof twilio.RestException)) throw new UserError(502, `Could not reach Twilio: ${e}`);
    throw new UserError(502, REFUSALS[e.code ?? 0] ?? `Twilio refused the call (${e.code ?? e.status}): ${e.message}`);
  }
}

export async function endCall(s: Settings, sid: string, status: "completed" | "canceled"): Promise<void> {
  await client(s).calls(sid).update({ status });
}

export async function fetchCall(s: Settings, sid: string): Promise<{ status: string; durationS: number | null }> {
  const { status, duration } = await client(s).calls(sid).fetch();
  return { status, durationS: duration ? Number(duration) : null };
}

// ------------------------------------------------------------------ is this webhook really from Twilio?

const sha = (text: string) => createHash("sha256").update(text).digest();
const same = (a: string, b: string) => timingSafeEqual(sha(a), sha(b));

/**
 * Normally: a valid X-Twilio-Signature. On a trial, Twilio fetches our TwiML through a proxy that sends no
 * signature at all. For such a call only, an unsigned request passes if it carries the call's secret key (it is in
 * the URLs we gave Twilio) and names our account and that very call.
 */
export function fromTwilio(
  s: Settings,
  url: URL,
  signature: string | null,
  params: Record<string, string>,
  call: { trial: boolean; key: string; sid: string | null } | null,
): boolean {
  if (signature) return twilio.validateRequest(s.authToken, signature, s.base + url.pathname + url.search, params);
  return (
    !!call?.trial &&
    !!call.sid &&
    same(url.searchParams.get("key") ?? "", call.key) &&
    params.AccountSid === s.accountSid &&
    params.CallSid === call.sid
  );
}

// ------------------------------------------------------------------ TwiML: speak, listen, hang up

const ENGLISH = { language: "en-US" as const };

const xml = (r: VoiceResponse) =>
  new Response(r.toString(), { headers: { "Content-Type": "text/xml" } });

/**
 * Says a line and waits for their words, which go to turnUrl. They can answer over `say`, but not over `first`.
 * A quiet line comes back too, with no words in it.
 */
export function speakAndListen(s: Settings, turnUrl: string, waitS: number, say: string, first?: string): Response {
  const r = new twilio.twiml.VoiceResponse();
  if (first) r.say(ENGLISH, first);
  r.gather({
    input: ["speech"],
    action: turnUrl,
    method: "POST",
    language: s.sttLanguage as VoiceResponse.GatherAttributes["language"],
    speechTimeout: "auto", // they are done at the first real pause
    timeout: waitS,
    actionOnEmptyResult: true,
  }).say(ENGLISH, say);
  return xml(r);
}

/** Fills the silence while the model is still reading, then asks us again at turnUrl. */
export function speakAndComeBack(turnUrl: string, say: string): Response {
  const r = new twilio.twiml.VoiceResponse();
  if (say) r.say(ENGLISH, say);
  r.redirect({ method: "POST" }, turnUrl);
  return xml(r);
}

export function speakAndHangUp(say: string): Response {
  const r = new twilio.twiml.VoiceResponse();
  if (say) r.say(ENGLISH, say);
  r.hangup();
  return xml(r);
}
