"use client";

import dynamic from "next/dynamic";

/**
 * Konva manipule `window` et un canvas dès l'import : le studio doit donc
 * être chargé uniquement dans le navigateur, jamais pendant le rendu serveur.
 */
const PhotoStudio = dynamic(() => import("@/components/PhotoStudio"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[calc(100dvh-7rem)] items-center justify-center text-sm text-texte-doux">
      Chargement du studio…
    </div>
  ),
});

export default function PhotoStudioLoader() {
  return <PhotoStudio />;
}
