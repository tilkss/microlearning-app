/** Shared between proxy.ts and server code (no Next.js server-only imports here). */
export const SESSION_COOKIE = "microlearn_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 90; // 90 days

export type SessionData = {
  loggedIn?: boolean;
  loggedInAt?: number;
};
