"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AppShell from "./AppShell";
import { getSupabase } from "@/lib/supabase";
import { computeSplit, formatCents, toCents, type Item, type Person } from "@/lib/split";

const TIP_PRESETS = [0, 15, 18, 20, 25];

let nextId = 0;
const uid = () => `id-${Date.now().toString(36)}-${(nextId++).toString(36)}`;

const starterPeople: Person[] = [
  { id: "p1", name: "Person 1" },
  { id: "p2", name: "Person 2" },
];

export default function Home() {
  return (
    <AppShell>
      <Calculator />
    </AppShell>
  );
}

function Calculator() {
  const [splitName, setSplitName] = useState("");
  const [saveState, setSaveState] = useState<
    { kind: "idle" } | { kind: "saving" } | { kind: "saved" } | { kind: "error"; message: string }
  >({ kind: "idle" });
  const [mode, setMode] = useState<"even" | "items">("even");
  const [bill, setBill] = useState("");
  const [tax, setTax] = useState("");
  const [tipPercent, setTipPercent] = useState(18);
  const [customTip, setCustomTip] = useState("");
  const [tipOnPreTax, setTipOnPreTax] = useState(true);
  const [people, setPeople] = useState<Person[]>(starterPeople);
  const [items, setItems] = useState<Item[]>([]);

  const result = useMemo(
    () =>
      computeSplit({
        mode,
        people,
        items,
        billCents: toCents(bill),
        taxCents: toCents(tax),
        tipPercent,
        tipOnPreTax,
      }),
    [mode, people, items, bill, tax, tipPercent, tipOnPreTax],
  );

  // ---- people ----
  const addPerson = () =>
    setPeople((ps) => [...ps, { id: uid(), name: `Person ${ps.length + 1}` }]);
  const renamePerson = (id: string, name: string) =>
    setPeople((ps) => ps.map((p) => (p.id === id ? { ...p, name } : p)));
  const removePerson = (id: string) => {
    setPeople((ps) => ps.filter((p) => p.id !== id));
    setItems((its) => its.map((it) => ({ ...it, sharedBy: it.sharedBy.filter((x) => x !== id) })));
  };

  // ---- items ----
  const addItem = () =>
    setItems((its) => [
      ...its,
      { id: uid(), name: "", price: "", sharedBy: people.map((p) => p.id) },
    ]);
  const updateItem = (id: string, patch: Partial<Item>) =>
    setItems((its) => its.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  const removeItem = (id: string) => setItems((its) => its.filter((it) => it.id !== id));
  const toggleShare = (item: Item, personId: string) =>
    updateItem(item.id, {
      sharedBy: item.sharedBy.includes(personId)
        ? item.sharedBy.filter((x) => x !== personId)
        : [...item.sharedBy, personId],
    });

  const pickTip = (pct: number) => {
    setTipPercent(pct);
    setCustomTip("");
  };
  const onCustomTip = (v: string) => {
    setCustomTip(v);
    const n = Number.parseFloat(v);
    setTipPercent(Number.isFinite(n) && n >= 0 ? n : 0);
  };

  const reset = () => {
    setBill("");
    setTax("");
    setTipPercent(18);
    setCustomTip("");
    setPeople(starterPeople);
    setItems([]);
  };

  const nameOf = (id: string) => people.find((p) => p.id === id)?.name.trim() || "Unnamed";

  const save = async () => {
    setSaveState({ kind: "saving" });
    const record = {
      name: splitName.trim(),
      mode,
      subtotal_cents: result.subtotal,
      tax_cents: result.tax,
      tip_cents: result.tip,
      tip_percent: tipPercent,
      total_cents: result.total,
      people: result.shares.map((s) => ({
        name: nameOf(s.personId),
        subtotal: s.subtotal,
        tax: s.tax,
        tip: s.tip,
        total: s.total,
      })),
      items:
        mode === "items"
          ? items.map((it) => ({
              name: it.name.trim() || "Item",
              price_cents: toCents(it.price),
              shared_by: it.sharedBy.map(nameOf),
            }))
          : [],
    };
    const { error } = await getSupabase().from("splits").insert(record);
    if (error) setSaveState({ kind: "error", message: error.message });
    else {
      setSaveState({ kind: "saved" });
      setSplitName("");
    }
  };

  // Editing the bill after a save clears the "Saved" message.
  useEffect(() => {
    setSaveState((s) => (s.kind === "saved" || s.kind === "error" ? { kind: "idle" } : s));
  }, [mode, people, items, bill, tax, tipPercent, tipOnPreTax]);

  return (
    <main className="wrap">
      <header className="top">
        <div>
          <h1>Bill Splitter</h1>
          <p className="sub">Add the bill, tax and tip — see who owes what.</p>
        </div>
        <button className="ghost" onClick={reset}>
          Reset
        </button>
      </header>

      <div className="grid">
        <div className="col">
          {/* Mode */}
          <section className="card">
            <div className="seg" role="tablist" aria-label="Split mode">
              <button
                role="tab"
                aria-selected={mode === "even"}
                className={mode === "even" ? "on" : ""}
                onClick={() => setMode("even")}
              >
                Split evenly
              </button>
              <button
                role="tab"
                aria-selected={mode === "items"}
                className={mode === "items" ? "on" : ""}
                onClick={() => setMode("items")}
              >
                Split by item
              </button>
            </div>

            {mode === "even" ? (
              <label className="field">
                <span>Bill subtotal (before tax &amp; tip)</span>
                <MoneyInput value={bill} onChange={setBill} placeholder="0.00" autoFocus />
              </label>
            ) : (
              <p className="hint">
                Add each item and tick who shared it. Tax and tip are split in proportion to what
                each person ordered.
              </p>
            )}

            <label className="field">
              <span>Tax</span>
              <MoneyInput value={tax} onChange={setTax} placeholder="0.00" />
            </label>

            <div className="field">
              <span>Tip</span>
              <div className="chips">
                {TIP_PRESETS.map((pct) => (
                  <button
                    key={pct}
                    className={`chip ${customTip === "" && tipPercent === pct ? "on" : ""}`}
                    onClick={() => pickTip(pct)}
                  >
                    {pct}%
                  </button>
                ))}
                <div className={`chip custom ${customTip !== "" ? "on" : ""}`}>
                  <input
                    inputMode="decimal"
                    placeholder="Custom"
                    value={customTip}
                    onChange={(e) => onCustomTip(e.target.value.replace(/[^0-9.]/g, ""))}
                    aria-label="Custom tip percent"
                  />
                  <span>%</span>
                </div>
              </div>
              <label className="check">
                <input
                  type="checkbox"
                  checked={tipOnPreTax}
                  onChange={(e) => setTipOnPreTax(e.target.checked)}
                />
                Calculate tip before tax
              </label>
            </div>
          </section>

          {/* People */}
          <section className="card">
            <div className="card-head">
              <h2>People ({people.length})</h2>
              <button className="small" onClick={addPerson}>
                + Add person
              </button>
            </div>
            <ul className="list">
              {people.map((p, i) => (
                <li key={p.id} className="row">
                  <span className="dot" style={{ background: color(i) }} />
                  <input
                    className="grow"
                    value={p.name}
                    onChange={(e) => renamePerson(p.id, e.target.value)}
                    aria-label={`Name of person ${i + 1}`}
                  />
                  <button
                    className="icon"
                    onClick={() => removePerson(p.id)}
                    disabled={people.length <= 1}
                    aria-label={`Remove ${p.name}`}
                    title="Remove"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {/* Items */}
          {mode === "items" && (
            <section className="card">
              <div className="card-head">
                <h2>Items ({items.length})</h2>
                <button className="small" onClick={addItem}>
                  + Add item
                </button>
              </div>
              {items.length === 0 && <p className="empty">No items yet.</p>}
              <ul className="list">
                {items.map((it) => (
                  <li key={it.id} className="item">
                    <div className="row">
                      <input
                        className="grow"
                        placeholder="Item name"
                        value={it.name}
                        onChange={(e) => updateItem(it.id, { name: e.target.value })}
                        aria-label="Item name"
                      />
                      <MoneyInput
                        className="price"
                        value={it.price}
                        onChange={(v) => updateItem(it.id, { price: v })}
                        placeholder="0.00"
                      />
                      <button
                        className="icon"
                        onClick={() => removeItem(it.id)}
                        aria-label="Remove item"
                        title="Remove"
                      >
                        ×
                      </button>
                    </div>
                    <div className="who">
                      {people.map((p, i) => {
                        const on = it.sharedBy.includes(p.id);
                        return (
                          <button
                            key={p.id}
                            className={`tag ${on ? "on" : ""}`}
                            style={on ? { borderColor: color(i), background: tint(i) } : undefined}
                            onClick={() => toggleShare(it, p.id)}
                            aria-pressed={on}
                          >
                            {p.name.trim() || "Unnamed"}
                          </button>
                        );
                      })}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Results */}
        <aside className="card summary">
          <h2>Summary</h2>
          <dl className="totals">
            <div>
              <dt>Subtotal</dt>
              <dd>{formatCents(result.subtotal)}</dd>
            </div>
            <div>
              <dt>Tax</dt>
              <dd>{formatCents(result.tax)}</dd>
            </div>
            <div>
              <dt>Tip ({tipPercent}%)</dt>
              <dd>{formatCents(result.tip)}</dd>
            </div>
            <div className="grand">
              <dt>Total</dt>
              <dd>{formatCents(result.total)}</dd>
            </div>
          </dl>

          {result.unassignedCents > 0 && (
            <p className="warn">
              {formatCents(result.unassignedCents)} in items isn’t assigned to anyone.
            </p>
          )}

          <h3>Each person pays</h3>
          <ul className="owes">
            {result.shares.map((s, i) => (
              <li key={s.personId}>
                <div className="owe-main">
                  <span className="dot" style={{ background: color(i) }} />
                  <span className="who-name">{nameOf(s.personId)}</span>
                  <strong>{formatCents(s.total)}</strong>
                </div>
                <div className="owe-detail">
                  {formatCents(s.subtotal)} + {formatCents(s.tax)} tax + {formatCents(s.tip)} tip
                </div>
              </li>
            ))}
          </ul>

          <div className="save">
            <label className="field">
              <span>Name this split (optional)</span>
              <input
                placeholder="e.g. Friday dinner"
                value={splitName}
                maxLength={80}
                onChange={(e) => setSplitName(e.target.value)}
              />
            </label>
            <button
              className="primary"
              onClick={save}
              disabled={result.total === 0 || saveState.kind === "saving"}
              title={result.total === 0 ? "Enter an amount first" : undefined}
            >
              {saveState.kind === "saving" ? "Saving…" : "Save to history"}
            </button>
            {saveState.kind === "saved" && (
              <p className="ok" role="status">
                Saved. <Link href="/history">View history →</Link>
              </p>
            )}
            {saveState.kind === "error" && (
              <p className="error" role="alert">
                Couldn’t save: {saveState.message}
              </p>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}

function MoneyInput({
  value,
  onChange,
  placeholder,
  className = "",
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
}) {
  return (
    <div className={`money ${className}`}>
      <span>$</span>
      <input
        inputMode="decimal"
        placeholder={placeholder}
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => {
          // Allow digits and one decimal point with up to 2 decimals.
          const v = e.target.value.replace(/[^0-9.]/g, "");
          if (/^\d*\.?\d{0,2}$/.test(v)) onChange(v);
        }}
      />
    </div>
  );
}

const PALETTE = ["#2f6fdb", "#d9534f", "#2e9d6a", "#c98a12", "#8a4fd1", "#1a9bb0", "#d4588f", "#6b7a32"];
const color = (i: number) => PALETTE[i % PALETTE.length];
const tint = (i: number) => `${color(i)}1a`;
