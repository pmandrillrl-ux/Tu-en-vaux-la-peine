"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  LIBELLES_KINDS,
  pigerCarteActive,
  pigerCarteSecours,
  seedDefaultCards,
  type Card,
} from "@/lib/db";

const DUREE = 240;

type Etape = "carte" | "bilan" | "fin";
type Resultat = "passe" | "calme" | "fort";

const TEXTES_FIN: Record<Resultat, { titre: string; corps: string }> = {
  passe: {
    titre: "C'est passé.",
    corps: "Tu n'avais rien à réussir. Tu l'as traversée, c'est tout.",
  },
  calme: {
    titre: "C'est plus calme.",
    corps: "Tu peux fermer. Si ça remonte, le cercle est là, à un geste.",
  },
  fort: {
    titre: "Ce n'est pas un échec.",
    corps: "La vague résiste encore. Ça ne dit rien de toi. Encore quatre minutes, sans décider de rien ?",
  },
};

function formater(secondes: number) {
  const total = Math.max(0, Math.ceil(secondes));
  const minutes = Math.floor(total / 60);
  const reste = total % 60;
  return `${minutes}:${String(reste).padStart(2, "0")}`;
}

export default function Sas() {
  const [ouvert, setOuvert] = useState(false);
  const [etape, setEtape] = useState<Etape>("carte");
  const [carte, setCarte] = useState<Card | null>(null);
  const [debut, setDebut] = useState<number | null>(null);
  const [restant, setRestant] = useState(DUREE);
  const [resultat, setResultat] = useState<Resultat | null>(null);

  const dialogueRef = useRef<HTMLDivElement>(null);

  /**
   * Pige une carte dans la base locale. En cas d'IndexedDB indisponible,
   * retombe sur les cartes incluses dans l'application : jamais d'écran vide.
   */
  const tirer = useCallback(async (exclure?: string) => {
    let tiree: Card | null = null;

    try {
      await seedDefaultCards();
      tiree = await pigerCarteActive(exclure);
    } catch {
      tiree = null;
    }

    const suivante = tiree ?? pigerCarteSecours(exclure);
    if (suivante) setCarte(suivante);
    return suivante;
  }, []);

  // Prépare la banque locale et une première carte dès l'arrivée sur le sas.
  useEffect(() => {
    void tirer();
  }, [tirer]);

  const ouvrir = useCallback(() => {
    setResultat(null);
    setEtape("carte");
    setRestant(DUREE);
    setDebut(Date.now());
    setOuvert(true);

    if (!carte) void tirer();
  }, [carte, tirer]);

  const fermer = useCallback(() => {
    setOuvert(false);
    setDebut(null);
    setRestant(DUREE);
    setEtape("carte");
    setResultat(null);

    // Prépare une autre carte pour la prochaine fois, sans attendre.
    void tirer(carte?.id);
  }, [carte?.id, tirer]);

  const relancer = useCallback(() => {
    setResultat(null);
    setEtape("carte");
    setRestant(DUREE);
    setDebut(Date.now());
    void tirer(carte?.id);
  }, [carte?.id, tirer]);

  // Le minuteur ne tourne que pendant la carte, jamais pour culpabiliser.
  useEffect(() => {
    if (!ouvert || debut === null || etape !== "carte") return;

    const battement = window.setInterval(() => {
      const reste = DUREE - (Date.now() - debut) / 1000;
      if (reste <= 0) {
        setRestant(0);
        setEtape("bilan");
      } else {
        setRestant(reste);
      }
    }, 200);

    return () => window.clearInterval(battement);
  }, [ouvert, debut, etape]);

  // Défilement bloqué derrière le sas.
  useEffect(() => {
    if (!ouvert) return;
    const precedent = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = precedent;
    };
  }, [ouvert]);

  // Échap referme le sas.
  useEffect(() => {
    if (!ouvert) return;
    const surTouche = (evenement: KeyboardEvent) => {
      if (evenement.key === "Escape") fermer();
    };
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [ouvert, fermer]);

  useEffect(() => {
    if (ouvert) dialogueRef.current?.focus();
  }, [ouvert]);

  const repondre = (reponse: Resultat) => {
    setResultat(reponse);
    setEtape("fin");
  };

  const progression = Math.max(0, Math.min(1, restant / DUREE));
  const texteFin = TEXTES_FIN[resultat ?? "calme"];

  return (
    <>
      <div className="flex w-full flex-col items-center gap-6">
        <button
          type="button"
          onClick={ouvrir}
          className="relative flex h-72 w-72 items-center justify-center rounded-full bg-gradient-to-b from-amber-400 via-amber-500 to-orange-600 shadow-[0_0_90px_-12px_rgba(251,146,60,0.65)] ring-1 ring-amber-300/40 transition-transform duration-150 active:scale-[0.97] sm:h-80 sm:w-80"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_50%_16%,rgba(255,255,255,0.35),transparent_62%)]"
          />
          <span className="relative flex flex-col items-center gap-2 px-10 text-center">
            <span className="text-3xl font-black leading-none tracking-tight text-zinc-950 sm:text-4xl">
              J&apos;AI UN RUSH
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-950/70">
              Appuyez · Zéro réflexion
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={ouvrir}
          className="flex items-center gap-2.5 rounded-xl border border-accent/40 bg-accent/5 px-5 py-3 text-sm font-medium text-accent transition-colors hover:bg-accent/10"
        >
          <span aria-hidden="true" className="text-base">
            🎲
          </span>
          Choisis pour moi
          <span className="text-accent/60">(aide immédiate)</span>
        </button>
      </div>

      {ouvert && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-fond/95 backdrop-blur-sm">
          <div
            ref={dialogueRef}
            role="dialog"
            aria-modal="true"
            aria-label="Sas de quatre minutes"
            tabIndex={-1}
            className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-5 py-8 outline-none"
          >
            <div className="flex items-center gap-3">
              <span className="w-12 shrink-0 text-sm tabular-nums text-texte-doux">
                {formater(restant)}
              </span>
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full origin-left rounded-full bg-accent transition-transform duration-200 ease-linear"
                  style={{ transform: `scaleX(${progression})` }}
                />
              </div>
              <button
                type="button"
                onClick={fermer}
                className="shrink-0 rounded-full border border-trait px-3 py-1 text-xs text-texte-doux transition-colors hover:text-texte"
              >
                Fermer
              </button>
            </div>

            {etape === "carte" && (
              <div className="flex flex-col gap-5">
                {carte ? (
                  <>
                    <p className="text-xs uppercase tracking-[0.14em] text-accent/80">
                      {LIBELLES_KINDS[carte.kind]}
                    </p>

                    <div className="flex flex-col gap-3">
                      <h2 className="text-2xl font-semibold tracking-tight">
                        {carte.title}
                      </h2>
                      <p className="text-lg text-texte-doux">{carte.body}</p>
                    </div>

                    {carte.mediaDataUrl && carte.kind === "photo" && (
                      // Data URL locale : l'optimiseur de next/image n'y a pas
                      // accès, on affiche donc l'image telle quelle.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={carte.mediaDataUrl}
                        alt={carte.title}
                        className="mx-auto max-h-60 w-full rounded-2xl border border-trait object-cover"
                      />
                    )}

                    {carte.mediaDataUrl && carte.kind === "voice" && (
                      <audio
                        controls
                        preload="none"
                        src={carte.mediaDataUrl}
                        className="w-full"
                      />
                    )}

                    {carte.kind === "prompt" &&
                      carte.id.startsWith("souffle") && (
                        <div
                          aria-hidden="true"
                          className="souffle mx-auto mt-2 flex h-40 w-40 items-center justify-center rounded-full border border-accent/40 bg-accent/10 text-sm text-texte"
                        >
                          inspire · expire
                        </div>
                      )}

                    <div className="mt-2 flex flex-col gap-3">
                      <button
                        type="button"
                        onClick={relancer}
                        className="rounded-2xl border border-accent/50 px-5 py-4 text-center font-medium text-accent transition-colors hover:bg-accent/10"
                      >
                        Choisis pour moi
                      </button>
                      <p className="text-center text-sm text-texte-doux">
                        Ou ferme et continue à ton rythme. Tu ne dois rien à
                        personne.
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="text-lg text-texte-doux">
                    Un instant… on tire une carte.
                  </p>
                )}
              </div>
            )}

            {etape === "bilan" && (
              <div className="flex flex-col gap-5">
                <h2 className="text-2xl font-semibold tracking-tight">
                  Quatre minutes. Comment c&apos;est, maintenant ?
                </h2>
                <div className="flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => repondre("passe")}
                    className="rounded-2xl border border-trait bg-carte px-5 py-4 text-left transition-colors hover:bg-carte-haute"
                  >
                    C&apos;est passé
                  </button>
                  <button
                    type="button"
                    onClick={() => repondre("calme")}
                    className="rounded-2xl border border-trait bg-carte px-5 py-4 text-left transition-colors hover:bg-carte-haute"
                  >
                    C&apos;est plus calme
                  </button>
                  <button
                    type="button"
                    onClick={() => repondre("fort")}
                    className="rounded-2xl border border-trait bg-carte px-5 py-4 text-left transition-colors hover:bg-carte-haute"
                  >
                    C&apos;est encore fort
                  </button>
                </div>
              </div>
            )}

            {etape === "fin" && (
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-3">
                  <h2 className="text-2xl font-semibold tracking-tight">
                    {texteFin.titre}
                  </h2>
                  <p className="text-lg text-texte-doux">{texteFin.corps}</p>
                </div>

                <div className="flex flex-col gap-3">
                  {resultat === "fort" ? (
                    <>
                      <button
                        type="button"
                        onClick={relancer}
                        className="rounded-2xl bg-accent px-5 py-4 text-center font-semibold text-accent-encre"
                      >
                        Encore quatre minutes
                      </button>
                      <Link
                        href="/urgence"
                        onClick={fermer}
                        className="rounded-2xl border border-urgence/50 px-5 py-4 text-center text-urgence transition-colors hover:bg-urgence/10"
                      >
                        Parler à quelqu&apos;un maintenant
                      </Link>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={fermer}
                        className="rounded-2xl bg-accent px-5 py-4 text-center font-semibold text-accent-encre"
                      >
                        Fermer
                      </button>
                      <button
                        type="button"
                        onClick={relancer}
                        className="rounded-2xl border border-accent/50 px-5 py-4 text-center font-medium text-accent transition-colors hover:bg-accent/10"
                      >
                        Encore quatre minutes
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
