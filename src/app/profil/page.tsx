import Link from "next/link";
import Entete from "@/components/entete";
import { deconnexion } from "@/app/actions/auth";
import { utilisateurCourant } from "@/lib/session";
import { supabaseEstConfigure } from "@/lib/supabase/client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Profil — Tu en vaux la peine",
};

function formaterDate(valeur: string | undefined) {
  if (!valeur) return null;
  const date = new Date(valeur);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("fr-CA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default async function Profil() {
  const utilisateur = await utilisateurCourant();
  const inscritLe = formaterDate(utilisateur?.created_at);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col px-5">
      <Entete />

      <h1 className="mt-8 text-2xl font-bold tracking-tight">Profil</h1>

      {utilisateur ? (
        <div className="mt-6 rounded-2xl border border-trait bg-carte p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-texte-doux">
            Compte
          </p>
          <p className="mt-2 break-all text-sm font-medium">
            {utilisateur.email}
          </p>
          {inscritLe && (
            <p className="mt-1 text-xs text-texte-doux">
              Ici depuis le {inscritLe}.
            </p>
          )}

          <form action={deconnexion} className="mt-5">
            <button
              type="submit"
              className="rounded-2xl border border-trait px-5 py-3 text-sm text-texte transition-colors hover:bg-carte-haute"
            >
              Se déconnecter
            </button>
          </form>
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-trait bg-carte p-5">
          <p className="text-sm text-texte-doux">
            {supabaseEstConfigure()
              ? "Tu navigues sans compte. Le sas et les niaiseries fonctionnent quand même."
              : "Les comptes ne sont pas encore configurés sur ce serveur. Le sas et les niaiseries fonctionnent quand même."}
          </p>
          {supabaseEstConfigure() && (
            <Link
              href="/connexion"
              className="mt-4 inline-block rounded-2xl bg-accent px-5 py-3 text-sm font-semibold text-accent-encre"
            >
              Se connecter
            </Link>
          )}
        </div>
      )}

      <section className="mt-6 flex flex-col gap-3">
        <Link
          href="/urgence"
          className="rounded-2xl border border-urgence/50 px-5 py-4 text-sm font-medium text-urgence transition-colors hover:bg-urgence/10"
        >
          Urgence / Aide
        </Link>
        <Link
          href="/buts"
          className="rounded-2xl border border-trait bg-carte px-5 py-4 text-sm transition-colors hover:bg-carte-haute"
        >
          Mes Buts
        </Link>
        <Link
          href="/banque"
          className="rounded-2xl border border-trait bg-carte px-5 py-4 text-sm transition-colors hover:bg-carte-haute"
        >
          Ma Banque
        </Link>
      </section>

      <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-trait p-5 text-xs leading-relaxed text-texte-doux">
        <p>
          <span className="font-semibold text-texte">Loi 25.</span> Tes contenus
          t&apos;appartiennent. Ils restent dans ton compte, ne sont jamais
          vendus et ne servent à aucun profilage publicitaire.
        </p>
        <p>
          Cette application accompagne, elle ne remplace pas un professionnel de
          la santé. En cas d&apos;urgence, compose le 911.
        </p>
      </div>
    </main>
  );
}
