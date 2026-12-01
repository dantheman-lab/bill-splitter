export type Person = { id: string; name: string };
export type Item = { id: string; name: string; price: string; sharedBy: string[] };

export type Share = {
  personId: string;
  subtotal: number; // cents
  tax: number; // cents
  tip: number; // cents
  total: number; // cents
};

/** Parse a money string like "12.50" into whole cents. Invalid -> 0. */
export function toCents(value: string): number {
  const n = Number.parseFloat(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100);
}

export function formatCents(cents: number): string {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

/**
 * Split `total` cents across buckets in proportion to `weights`, so the parts
 * always add back up to exactly `total` (largest-remainder rounding).
 */
export function allocate(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (weights.length === 0) return [];
  if (sum <= 0) return allocate(total, weights.map(() => 1));

  const exact = weights.map((w) => (total * w) / sum);
  const parts = exact.map(Math.floor);
  let leftover = total - parts.reduce((a, b) => a + b, 0);

  const order = exact
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; leftover > 0; k = (k + 1) % order.length, leftover--) {
    parts[order[k].i] += 1;
  }
  return parts;
}

export type SplitInput = {
  mode: "even" | "items";
  people: Person[];
  items: Item[];
  billCents: number; // used in even mode
  taxCents: number;
  tipPercent: number;
  tipOnPreTax: boolean;
};

export type SplitResult = {
  shares: Share[];
  subtotal: number;
  tax: number;
  tip: number;
  total: number;
  unassignedCents: number;
};

export function computeSplit(input: SplitInput): SplitResult {
  const { people, mode } = input;
  const n = people.length;

  let personSubtotals: number[];
  let subtotal: number;
  let unassignedCents = 0;

  if (mode === "even") {
    subtotal = input.billCents;
    personSubtotals = allocate(subtotal, people.map(() => 1));
  } else {
    personSubtotals = people.map(() => 0);
    subtotal = 0;
    for (const item of input.items) {
      const price = toCents(item.price);
      subtotal += price;
      const idx = item.sharedBy
        .map((id) => people.findIndex((p) => p.id === id))
        .filter((i) => i >= 0);
      if (idx.length === 0) {
        unassignedCents += price;
        continue;
      }
      const parts = allocate(price, idx.map(() => 1));
      idx.forEach((pi, k) => (personSubtotals[pi] += parts[k]));
    }
  }

  const tax = input.taxCents;
  const tipBase = input.tipOnPreTax ? subtotal : subtotal + tax;
  const tip = Math.round((tipBase * input.tipPercent) / 100);

  // Tax and tip are shared in proportion to what each person ordered.
  const weights = mode === "even" ? people.map(() => 1) : personSubtotals;
  const taxParts = n ? allocate(tax, weights) : [];
  const tipParts = n ? allocate(tip, weights) : [];

  const shares: Share[] = people.map((p, i) => ({
    personId: p.id,
    subtotal: personSubtotals[i],
    tax: taxParts[i] ?? 0,
    tip: tipParts[i] ?? 0,
    total: personSubtotals[i] + (taxParts[i] ?? 0) + (tipParts[i] ?? 0),
  }));

  return { shares, subtotal, tax, tip, total: subtotal + tax + tip, unassignedCents };
}
