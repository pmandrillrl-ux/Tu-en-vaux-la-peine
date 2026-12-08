/**
 * Détourage du sujet principal.
 *
 * Le moteur tourne entièrement dans le navigateur (ONNX Runtime Web) : aucune
 * photo n'est envoyée à un serveur. Le premier appel télécharge le modèle
 * (~40 à 80 Mo) et le met en cache par le navigateur.
 *
 * Pour un fonctionnement hors ligne dès le premier usage, héberge les fichiers
 * du modèle soi-même et renseigne
 * `NEXT_PUBLIC_BG_REMOVAL_PUBLIC_PATH` (voir README).
 */

import { removeBackground } from "@imgly/background-removal";

export type RemoveBackgroundOptions = {
  /** Progression du téléchargement du modèle, de 0 à 1. */
  onProgress?: (ratio: number) => void;
};

const CHEMIN_PUBLIC = process.env.NEXT_PUBLIC_BG_REMOVAL_PUBLIC_PATH;

function cheminPublic(): string | undefined {
  if (!CHEMIN_PUBLIC) return undefined;
  return CHEMIN_PUBLIC.endsWith("/") ? CHEMIN_PUBLIC : `${CHEMIN_PUBLIC}/`;
}

/**
 * Renvoie un PNG avec le fond retiré.
 *
 * `input` peut être un Blob (photo importée) ou une URL/data URL. En cas
 * d'échec (modèle inaccessible, mémoire insuffisante), la promesse est
 * rejetée : l'appelant garde l'image d'origine intacte.
 */
export async function isolateSubjectBlob(
  input: Blob | string,
  options: RemoveBackgroundOptions = {},
): Promise<Blob> {
  const { onProgress } = options;
  const publicPath = cheminPublic();

  return removeBackground(input, {
    output: {
      format: "image/png",
      quality: 1,
    },
    ...(publicPath ? { publicPath } : {}),
    ...(onProgress
      ? {
          progress: (_cle: string, courant: number, total: number) => {
            if (total > 0) {
              onProgress(Math.min(1, Math.max(0, courant / total)));
            }
          },
        }
      : {}),
  });
}
