import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/db";

/** Unauthenticated liveness check for Docker / Caddy. Also verifies the DB opens. */
export async function GET() {
  await connection();
  try {
    getDb().get(sql`select 1`);
    return Response.json({ ok: true });
  } catch (err) {
    console.error("[health] db check failed", err);
    return Response.json({ ok: false }, { status: 503 });
  }
}
