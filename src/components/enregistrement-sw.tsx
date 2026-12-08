"use client";

import { useEffect } from "react";

/**
 * Active le cache hors ligne en production seulement.
 *
 * En développement, un service worker masquerait les changements à chaud et
 * servirait des fichiers périmés : on ne l'enregistre donc jamais sous
 * `next dev`.
 */
export default function EnregistrementServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const enregistrer = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Cache hors ligne indisponible : l'application reste utilisable en
        // ligne, sans écran cassé.
      });
    };

    if (document.readyState === "complete") {
      enregistrer();
      return;
    }

    window.addEventListener("load", enregistrer, { once: true });
    return () => window.removeEventListener("load", enregistrer);
  }, []);

  return null;
}
