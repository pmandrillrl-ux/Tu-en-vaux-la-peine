import Link from "next/link";
import Entete from "@/components/entete";
import { chargerButs } from "@/lib/donnees";
import { utilisateurCourant } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mes Buts — Tu en vaux la peine",
};

export default async function Buts() {
  const [utilisateur, buts] = await Promise.all([
    utilisateurCourant(),
    chargerButs(),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col px-5">
      <Entete />

      <h1 className="mt-8 text-2xl font-bold tracking-tight">Mes Buts</h1>
      <p className="mt-2 text-sm leading-relaxed text-texte-doux">
        Un rêve découpé en gestes de deux minutes. Une étape cochée est une
        preuve que tu avances — pas une dette à rembourser.
      </p>

      {!utilisateur && (
        <div className="mt-8 rounded-2xl border border-trait bg-carte p-5">
          <p className="text-sm text-texte-doux">
            Connecte-toi pour retrouver tes buts et tes micro-étapes.
          </p>
          <Link
            href="/connexion"
            className="mt-4 inline-block rounded-2xl bg-accent px-5 py-3 text-sm font-semibold text-accent-encre"
          >
            Se connecter
          </Link>
        </div>
      )}

      {utilisateur && buts.length === 0 && (
        <div className="mt-8 rounded-2xl border border-trait bg-carte p-5">
          <p className="text-sm text-texte-doux">
            Aucun but pour l&apos;instant. On peut commencer par un tout petit :
            deux minutes, une seule fois.
          </p>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3">
        {buts.map((but) => (
          <article
            key={but.id}
            className="rounded-2xl border border-trait bg-carte p-5"
          >
            <h2 className="font-semibold">{but.titre}</h2>
            {but.pourquoi && (
              <p className="mt-1 text-sm text-texte-doux">{but.pourquoi}</p>
            )}

            {but.micro_etapes.length > 0 && (
              <ul className="mt-4 flex flex-col gap-2.5">
                {but.micro_etapes.map((etape) => (
                  <li key={etape.id} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className={`mt-1 h-3.5 w-3.5 shrink-0 rounded-full border ${
                        etape.faite_le
                          ? "border-accent bg-accent"
                          : "border-accent/40"
                      }`}
                    />
                    <span
                      className={`text-sm ${
                        etape.faite_le ? "text-texte-doux" : "text-texte"
                      }`}
                    >
                      {etape.titre}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>

      <p className="mt-8 text-xs leading-relaxed text-texte-doux/70">
        On ne remet rien à zéro. Une journée sautée ne change pas ce qui est
        déjà fait.
      </p>
    </main>
  );
}
