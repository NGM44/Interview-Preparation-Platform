import { startCall } from "@/lib/calls/calls";
import { answer } from "@/lib/calls/errors";
import { onlyLocal } from "@/lib/calls/local";

/** Starts a call: {phone, prompt} -> {id}. It costs money and rings a phone. */
export async function POST(request: Request) {
  return answer(async () => {
    onlyLocal(request);
    const body = await request.json().catch(() => null);
    return startCall(body?.phone, body?.prompt);
  });
}
