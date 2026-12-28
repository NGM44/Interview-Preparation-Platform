import { appId, liveCall, status, turn, voice } from "@/lib/calls/calls";
import { fromTwilio, settings } from "@/lib/calls/twilio";

/** ping: how the app checks, before each call, that its public address really leads here. */
export async function GET(_request: Request, ctx: RouteContext<"/api/twilio/[event]">) {
  const { event } = await ctx.params;
  return event === "ping" ? new Response(appId()) : new Response("Not found", { status: 404 });
}

/** Twilio's webhooks. voice: they picked up. turn: what they said. status: where the call is. */
export async function POST(request: Request, ctx: RouteContext<"/api/twilio/[event]">) {
  const { event } = await ctx.params;
  const url = new URL(request.url);
  const params = Object.fromEntries(new URLSearchParams(await request.text()));
  const call = liveCall(url.searchParams.get("call"));
  const s = settings();

  const signature = request.headers.get("x-twilio-signature");
  if (!fromTwilio(s, url, signature, params, call)) {
    console.warn(`[twilio] refused a ${event} webhook: signature ${signature ? "wrong" : "missing"}`);
    return new Response("Not from Twilio", { status: 403 });
  }

  switch (event) {
    case "voice":
      return voice(s, call);
    case "turn":
      return turn(s, call, (params.SpeechResult ?? "").trim(), url.searchParams.has("back"));
    case "status":
      await status(call, params.CallStatus ?? "", params.CallDuration ? Number(params.CallDuration) : null);
      return new Response(null, { status: 204 });
    default:
      return new Response("Not found", { status: 404 });
  }
}
