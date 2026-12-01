import "server-only";
import { cookies } from "next/headers";
import { getIronSession, type SessionOptions } from "iron-session";
import { getEnv } from "@/lib/env";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, type SessionData } from "@/lib/session-config";

export function sessionOptions(): SessionOptions {
  const env = getEnv();
  return {
    cookieName: SESSION_COOKIE,
    password: env.SESSION_SECRET,
    ttl: SESSION_TTL_SECONDS,
    cookieOptions: {
      httpOnly: true,
      sameSite: "lax",
      // Secure only when served over HTTPS, so LAN testing over http:// still works.
      secure: env.APP_URL.startsWith("https://"),
      path: "/",
    },
  };
}

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), sessionOptions());
}

/** Defence in depth for Server Actions / Route Handlers (proxy.ts is the first gate). */
export async function requireAuth() {
  const session = await getSession();
  if (!session.loggedIn) {
    throw new Error("Unauthorized");
  }
}
