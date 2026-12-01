"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import { useSession } from "@/lib/useSession";
import ThemeToggle from "./ThemeToggle";

/**
 * Wraps signed-in pages: shows the top nav, and sends visitors who aren't
 * signed in to /login.
 */
export default function AppShell({ children }: { children: ReactNode }) {
  const { session, loading } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (supabaseConfigured && !loading && !session) router.replace("/login");
  }, [loading, session, router]);

  if (!supabaseConfigured) return <SetupNotice />;
  if (loading || !session) return <p className="loading">Loading…</p>;

  const signOut = async () => {
    await getSupabase().auth.signOut();
    router.replace("/login");
  };

  return (
    <>
      <nav className="nav">
        <div className="nav-inner">
          <Link href="/" className="brand">
            Bill Splitter
          </Link>
          <div className="nav-links">
            <Link href="/" className={pathname === "/" ? "on" : ""}>
              Split
            </Link>
            <Link href="/history" className={pathname === "/history" ? "on" : ""}>
              History
            </Link>
          </div>
          <div className="nav-right">
            <span className="nav-user" title={session.user.email}>
              {session.user.email}
            </span>
            <ThemeToggle />
            <button className="ghost" onClick={signOut}>
              Sign out
            </button>
          </div>
        </div>
      </nav>
      {children}
    </>
  );
}

export function SetupNotice() {
  return (
    <main className="wrap narrow">
      <section className="card">
        <h1>Connect Supabase</h1>
        <p className="sub" style={{ margin: "8px 0 16px" }}>
          The app needs your Supabase project details before you can sign in.
        </p>
        <ol className="steps">
          <li>
            Copy <code>.env.example</code> to <code>.env.local</code> in the project folder.
          </li>
          <li>Fill in your Supabase project URL and anon (publishable) key.</li>
          <li>
            Restart the dev server (<code>npm run dev</code>).
          </li>
        </ol>
      </section>
    </main>
  );
}
