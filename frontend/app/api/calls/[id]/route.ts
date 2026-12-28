import { getCall } from "@/lib/calls/calls";
import { answer } from "@/lib/calls/errors";
import { onlyLocal } from "@/lib/calls/local";

/** One call with its answers and conversation. The page asks every second while the call runs. */
export async function GET(request: Request, ctx: RouteContext<"/api/calls/[id]">) {
  const { id } = await ctx.params;
  return answer(() => {
    onlyLocal(request);
    return getCall(id);
  });
}
