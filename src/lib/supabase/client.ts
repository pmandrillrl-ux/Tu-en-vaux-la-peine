import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Client Supabase pour le navigateur.
 *
 * Renvoie `null` tant que les variables d'environnement ne sont pas définies :
 * l'application reste utilisable sans compte, et aucune clé n'est committée.
 */
export function creerClientSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cleAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !cleAnon) {
    return null;
  }

  return createBrowserClient(url, cleAnon);
}

export function supabaseEstConfigure(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}
