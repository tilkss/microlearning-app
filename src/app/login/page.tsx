import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-primary text-2xl text-primary-foreground">
            ✦
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Daily Spark</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            A few good things to learn today.
          </p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
