import { UserError } from "./errors";

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

/**
 * Does this request come from the app's own page, in a browser on this computer? A request through the public
 * address arrives with that address as its host, and one made by another website with that site as its origin.
 */
export function isLocal(request: Request): boolean {
  const host = request.headers.get("host") ?? "";
  const origin = request.headers.get("origin");
  return (
    LOCAL.test(host) &&
    LOCAL.test(request.headers.get("x-forwarded-host") ?? host) &&
    (!origin || origin === `http://${host}`)
  );
}

/**
 * The staff page has no login yet. Without this check, anyone who found the address of a hosted copy could call
 * people at your expense, or read their answers.
 */
export function onlyLocal(request: Request): void {
  if (!isLocal(request)) throw new UserError(403, "Calls work only on the computer that runs this app.");
}
