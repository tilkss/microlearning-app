"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  // Fill ?next= after mount (not via useSearchParams) so the form stays in the
  // static shell and still posts without JS (it then falls back to /today).
  const nextRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (nextRef.current) {
      nextRef.current.value = new URLSearchParams(window.location.search).get("next") ?? "";
    }
  }, []);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input ref={nextRef} type="hidden" name="next" defaultValue="" />
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          className="h-11 text-base"
        />
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" className="h-11" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
