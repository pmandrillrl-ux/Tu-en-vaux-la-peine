"use client";

import { useActionState, useState } from "react";
import {
  connexion,
  inscription,
  type EtatFormulaire,
} from "@/app/actions/auth";

const CHAMP =
  "w-full rounded-2xl border border-trait bg-carte px-4 py-3 text-texte placeholder:text-texte-doux/70 focus:border-accent/60 focus:outline-none";

export default function Formulaire({
  configure,
}: {
  configure: boolean;
}) {
  const [mode, setMode] = useState<"connexion" | "inscription">("connexion");

  const [etatConnexion, actionConnexion, attenteConnexion] = useActionState<
    EtatFormulaire,
    FormData
  >(connexion, undefined);

  const [etatInscription, actionInscription, attenteInscription] =
    useActionState<EtatFormulaire, FormData>(inscription, undefined);

  const estConnexion = mode === "connexion";
  const etat = estConnexion ? etatConnexion : etatInscription;
  const action = estConnexion ? actionConnexion : actionInscription;
  const attente = estConnexion ? attenteConnexion : attenteInscription;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-1 rounded-2xl border border-trait bg-carte p-1 text-sm">
        <button
          type="button"
          onClick={() => setMode("connexion")}
          aria-pressed={estConnexion}
          className={`flex-1 rounded-xl px-3 py-2 transition-colors ${
            estConnexion
              ? "bg-accent text-accent-encre font-medium"
              : "text-texte-doux"
          }`}
        >
          Se connecter
        </button>
        <button
          type="button"
          onClick={() => setMode("inscription")}
          aria-pressed={!estConnexion}
          className={`flex-1 rounded-xl px-3 py-2 transition-colors ${
            !estConnexion
              ? "bg-accent text-accent-encre font-medium"
              : "text-texte-doux"
          }`}
        >
          Créer un compte
        </button>
      </div>

      <form action={action} className="flex flex-col gap-4">
        <label className="flex flex-col gap-2 text-sm">
          <span className="text-texte-doux">Courriel</span>
          <input
            className={CHAMP}
            type="email"
            name="courriel"
            autoComplete="email"
            required
            placeholder="toi@exemple.ca"
          />
        </label>

        <label className="flex flex-col gap-2 text-sm">
          <span className="text-texte-doux">Mot de passe</span>
          <input
            className={CHAMP}
            type="password"
            name="motDePasse"
            autoComplete={estConnexion ? "current-password" : "new-password"}
            required
            minLength={8}
            placeholder="8 caractères minimum"
          />
        </label>

        {etat?.erreur && (
          <p role="alert" className="text-sm text-red-300">
            {etat.erreur}
          </p>
        )}
        {etat?.message && (
          <p role="status" className="text-sm text-accent">
            {etat.message}
          </p>
        )}

        <button
          type="submit"
          disabled={!configure || attente}
          className="rounded-2xl bg-accent px-5 py-4 font-semibold text-accent-encre disabled:opacity-40"
        >
          {attente
            ? "Un instant…"
            : estConnexion
              ? "Se connecter"
              : "Créer mon compte"}
        </button>

        {!configure && (
          <p className="text-sm text-texte-doux">
            Supabase n&apos;est pas encore configuré sur ce serveur. Les clés
            manquent côté environnement.
          </p>
        )}
      </form>

      <p className="text-sm text-texte-doux">
        Ton courriel sert uniquement à retrouver tes contenus. Rien n&apos;est
        partagé, rien n&apos;est vendu.
      </p>
    </div>
  );
}
