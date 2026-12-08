/**
 * Contenus piochés par le sas.
 *
 * Ces cartes servent de repli tant que les contenus personnels de la personne
 * (voix, photos repères, textes-commandes, défis, micro-étapes) ne sont pas lus
 * dans Supabase. La forme est volontairement la même : le sas n'aura qu'à
 * changer sa source, pas son affichage.
 */

export type CategorieCarte =
  | "souffle"
  | "corps"
  | "niaiserie"
  | "voix"
  | "photo"
  | "texte"
  | "defi"
  | "micro-etape";

export type Carte = {
  id: string;
  categorie: CategorieCarte;
  titre: string;
  consigne: string;
};

export const LIBELLES_CATEGORIES: Record<CategorieCarte, string> = {
  souffle: "souffle",
  corps: "corps",
  niaiserie: "niaiserie",
  voix: "ta voix",
  photo: "photo repère",
  texte: "texte-commande",
  defi: "défi hors zone",
  "micro-etape": "micro-étape",
};

export const CARTES: Carte[] = [
  {
    id: "souffle-4-6",
    categorie: "souffle",
    titre: "Respire 4-6",
    consigne:
      "Inspire 4 secondes par le nez, expire 6 par la bouche. Suis le cercle, sans forcer.",
  },
  {
    id: "souffle-soupir",
    categorie: "souffle",
    titre: "Deux gros soupirs",
    consigne:
      "Deux grandes respirations par la bouche, comme si tu soufflais sur une soupe trop chaude.",
  },
  {
    id: "corps-sortir",
    categorie: "corps",
    titre: "Sors 90 secondes",
    consigne:
      "Change de pièce, sors, marche jusqu'au bout de la rue. Laisse ton téléphone dans ta poche.",
  },
  {
    id: "corps-eau-froide",
    categorie: "corps",
    titre: "Eau froide",
    consigne:
      "Un grand verre d'eau. Passe de l'eau froide sur tes poignets, puis sur ton visage.",
  },
  {
    id: "corps-sauts",
    categorie: "corps",
    titre: "Trente petits sauts",
    consigne:
      "Trente sauts sur place. C'est niaiseux, et ça marche : ton corps change de sujet.",
  },
  {
    id: "niaiserie-jaune",
    categorie: "niaiserie",
    titre: "Chasse au jaune",
    consigne:
      "Trouve cinq objets jaunes dans la pièce. Ton cerveau lâche le rush pour faire ce travail-là.",
  },
  {
    id: "niaiserie-chanson",
    categorie: "niaiserie",
    titre: "Chanson quétaine",
    consigne:
      "Chante le refrain le plus quétaine que tu connais, à voix haute, le plus faux possible.",
  },
  {
    id: "niaiserie-animaux",
    categorie: "niaiserie",
    titre: "Cinq animaux",
    consigne:
      "Nomme cinq animaux qui commencent par la même lettre. Aucune importance si c'est ridicule.",
  },
  {
    id: "photo-repere",
    categorie: "photo",
    titre: "Ta photo repère",
    consigne:
      "Ouvre ta photo joyeuse et regarde-la 20 secondes. Celle où tu ris vraiment.",
  },
  {
    id: "texte-commande",
    categorie: "texte",
    titre: "Ton texte-commande",
    consigne:
      "Relis la phrase que tu t'es laissée pour exactement ce moment-ci.",
  },
  {
    id: "defi-hors-zone",
    categorie: "defi",
    titre: "Défi hors zone",
    consigne:
      "Va dans un endroit où tu n'achètes rien et où personne ne t'attend. Reste-y deux minutes.",
  },
  {
    id: "micro-etape",
    categorie: "micro-etape",
    titre: "Une micro-étape",
    consigne:
      "Fais la plus petite étape de ton but. Deux minutes maximum, pas plus.",
  },
];

export function pigerCarte(reservoir: Carte[], precedente?: string): Carte {
  const source = reservoir.length > 0 ? reservoir : CARTES;
  const possibles = source.filter((carte) => carte.id !== precedente);
  return (
    possibles[Math.floor(Math.random() * possibles.length)] ??
    source[0] ??
    CARTES[0]
  );
}
