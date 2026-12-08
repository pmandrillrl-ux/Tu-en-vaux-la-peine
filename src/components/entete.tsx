import Link from "next/link";

export default function Entete({
  titre = "Tu en vaux la peine",
  sousTitre = "Zéro jugement · Une minute à la fois",
  accesUrgence = true,
}: {
  titre?: string;
  sousTitre?: string;
  accesUrgence?: boolean;
}) {
  return (
    <header className="flex items-start justify-between gap-4 pt-8">
      <div className="min-w-0">
        <p className="text-xl font-bold tracking-tight">{titre}</p>
        <p className="mt-1 text-xs text-texte-doux">{sousTitre}</p>
      </div>

      {accesUrgence && (
        <Link
          href="/urgence"
          className="shrink-0 rounded-full border border-urgence/50 px-3.5 py-2 text-[11px] font-medium text-urgence transition-colors hover:bg-urgence/10"
        >
          Urgence / Aide
        </Link>
      )}
    </header>
  );
}
