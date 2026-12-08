/**
 * Projets du studio photo.
 *
 * Base IndexedDB séparée de la banque du sas : un projet de studio contient
 * une scène complète et un aperçu binaire, alors que le sas ne manipule que
 * des cartes légères. Les deux bases peuvent évoluer sans se migrer ensemble.
 */

import Dexie, { type EntityTable } from "dexie";

export interface StudioProject {
  id?: number;
  title: string;
  /** Scène sérialisée (version, fond, calques) : voir `StudioScene`. */
  sceneJson: string;
  /** Aperçu PNG/JPEG de la scène, pour la liste des projets. */
  previewBlob: Blob;
  updatedAt: Date;
}

const studioDb = new Dexie("TuEnVauxLaPeineStudioDB") as Dexie & {
  projects: EntityTable<StudioProject, "id">;
};

studioDb.version(1).stores({
  projects: "++id, title, updatedAt",
});

export { studioDb };

export async function saveStudioProject(
  project: StudioProject,
): Promise<number> {
  const enregistrement: StudioProject = {
    ...project,
    updatedAt: new Date(),
  };

  const id = enregistrement.id;
  if (id != null) {
    await studioDb.projects.put(enregistrement);
    return id;
  }

  const nouvelId = await studioDb.projects.add(enregistrement);
  if (nouvelId == null) {
    throw new Error("IndexedDB n'a pas attribué d'identifiant au projet.");
  }
  return nouvelId;
}

export function listStudioProjects(): Promise<StudioProject[]> {
  return studioDb.projects.orderBy("updatedAt").reverse().toArray();
}

export function getStudioProject(
  id: number,
): Promise<StudioProject | undefined> {
  return studioDb.projects.get(id);
}

export async function deleteStudioProject(id: number): Promise<void> {
  await studioDb.projects.delete(id);
}
