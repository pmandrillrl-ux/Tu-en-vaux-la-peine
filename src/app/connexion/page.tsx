import Link from "next/link";
import { redirect } from "next/navigation";
import { utilisateurCourant } from "@/lib/session";
import { supabaseEstConfigure } from "@/lib/supabase/client";
import Formulaire from "./formulaire";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Se connecter — Tu en vaux la peine",
};

export default async function Connexion() {
  const utilisateur = await utilisateurCourant();
  if (utilisateur) redirect("/");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-12">
      <Link
        href="/"
        className="mb-8 text-sm text-texte-doux underline underline-offset-4"
      >
        Retour au sas
      </Link>

      <h1 className="text-3xl font-semibold tracking-tight">
        Tes affaires, à toi.
      </h1>
      <p className="mt-3 mb-8 text-texte-doux">
        Un compte sert seulement à garder tes photos repères, tes
        textes-commandes et tes micro-étapes disponibles quand tu en as besoin.
      </p>

      <Formulaire configure={supabaseEstConfigure()} />
    </main>
  );
}
