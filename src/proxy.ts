import { NextResponse, type NextRequest } from "next/server";
import { unsealData } from "iron-session";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, type SessionData } from "@/lib/session-config";

/**
 * Auth gate: every route except /login, the health check and static assets
 * requires a valid session cookie. Pages redirect to /login, APIs get 401.
 */
export async function proxy(request: NextRequest) {
  const seal = request.cookies.get(SESSION_COOKIE)?.value;
  let loggedIn = false;
  if (seal && process.env.SESSION_SECRET) {
    try {
      const data = await unsealData<SessionData>(seal, {
        password: process.env.SESSION_SECRET,
        ttl: SESSION_TTL_SECONDS,
      });
      loggedIn = data.loggedIn === true;
    } catch {
      loggedIn = false;
    }
  }

  if (loggedIn) return NextResponse.next();

  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  const next = request.nextUrl.pathname + request.nextUrl.search;
  if (next !== "/") url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    // Everything except: login, offline fallback, service worker, health check, Next internals, public files.
    "/((?!login|~offline|sw\\.js|api/health|_next/static|_next/image|favicon\\.ico|manifest\\.webmanifest|icons/|.*\\.(?:png|svg|jpg|jpeg|webp|ico|txt)$).*)",
  ],
};
