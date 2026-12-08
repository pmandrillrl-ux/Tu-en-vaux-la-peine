import { creerClientServeur } from "@/lib/supabase/serveur";
import type { Carte } from "@/lib/cartes";

type LigneContenu = {
  id: string;
  type: "voix" | "photo" | "texte" | "defi";
  titre: string;
  corps: string | null;
};

type LigneMicroEtape = {
  id: string;
  titre: string;
};

type MicroEtape = {
  id: string;
  titre: string;
  faite_le: string | null;
  ordre: number;
};

export type But = {
  id: string;
  titre: string;
  pourquoi: string | null;
  micro_etapes: MicroEtape[];
};

export type Contenu = {
  id: string;
  type: "voix" | "photo" | "texte" | "defi";
  titre: string;
  corps: string | null;
};

/**
 * Cartes tirées des contenus de la personne connectée.
 *
 * Toute erreur renvoie une liste vide : le sas retombe alors sur ses cartes
 * génériques, et personne ne se retrouve devant un écran cassé en pleine crise.
 */
export async function chargerCartes(): Promise<Carte[]> {
  const supabase = await creerClientServeur();
  if (!supabase) return [];

  try {
    const [contenus, etapes] = await Promise.all([
      supabase
        .from("contenus")
        .select("id, type, titre, corps")
        .limit(50)
        .returns<LigneContenu[]>(),
      supabase
        .from("micro_etapes")
        .select("id, titre")
        .is("faite_le", null)
        .limit(20)
        .returns<LigneMicroEtape[]>(),
    ]);

    if (contenus.error && etapes.error) return [];

    const cartes: Carte[] = [];

    for (const contenu of contenus.data ?? []) {
      switch (contenu.type) {
        case "voix":
          cartes.push({
            id: `contenu-${contenu.id}`,
            categorie: "voix",
            titre: contenu.titre,
            consigne:
              contenu.corps ??
              "Écoute ce que tu t'es laissé. Ta propre voix, c'est la meilleure preuve.",
          });
          break;
        case "photo":
          cartes.push({
            id: `contenu-${contenu.id}`,
            categorie: "photo",
            titre: contenu.titre,
            consigne:
              contenu.corps ?? "Ouvre ta photo repère et regarde-la 20 secondes.",
          });
          break;
        case "texte":
          cartes.push({
            id: `contenu-${contenu.id}`,
            categorie: "texte",
            titre: contenu.titre,
            consigne: contenu.corps ?? contenu.titre,
          });
          break;
        case "defi":
          cartes.push({
            id: `contenu-${contenu.id}`,
            categorie: "defi",
            titre: contenu.titre,
            consigne:
              contenu.corps ??
              "Va dans un endroit où tu n'achètes rien et où personne ne t'attend.",
          });
          break;
      }
    }

    for (const etape of etapes.data ?? []) {
      cartes.push({
        id: `etape-${etape.id}`,
        categorie: "micro-etape",
        titre: etape.titre,
        consigne: `Fais juste ça, deux minutes maximum : ${etape.titre}`,
      });
    }

    return cartes;
  } catch {
    return [];
  }
}

/** Buts non archivés, avec leurs micro-étapes dans l'ordre. */
export async function chargerButs(): Promise<But[]> {
  const supabase = await creerClientServeur();
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from("buts")
      .select("id, titre, pourquoi, micro_etapes(id, titre, faite_le, ordre)")
      .eq("archive", false)
      .order("cree_le", { ascending: true })
      .returns<But[]>();

    if (error || !data) return [];

    return data.map((but) => ({
      ...but,
      micro_etapes: [...(but.micro_etapes ?? [])].sort(
        (a, b) => a.ordre - b.ordre,
      ),
    }));
  } catch {
    return [];
  }
}

/** Banque de contenus personnels (voix, photos, textes, défis). */
export async function chargerContenus(): Promise<Contenu[]> {
  const supabase = await creerClientServeur();
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from("contenus")
      .select("id, type, titre, corps")
      .order("cree_le", { ascending: false })
      .limit(100)
      .returns<Contenu[]>();

    if (error || !data) return [];
    return data;
  } catch {
    return [];
  }
}
