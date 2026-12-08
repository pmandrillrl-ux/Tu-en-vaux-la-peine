import Link from "next/link";
import RessourcesUrgence from "@/components/ressources-urgence";

export const metadata = {
  title: "Urgence / Aide — Tu en vaux la peine",
};

export default function Urgence() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col px-5 pt-8">
      <Link
        href="/"
        className="text-sm text-texte-doux underline underline-offset-4"
      >
        ← Retour au sas
      </Link>

      <h1 className="mt-6 text-2xl font-bold tracking-tight">Urgence / Aide</h1>
      <p className="mt-2 text-sm leading-relaxed text-texte-doux">
        Le sas aide à traverser une vague. Il ne remplace pas une personne. Ces
        lignes sont gratuites, confidentielles et ouvertes 24 heures sur 24.
      </p>

      <div className="py-6">
        <RessourcesUrgence />
      </div>
    </main>
  );
}
