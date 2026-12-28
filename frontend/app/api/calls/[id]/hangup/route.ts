import { hangUp } from "@/lib/calls/calls";
import { answer } from "@/lib/calls/errors";
import { onlyLocal } from "@/lib/calls/local";

export async function POST(request: Request, ctx: RouteContext<"/api/calls/[id]/hangup">) {
  const { id } = await ctx.params;
  return answer(async () => {
    onlyLocal(request);
    await hangUp(id);
    return { ok: true };
  });
}
