import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { createLocalStore } from './store-local.js';
import { createSupabaseStore } from './store-supabase.js';

export async function openStore() {
  if (!SUPABASE_URL) return { store: createLocalStore(localStorage), client: null };
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm');
  const client = createClient(SUPABASE_URL, SUPABASE_KEY);
  return { store: createSupabaseStore(client), client };
}
