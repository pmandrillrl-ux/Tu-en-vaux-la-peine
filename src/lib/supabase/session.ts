import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Rafraîchit le jeton de session et réécrit les témoins dans la réponse.
 *
 * Sans ce passage, les jetons expirent sans être renouvelés et la personne est
 * déconnectée au hasard. Si Supabase n'est pas configuré, la requête continue
 * telle quelle : l'application reste consultable sans compte.
 */
export async function rafraichirSession(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cleAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !cleAnon) {
    return NextResponse.next({ request });
  }

  let reponse = NextResponse.next({ request });

  const supabase = createServerClient(url, cleAnon, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(aDefinir) {
        aDefinir.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        reponse = NextResponse.next({ request });
        aDefinir.forEach(({ name, value, options }) => {
          reponse.cookies.set(name, value, options);
        });
      },
    },
  });

  // getClaims() rafraîchit la session si nécessaire et valide le jeton.
  await supabase.auth.getClaims();

  return reponse;
}
