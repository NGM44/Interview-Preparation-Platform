import { type NextRequest, NextResponse } from "next/server";
import type { User } from "@/lib/live";

/** What opens without signing in: the sign-in page with its files, and Twilio's webhooks, which check its signature. */
const OPEN = /^\/(login$|_next\/|__nextjs|logo\.svg$|icon\.svg$|api\/twilio\/)/;

/** Phone calls, which cost money. Everyone can open the staff pages under /admin. */
const EXPERTS_ONLY = /^\/api\/calls(\/|$)/;

/**
 * The server on port 8001 knows who is signed in. Whoever is not is its guest account (GUEST_EMAIL in ../backend/.env).
 * While the server can't be reached, nobody is signed in.
 */
async function userOf(request: NextRequest): Promise<User | null> {
  const cookie = request.cookies.get("curated_login");
  const headers = cookie ? { cookie: `${cookie.name}=${cookie.value}` } : undefined;
  const answer = await fetch("http://127.0.0.1:8001/me", { headers, cache: "no-store" }).catch(() => null);
  return answer?.ok ? answer.json() : null;
}

/**
 * Sends everyone the server doesn't know to the sign-in page, and keeps phone calls for experts.
 *
 * The ngrok address is there only so that Twilio can reach its webhooks during a call. Nothing else opens through
 * it. A properly hosted copy of the site is not affected.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  if (host.includes("ngrok") && !pathname.startsWith("/api/twilio/")) return new NextResponse("Not found", { status: 404 });
  if (OPEN.test(pathname)) return NextResponse.next();
  const user = await userOf(request);
  if (user && (user.role === "expert" || !EXPERTS_ONLY.test(decodeURI(pathname)))) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: user ? "Only experts can do this." : "Sign in first." }, { status: user ? 403 : 401 });
  if (user) return NextResponse.redirect(new URL("/", request.nextUrl));
  return NextResponse.redirect(new URL(`/login?${new URLSearchParams({ next: pathname + search })}`, request.nextUrl));
}
