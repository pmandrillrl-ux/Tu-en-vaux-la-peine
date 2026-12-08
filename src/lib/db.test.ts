import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import {
  db,
  pigerCarteActive,
  pigerCarteSecours,
  seedDefaultCards,
  type Card,
} from "./db";

function carte(id: string, active = true): Card {
  return {
    id,
    kind: "prompt",
    title: `Carte ${id}`,
    body: "Un geste simple pour traverser le rush.",
    mediaDataUrl: null,
    voiceEffect: null,
    isActive: active,
    createdAt: new Date(),
  };
}

beforeEach(async () => {
  await Promise.all([
    db.cards.clear(),
    db.goals.clear(),
    db.microSteps.clear(),
    db.sasSessions.clear(),
  ]);
});

describe("seedDefaultCards", () => {
  it("remplit une banque vide avec des cartes actives de tous les types", async () => {
    await seedDefaultCards();

    const cartes = await db.cards.toArray();
    expect(cartes.length).toBeGreaterThan(0);
    expect(cartes.every((c) => c.isActive)).toBe(true);

    const types = new Set(cartes.map((c) => c.kind));
    for (const type of [
      "voice",
      "photo",
      "challenge",
      "nonsense",
      "goal_step",
      "prompt",
    ] as const) {
      expect(types.has(type)).toBe(true);
    }
  });

  it("ne crée aucun compteur ni passage de sas", async () => {
    await seedDefaultCards();

    expect(await db.sasSessions.count()).toBe(0);
    expect(await db.goals.count()).toBe(0);
    expect(await db.microSteps.count()).toBe(0);
  });

  it("ne duplique rien quand la banque contient déjà des cartes", async () => {
    await seedDefaultCards();
    const avant = await db.cards.count();

    await seedDefaultCards();

    expect(await db.cards.count()).toBe(avant);
  });

  it("ne remplace pas une carte personnelle déjà présente", async () => {
    await db.cards.add(carte("perso-1"));

    await seedDefaultCards();

    expect(await db.cards.count()).toBe(1);
    expect(await db.cards.get("perso-1")).toBeTruthy();
  });
});

describe("pigerCarteActive", () => {
  it("ne renvoie que des cartes actives", async () => {
    await db.cards.bulkAdd([carte("active"), carte("endormie", false)]);

    for (let essai = 0; essai < 20; essai += 1) {
      const tiree = await pigerCarteActive();
      expect(tiree?.id).toBe("active");
    }
  });

  it("évite la carte précédente quand d'autres existent", async () => {
    await db.cards.bulkAdd([carte("a"), carte("b"), carte("c")]);

    for (let essai = 0; essai < 30; essai += 1) {
      const tiree = await pigerCarteActive("a");
      expect(tiree).not.toBeNull();
      expect(tiree?.id).not.toBe("a");
    }
  });

  it("renvoie la seule carte disponible même si c'est la précédente", async () => {
    await db.cards.add(carte("seule"));

    const tiree = await pigerCarteActive("seule");

    expect(tiree?.id).toBe("seule");
  });

  it("renvoie null quand toutes les cartes sont inactives", async () => {
    await db.cards.bulkAdd([carte("a", false), carte("b", false)]);

    expect(await pigerCarteActive()).toBeNull();
  });

  it("renvoie null quand la banque est vide", async () => {
    expect(await pigerCarteActive()).toBeNull();
  });
});

describe("pigerCarteSecours", () => {
  it("propose toujours une carte, même sans IndexedDB", () => {
    expect(pigerCarteSecours()).not.toBeNull();
  });

  it("évite la carte précédente quand d'autres existent", () => {
    for (let essai = 0; essai < 30; essai += 1) {
      const tiree = pigerCarteSecours("souffle-4-6");
      expect(tiree).not.toBeNull();
      expect(tiree?.id).not.toBe("souffle-4-6");
    }
  });
});
