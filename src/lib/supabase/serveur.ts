import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Client Supabase côté serveur.
 *
 * À créer à chaque rendu : un client partagé entre requêtes laisserait fuiter
 * la session d'une personne dans celle d'une autre. Renvoie `null` tant que
 * les variables d'environnement ne sont pas définies.
 */
export async function creerClientServeur(): Promise<SupabaseClient | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cleAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !cleAnon) {
    return null;
  }

  const magasin = await cookies();

  return createServerClient(url, cleAnon, {
    cookies: {
      getAll() {
        return magasin.getAll();
      },
      setAll(aDefinir) {
        try {
          aDefinir.forEach(({ name, value, options }) => {
            magasin.set(name, value, options);
          });
        } catch {
          // Appelé depuis un Server Component : l'écriture est impossible ici.
          // Le rafraîchissement est pris en charge par src/proxy.ts.
        }
      },
    },
  });
}
