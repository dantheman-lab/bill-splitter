import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** True once .env.local has the Supabase URL and anon (publishable) key. */
export const supabaseConfigured = Boolean(url && key);

let client: SupabaseClient | null = null;

/** Browser Supabase client. The session is kept in localStorage. */
export function getSupabase(): SupabaseClient {
  if (!url || !key) {
    throw new Error(
      "Supabase is not configured. Copy .env.example to .env.local and fill in your project URL and anon key.",
    );
  }
  client ??= createClient(url, key);
  return client;
}

/** A saved split, as stored in the `splits` table. */
export type SavedSplit = {
  id: string;
  created_at: string;
  name: string;
  mode: "even" | "items";
  subtotal_cents: number;
  tax_cents: number;
  tip_cents: number;
  tip_percent: number;
  total_cents: number;
  people: { name: string; subtotal: number; tax: number; tip: number; total: number }[];
  items: { name: string; price_cents: number; shared_by: string[] }[];
};
