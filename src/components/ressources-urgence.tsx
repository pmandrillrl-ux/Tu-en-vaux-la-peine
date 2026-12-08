const RESSOURCES = [
  {
    numero: "911",
    lien: "tel:911",
    titre: "Urgence immédiate",
    detail:
      "Danger pour toi ou pour quelqu'un, surdose, détresse aiguë. C'est toujours correct d'appeler.",
  },
  {
    numero: "811",
    lien: "tel:811",
    titre: "Info-Santé / Info-Social",
    detail:
      "Option 2 pour parler à un intervenant psychosocial. 24/7, gratuit et confidentiel.",
  },
  {
    numero: "1 866 277-3553",
    lien: "tel:18662773553",
    titre: "Prévention du suicide — 1 866 APPELLE",
    detail:
      "Si tu penses à en finir, maintenant ou bientôt. 24/7, sans jugement.",
  },
  {
    numero: "1 800 265-2626",
    lien: "tel:18002652626",
    titre: "Drogue : aide et référence",
    detail:
      "Écoute et référence en dépendance. Option 2 : quelqu'un reste en ligne avec toi pendant une consommation à risque de surdose.",
  },
  {
    numero: "1 800 463-5060",
    lien: "tel:18004635060",
    titre: "Centre antipoison du Québec",
    detail: "Produit avalé, mélange douteux, intoxication. 24/7.",
  },
];

export default function RessourcesUrgence() {
  return (
    <div className="flex flex-col gap-3">
      {RESSOURCES.map((ressource) => (
        <a
          key={ressource.lien}
          href={ressource.lien}
          className="flex items-start gap-4 rounded-2xl border border-trait bg-carte px-4 py-4 transition-colors hover:bg-carte-haute"
        >
          <span className="w-[4.5rem] shrink-0 text-sm font-bold tabular-nums leading-6 text-accent">
            {ressource.numero}
          </span>
          <span className="flex flex-col gap-1">
            <span className="text-sm font-medium leading-6">
              {ressource.titre}
            </span>
            <span className="text-xs text-texte-doux">{ressource.detail}</span>
          </span>
        </a>
      ))}

      <div className="mt-2 rounded-2xl border border-accent/30 bg-accent/5 p-4">
        <h3 className="text-sm font-semibold">Naloxone gratuite</h3>
        <p className="mt-2 text-xs leading-relaxed text-texte-doux">
          Au Québec, la naloxone est gratuite et sans ordonnance dans toutes les
          pharmacies, pour les personnes de 14 ans et plus, et dans certains
          organismes communautaires. Demande-la au comptoir : c&apos;est un
          antidote aux surdoses d&apos;opioïdes, à utiliser en attendant les
          secours.
        </p>
      </div>
    </div>
  );
}
