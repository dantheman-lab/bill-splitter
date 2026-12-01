"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabase, type SavedSplit } from "@/lib/supabase";
import { formatCents } from "@/lib/split";
import AppShell from "../AppShell";

export default function HistoryPage() {
  return (
    <AppShell>
      <History />
    </AppShell>
  );
}

const dateFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function History() {
  const [splits, setSplits] = useState<SavedSplit[] | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  useEffect(() => {
    getSupabase()
      .from("splits")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setSplits((data ?? []) as SavedSplit[]);
      });
  }, []);

  const remove = async (id: string) => {
    const { error } = await getSupabase().from("splits").delete().eq("id", id);
    if (error) {
      setError(error.message);
      return;
    }
    setSplits((s) => s?.filter((x) => x.id !== id) ?? null);
    setConfirmId(null);
  };

  const grandTotal = splits?.reduce((sum, s) => sum + s.total_cents, 0) ?? 0;

  return (
    <main className="wrap narrow">
      <header className="top">
        <div>
          <h1>History</h1>
          <p className="sub">
            {splits && splits.length > 0
              ? `${splits.length} saved split${splits.length === 1 ? "" : "s"} · ${formatCents(grandTotal)} total`
              : "Splits you save show up here."}
          </p>
        </div>
        <Link href="/" className="ghost">
          + New split
        </Link>
      </header>

      {error && (
        <p className="error" role="alert">
          Couldn’t load history: {error}
        </p>
      )}

      {!splits && !error && <p className="loading">Loading…</p>}

      {splits && splits.length === 0 && (
        <section className="card empty-state">
          <p>No saved splits yet.</p>
          <Link href="/" className="primary">
            Split a bill
          </Link>
        </section>
      )}

      <ul className="history">
        {splits?.map((s) => {
          const isOpen = open === s.id;
          return (
            <li key={s.id} className="card hist">
              <button
                className="hist-head"
                onClick={() => setOpen(isOpen ? null : s.id)}
                aria-expanded={isOpen}
              >
                <div className="hist-title">
                  <strong>{s.name || "Untitled split"}</strong>
                  <span className="sub">
                    {dateFmt.format(new Date(s.created_at))} · {s.people.length}{" "}
                    {s.people.length === 1 ? "person" : "people"} ·{" "}
                    {s.mode === "even" ? "Even split" : "By item"}
                  </span>
                </div>
                <span className="hist-total">{formatCents(s.total_cents)}</span>
                <span className={`chev ${isOpen ? "up" : ""}`} aria-hidden>
                  ▾
                </span>
              </button>

              {isOpen && (
                <div className="hist-body">
                  <dl className="totals">
                    <div>
                      <dt>Subtotal</dt>
                      <dd>{formatCents(s.subtotal_cents)}</dd>
                    </div>
                    <div>
                      <dt>Tax</dt>
                      <dd>{formatCents(s.tax_cents)}</dd>
                    </div>
                    <div>
                      <dt>Tip ({Number(s.tip_percent)}%)</dt>
                      <dd>{formatCents(s.tip_cents)}</dd>
                    </div>
                  </dl>

                  <h3>Each person paid</h3>
                  <ul className="owes">
                    {s.people.map((p, i) => (
                      <li key={i}>
                        <div className="owe-main">
                          <span className="who-name">{p.name}</span>
                          <strong>{formatCents(p.total)}</strong>
                        </div>
                        <div className="owe-detail flush">
                          {formatCents(p.subtotal)} + {formatCents(p.tax)} tax + {formatCents(p.tip)} tip
                        </div>
                      </li>
                    ))}
                  </ul>

                  {s.items.length > 0 && (
                    <>
                      <h3>Items</h3>
                      <ul className="hist-items">
                        {s.items.map((it, i) => (
                          <li key={i}>
                            <span>
                              {it.name}
                              <small className="sub"> — {it.shared_by.join(", ") || "nobody"}</small>
                            </span>
                            <span>{formatCents(it.price_cents)}</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}

                  <div className="hist-actions">
                    {confirmId === s.id ? (
                      <>
                        <span className="sub">Delete this split?</span>
                        <button className="danger" onClick={() => remove(s.id)}>
                          Yes, delete
                        </button>
                        <button className="ghost" onClick={() => setConfirmId(null)}>
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button className="ghost" onClick={() => setConfirmId(s.id)}>
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
