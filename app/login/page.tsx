"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import { useSession } from "@/lib/useSession";
import { SetupNotice } from "../AppShell";
import ThemeToggle from "../ThemeToggle";

export default function LoginPage() {
  const router = useRouter();
  const { session, loading } = useSession();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Already signed in? Go straight to the calculator.
  useEffect(() => {
    if (!loading && session) router.replace("/");
  }, [loading, session, router]);

  if (!supabaseConfigured) return <SetupNotice />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    const supabase = getSupabase();
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (!data.session) {
          // Happens only if "Confirm email" is still on in Supabase.
          throw new Error(
            "Account created, but Supabase is asking for email confirmation. Turn off “Confirm email” in Supabase → Authentication → Sign In / Providers → Email, then sign in.",
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      router.replace("/");
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      setError(
        /failed to fetch|network/i.test(message)
          ? "Can’t reach Supabase. Check the URL in .env.local and your internet connection."
          : message || "Something went wrong. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const isSignup = mode === "signup";

  return (
    <main className="auth">
      <div className="auth-theme">
        <ThemeToggle />
      </div>
      <form className="card auth-card" onSubmit={submit}>
        <h1>Bill Splitter</h1>
        <p className="sub">{isSignup ? "Create an account to save your splits." : "Sign in to your account."}</p>

        <div className="seg" role="tablist" aria-label="Sign in or create account">
          <button
            type="button"
            role="tab"
            aria-selected={!isSignup}
            className={!isSignup ? "on" : ""}
            onClick={() => {
              setMode("signin");
              setError("");
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isSignup}
            className={isSignup ? "on" : ""}
            onClick={() => {
              setMode("signup");
              setError("");
            }}
          >
            Create account
          </button>
        </div>

        <label className="field">
          <span>Email</span>
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {isSignup && <small className="hint-sm">At least 6 characters.</small>}
        </label>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <button className="primary" type="submit" disabled={busy}>
          {busy ? "Please wait…" : isSignup ? "Create account" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
