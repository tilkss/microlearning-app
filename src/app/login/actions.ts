"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getEnv } from "@/lib/env";
import { getSession } from "@/lib/session";

export type LoginState = { error?: string };

const input = z.object({
  password: z.string().min(1).max(512),
  next: z.string().max(512).optional(),
});

// Naive brute-force brake: single-user app, so one global counter is enough.
let recentFailures: number[] = [];

function sha256(value: string) {
  return createHash("sha256").update(value).digest();
}

function safeNext(next: string | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login")
    ? next
    : "/today";
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = input.safeParse({
    password: formData.get("password"),
    next: formData.get("next") || undefined,
  });
  if (!parsed.success) return { error: "Enter your password." };

  const now = Date.now();
  recentFailures = recentFailures.filter((t) => now - t < 15 * 60_000);
  if (recentFailures.length >= 10) {
    return { error: "Too many attempts. Try again in a few minutes." };
  }

  const ok = timingSafeEqual(sha256(parsed.data.password), sha256(getEnv().APP_PASSWORD));
  if (!ok) {
    recentFailures.push(now);
    await new Promise((r) => setTimeout(r, 600));
    return { error: "Wrong password." };
  }

  recentFailures = [];
  const session = await getSession();
  session.loggedIn = true;
  session.loggedInAt = now;
  await session.save();
  redirect(safeNext(parsed.data.next));
}

export async function logout() {
  const session = await getSession();
  session.destroy();
  redirect("/login");
}
