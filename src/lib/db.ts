/**
 * Base de données locale de « Tu en vaux la peine ».
 *
 * Dexie/IndexedDB : le sas doit répondre en quelques millisecondes, même sans
 * réseau et même sans compte. On n'y stocke que des contenus, des buts, des
 * micro-étapes et des passages de sas — jamais de série de jours, de score ni
 * de quoi que ce soit qui puisse être remis à zéro.
 */

import Dexie, { type EntityTable } from "dexie";

export type CardKind =
  | "voice"
  | "photo"
  | "challenge"
  | "nonsense"
  | "goal_step"
  | "prompt";

export type Card = {
  id: string;
  kind: CardKind;
  title: string;
  body: string;
  /** Audio ou photo gardé sur l'appareil, sous forme de data URL. */
  mediaDataUrl: string | null;
  /** Effet de voix appliqué à l'enregistrement, s'il y en a un. */
  voiceEffect: string | null;
  isActive: boolean;
  createdAt: Date;
};

export type Goal = {
  id: string;
  horizonLabel: string;
  title: string;
  createdAt: Date;
};

export type MicroStep = {
  id: string;
  goalId: string;
  title: string;
  completedAt: Date | null;
  createdAt: Date;
};

export type SasSession = {
  id: string;
  durationSeconds: number;
  cardId: string | null;
  note: string | null;
  createdAt: Date;
};

export const LIBELLES_KINDS: Record<CardKind, string> = {
  voice: "ta voix",
  photo: "photo repère",
  challenge: "défi hors zone",
  nonsense: "niaiserie",
  goal_step: "micro-étape",
  prompt: "repère",
};

/**
 * Cartes livrées avec l'application.
 *
 * Elles sont insérées une seule fois, uniquement si la banque locale est vide.
 * Aucune n'est obligatoire : chacune propose un geste de quelques minutes.
 */
type CarteDeDepart = Pick<Card, "id" | "kind" | "title" | "body">;

const CARTES_DEPART: CarteDeDepart[] = [
  {
    id: "souffle-4-6",
    kind: "prompt",
    title: "Respire 4-6",
    body: "Inspire 4 secondes par le nez, expire 6 par la bouche. Suis le cercle, sans forcer.",
  },
  {
    id: "souffle-soupir",
    kind: "prompt",
    title: "Deux gros soupirs",
    body: "Deux grandes respirations par la bouche, comme si tu soufflais sur une soupe trop chaude.",
  },
  {
    id: "corps-sortir",
    kind: "challenge",
    title: "Sors 90 secondes",
    body: "Change de pièce, sors, marche jusqu'au bout de la rue. Laisse ton téléphone dans ta poche.",
  },
  {
    id: "corps-eau-froide",
    kind: "prompt",
    title: "Eau froide",
    body: "Un grand verre d'eau. Passe de l'eau froide sur tes poignets, puis sur ton visage.",
  },
  {
    id: "corps-sauts",
    kind: "challenge",
    title: "Trente petits sauts",
    body: "Trente sauts sur place. C'est niaiseux, et ça marche : ton corps change de sujet.",
  },
  {
    id: "niaiserie-jaune",
    kind: "nonsense",
    title: "Chasse au jaune",
    body: "Trouve cinq objets jaunes dans la pièce. Ton cerveau lâche le rush pour faire ce travail-là.",
  },
  {
    id: "niaiserie-chanson",
    kind: "nonsense",
    title: "Chanson quétaine",
    body: "Chante le refrain le plus quétaine que tu connais, à voix haute, le plus faux possible.",
  },
  {
    id: "niaiserie-animaux",
    kind: "nonsense",
    title: "Cinq animaux",
    body: "Nomme cinq animaux qui commencent par la même lettre. Aucune importance si c'est ridicule.",
  },
  {
    id: "photo-repere",
    kind: "photo",
    title: "Ta photo repère",
    body: "Ouvre ta photo joyeuse et regarde-la 20 secondes. Celle où tu ris vraiment.",
  },
  {
    id: "texte-commande",
    kind: "prompt",
    title: "Ton texte-commande",
    body: "Relis la phrase que tu t'es laissée pour exactement ce moment-ci.",
  },
  {
    id: "voix-message",
    kind: "voice",
    title: "Ta propre voix",
    body: "Écoute le message que tu t'es enregistré. C'est toi qui parles, et tu sais pourquoi.",
  },
  {
    id: "repere-trois-mots",
    kind: "prompt",
    title: "Trois mots",
    body: "Dis à voix haute trois mots qui décrivent ce que tu veux garder aujourd'hui.",
  },
  {
    id: "defi-hors-zone",
    kind: "challenge",
    title: "Défi hors zone",
    body: "Va dans un endroit où tu n'achètes rien et où personne ne t'attend. Reste-y deux minutes.",
  },
  {
    id: "micro-etape",
    kind: "goal_step",
    title: "Une micro-étape",
    body: "Fais la plus petite étape de ton but. Deux minutes maximum, pas plus.",
  },
];

class BaseLocale extends Dexie {
  cards!: EntityTable<Card, "id">;
  goals!: EntityTable<Goal, "id">;
  microSteps!: EntityTable<MicroStep, "id">;
  sasSessions!: EntityTable<SasSession, "id">;

  constructor() {
    super("tu-en-vaux-la-peine");

    // `isActive` et `completedAt` ne sont pas indexés : IndexedDB refuse les
    // booléens et les valeurs nulles comme clés d'index. On filtre en mémoire,
    // ce qui est instantané à l'échelle d'une banque personnelle.
    this.version(1).stores({
      cards: "id, kind, createdAt",
      goals: "id, createdAt",
      microSteps: "id, goalId, createdAt",
      sasSessions: "id, createdAt",
    });
  }
}

export const db = new BaseLocale();

function versCarte(carte: CarteDeDepart, createdAt: Date): Card {
  return {
    ...carte,
    mediaDataUrl: null,
    voiceEffect: null,
    isActive: true,
    createdAt,
  };
}

/**
 * Remplit la banque locale avec les cartes de départ si elle est vide.
 *
 * La transaction évite les doublons quand deux écrans (ou deux onglets)
 * initialisent en même temps. Rien n'est jamais supprimé ni réinitialisé :
 * si la personne a déjà des cartes, on ne touche à rien.
 */
export async function seedDefaultCards(): Promise<void> {
  await db.transaction("rw", db.cards, async () => {
    const dejaPresentes = await db.cards.count();
    if (dejaPresentes > 0) return;

    const maintenant = new Date();
    await db.cards.bulkAdd(
      CARTES_DEPART.map((carte) => versCarte(carte, maintenant)),
    );
  });
}

function pigerParmi(cartes: Card[], precedenteId?: string): Card | null {
  if (cartes.length === 0) return null;

  const autres = precedenteId
    ? cartes.filter((carte) => carte.id !== precedenteId)
    : cartes;
  const reservoir = autres.length > 0 ? autres : cartes;

  return reservoir[Math.floor(Math.random() * reservoir.length)] ?? null;
}

/**
 * Pige une carte active au hasard dans la base locale.
 *
 * S'il existe d'autres cartes, on évite de répéter immédiatement celle qui
 * vient d'être vue. Aucun historique n'est conservé : ce n'est pas un compteur.
 */
export async function pigerCarteActive(
  precedenteId?: string,
): Promise<Card | null> {
  const cartes = await db.cards.toArray();
  return pigerParmi(
    cartes.filter((carte) => carte.isActive),
    precedenteId,
  );
}

/**
 * Pige dans les cartes livrées avec l'application.
 *
 * Sert de filet de sécurité si IndexedDB est indisponible (navigation privée,
 * stockage bloqué) : le sas doit toujours pouvoir proposer quelque chose.
 */
export function pigerCarteSecours(precedenteId?: string): Card | null {
  const maintenant = new Date();
  return pigerParmi(
    CARTES_DEPART.map((carte) => versCarte(carte, maintenant)),
    precedenteId,
  );
}
