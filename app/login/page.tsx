"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ui } from "@/lib/ui";

// Single-user login with email + password — no emails sent, so no rate limits.
// First submit for a new email creates the account (requires "Confirm email"
// disabled in Supabase Auth settings so the session is returned immediately).
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "working">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("working");
    setError("");
    const supabase = createClient();

    const signIn = await supabase.auth.signInWithPassword({ email, password });
    if (!signIn.error) {
      router.push("/");
      router.refresh();
      return;
    }

    const signUp = await supabase.auth.signUp({ email, password });
    if (signUp.error) {
      setError(
        /already registered/i.test(signUp.error.message)
          ? "That email already has an account — check your password."
          : signUp.error.message,
      );
      setStatus("idle");
      return;
    }
    if (!signUp.data.session) {
      setError(
        "Account created but not signed in. Disable “Confirm email” in Supabase → Authentication → Providers → Email, then try again.",
      );
      setStatus("idle");
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 p-6">
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-soft text-3xl">
          🍳
        </div>
        <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight">
          Your recipes
        </h1>
        <p className="mt-1 text-sm text-muted">Sign in to open your cookbook.</p>
      </div>

      <form onSubmit={onSubmit} className={`${ui.card} flex flex-col gap-3 p-5`}>
        <input
          type="email"
          required
          autoFocus
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={ui.input}
        />
        <input
          type="password"
          required
          minLength={6}
          autoComplete="current-password"
          placeholder="Password (min 6 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={ui.input}
        />
        <button
          type="submit"
          disabled={status === "working"}
          className={`${ui.btnPrimary} mt-1`}
        >
          {status === "working" ? "Signing in…" : "Sign in"}
        </button>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <p className="text-center text-xs text-muted">
          New here? Entering an email + password signs you up automatically.
        </p>
      </form>
    </main>
  );
}
