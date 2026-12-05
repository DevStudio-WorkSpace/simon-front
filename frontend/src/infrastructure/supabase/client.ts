import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Next.js reemplaza estas variables en build time: deben leerse de forma literal.
const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const url = rawUrl ? rawUrl.replace(/\/+$/, '') : undefined;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

export const isSupabaseConfigured = Boolean(url && anonKey);

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!url || !anonKey) {
    throw new Error('Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY');
  }
  if (!client) client = createClient(url, anonKey);
  return client;
}
