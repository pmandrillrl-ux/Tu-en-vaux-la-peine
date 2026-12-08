import Link from "next/link";
import Entete from "@/components/entete";
import { CARTES } from "@/lib/cartes";
import { chargerContenus } from "@/lib/donnees";
import { utilisateurCourant } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Ma Banque — Tu en vaux la peine",
};

type TypeContenu = "voix" | "photo" | "texte" | "defi";

const GROUPES: {
  type: TypeContenu;
  titre: string;
  description: string;
}[] = [
  {
    type: "voix",
    titre: "Voix et effets",
    description: "Ce que tu t'es enregistré, avec l'effet que tu avais choisi.",
  },
  {
    type: "photo",
    titre: "Photos repères",
    description: "Les images où tu ris vraiment.",
  },
  {
    type: "texte",
    titre: "Textes-commandes",
    description: "Les phrases à relire quand ça brasse.",
  },
  {
    type: "defi",
    titre: "Défis hors zone",
    description: "Sortir là où personne ne t'attend.",
  },
];

export default async function Banque() {
  const [utilisateur, contenus] = await Promise.all([
    utilisateurCourant(),
    chargerContenus(),
  ]);

  const niaiseries = CARTES.filter((carte) => carte.categorie === "niaiserie");

  return (
    <main className="mx-auto flex w-full max-w-md flex-col px-5">
      <Entete />

      <h1 className="mt-8 text-2xl font-bold tracking-tight">Ma Banque</h1>
      <p className="mt-2 text-sm leading-relaxed text-texte-doux">
        Tout ce que le sas peut tirer pour toi. Plus il y a de choses ici, plus
        le hasard tombe juste.
      </p>

      <Link
        href="/studio"
        className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-accent/10 px-4 py-3 transition-colors hover:border-accent/60"
      >
        <span>
          <span className="block text-sm font-semibold text-accent">
            Studio photo
          </span>
          <span className="mt-0.5 block text-xs text-texte-doux">
            Détoure, compose et exporte une image repère, sur ton appareil.
          </span>
        </span>
        <span aria-hidden="true" className="text-accent">
          →
        </span>
      </Link>

      {!utilisateur && (
        <div className="mt-8 rounded-2xl border border-trait bg-carte p-5">
          <p className="text-sm text-texte-doux">
            Connecte-toi pour garder tes enregistrements, tes photos et tes
            défis.
          </p>
          <Link
            href="/connexion"
            className="mt-4 inline-block rounded-2xl bg-accent px-5 py-3 text-sm font-semibold text-accent-encre"
          >
            Se connecter
          </Link>
        </div>
      )}

      <div className="mt-8 flex flex-col gap-6">
        {GROUPES.map((groupe) => {
          const elements = contenus.filter(
            (contenu) => contenu.type === groupe.type,
          );

          return (
            <section key={groupe.type}>
              <h2 className="text-sm font-semibold">{groupe.titre}</h2>
              <p className="mt-1 text-xs text-texte-doux">
                {groupe.description}
              </p>

              {elements.length === 0 ? (
                <p className="mt-3 rounded-2xl border border-dashed border-trait px-4 py-3 text-xs text-texte-doux/70">
                  Rien encore ici.
                </p>
              ) : (
                <ul className="mt-3 flex flex-col gap-2">
                  {elements.map((element) => (
                    <li
                      key={element.id}
                      className="rounded-2xl border border-trait bg-carte px-4 py-3"
                    >
                      <p className="text-sm font-medium">{element.titre}</p>
                      {element.corps && (
                        <p className="mt-1 text-xs text-texte-doux">
                          {element.corps}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}

        <section>
          <h2 className="text-sm font-semibold">Niaiseries</h2>
          <p className="mt-1 text-xs text-texte-doux">
            Toujours disponibles, même hors connexion. C&apos;est fait pour
            casser la boucle, pas pour être brillant.
          </p>
          <ul className="mt-3 flex flex-col gap-2">
            {niaiseries.map((niaiserie) => (
              <li
                key={niaiserie.id}
                className="rounded-2xl border border-trait bg-carte px-4 py-3"
              >
                <p className="text-sm font-medium">{niaiserie.titre}</p>
                <p className="mt-1 text-xs text-texte-doux">
                  {niaiserie.consigne}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
