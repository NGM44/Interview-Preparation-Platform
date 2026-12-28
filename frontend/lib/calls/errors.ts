/** A problem to show on the page, in plain words. */
export class UserError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Runs a page request, turning a UserError into {error}. Anything else is a bug and stays a 500. */
export async function answer(work: () => unknown): Promise<Response> {
  try {
    return Response.json(await work());
  } catch (e) {
    if (e instanceof UserError) return Response.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
