import Entete from "@/components/entete";
import Sas from "@/components/sas";

export default function Accueil() {
  return (
    <main className="mx-auto flex min-h-[calc(100dvh-7rem)] w-full max-w-md flex-col px-5">
      <Entete />

      <section className="flex flex-1 flex-col items-center justify-center gap-9 py-10">
        <p className="text-center text-sm leading-relaxed text-texte-doux">
          La vague monte ?
          <br />
          Entre dans les 4 minutes.
        </p>

        <Sas />

        <p className="text-center text-xs leading-relaxed text-texte-doux/80">
          Même si tu as rechuté, tu as toujours ta place ici.
          <br />
          Aucun compteur remis à zéro.
        </p>
      </section>
    </main>
  );
}
