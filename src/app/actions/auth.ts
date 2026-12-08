"use server";

import { redirect } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/serveur";

export type EtatFormulaire = { erreur?: string; message?: string } | undefined;

export async function connexion(
  _etat: EtatFormulaire,
  donnees: FormData,
): Promise<EtatFormulaire> {
  const courriel = String(donnees.get("courriel") ?? "").trim();
  const motDePasse = String(donnees.get("motDePasse") ?? "");

  if (!courriel || !motDePasse) {
    return { erreur: "Il manque le courriel ou le mot de passe." };
  }

  const supabase = await creerClientServeur();
  if (!supabase) {
    return { erreur: "Supabase n'est pas configuré sur ce serveur." };
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: courriel,
    password: motDePasse,
  });

  if (error) {
    return { erreur: "Courriel ou mot de passe invalide." };
  }

  redirect("/");
}

export async function inscription(
  _etat: EtatFormulaire,
  donnees: FormData,
): Promise<EtatFormulaire> {
  const courriel = String(donnees.get("courriel") ?? "").trim();
  const motDePasse = String(donnees.get("motDePasse") ?? "");

  if (!courriel || !motDePasse) {
    return { erreur: "Il manque le courriel ou le mot de passe." };
  }

  if (motDePasse.length < 8) {
    return { erreur: "Huit caractères minimum, pour ton mot de passe." };
  }

  const supabase = await creerClientServeur();
  if (!supabase) {
    return { erreur: "Supabase n'est pas configuré sur ce serveur." };
  }

  const { data, error } = await supabase.auth.signUp({
    email: courriel,
    password: motDePasse,
  });

  if (error) {
    return { erreur: "Ce compte n'a pas pu être créé. Réessaie ou connecte-toi." };
  }

  // Confirmation par courriel activée : pas encore de session.
  if (!data.session) {
    return {
      message:
        "Compte créé. Vérifie ta boîte courriel pour confirmer, puis reviens te connecter.",
    };
  }

  redirect("/");
}

export async function deconnexion() {
  const supabase = await creerClientServeur();
  await supabase?.auth.signOut();
  redirect("/");
}
