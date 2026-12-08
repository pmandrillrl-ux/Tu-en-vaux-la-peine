import type { User } from "@supabase/supabase-js";
import { creerClientServeur } from "@/lib/supabase/serveur";

/**
 * Renvoie la personne connectée, ou `null` si personne ne l'est.
 *
 * Toute erreur (Supabase absent, projet injoignable, tables pas encore créées)
 * renvoie `null` : l'accueil doit rester consultable même quand le backend
 * n'est pas disponible.
 */
export async function utilisateurCourant(): Promise<User | null> {
  const supabase = await creerClientServeur();
  if (!supabase) return null;

  try {
    const { data } = await supabase.auth.getUser();
    return data.user ?? null;
  } catch {
    return null;
  }
}
