/** Runs once at server start: open the DB so migrations apply before the first request. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getDb } = await import("@/db");
    getDb();
    console.log("[startup] database ready, migrations applied");
  }
}
