"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

function IconeSas() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5 13 13l-4.5 2.5L11 11l4.5-2.5Z" />
    </svg>
  );
}

function IconeButs() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.4" />
    </svg>
  );
}

function IconeBanque() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="6" width="18" height="12" rx="2.5" />
      <path d="M3 10.5h18" />
      <path d="M6.5 14.5h4" />
    </svg>
  );
}

function IconeProfil() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="3.4" />
      <path d="M5 20c1.4-3.4 3.9-5 7-5s5.6 1.6 7 5" />
    </svg>
  );
}

const LIENS: { href: string; libelle: string; icone: ReactNode }[] = [
  { href: "/", libelle: "Sas", icone: <IconeSas /> },
  { href: "/buts", libelle: "Mes Buts", icone: <IconeButs /> },
  { href: "/banque", libelle: "Ma Banque", icone: <IconeBanque /> },
  { href: "/profil", libelle: "Profil", icone: <IconeProfil /> },
];

export default function NavMobile() {
  const chemin = usePathname();

  if (chemin === "/connexion") return null;

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-trait bg-fond/95 backdrop-blur"
    >
      <div className="mx-auto grid w-full max-w-md grid-cols-4 px-2 pt-1">
        {LIENS.map((lien) => {
          const actif = chemin === lien.href;
          return (
            <Link
              key={lien.href}
              href={lien.href}
              aria-current={actif ? "page" : undefined}
              className={`flex flex-col items-center gap-1 rounded-xl px-2 py-2 text-[11px] transition-colors ${
                actif
                  ? "text-accent"
                  : "text-texte-doux hover:text-texte"
              }`}
            >
              {lien.icone}
              <span>{lien.libelle}</span>
            </Link>
          );
        })}
      </div>
      <p className="px-4 pt-1 pb-[max(10px,env(safe-area-inset-bottom))] text-center text-[10px] leading-tight text-texte-doux/50">
        Outil d&apos;accompagnement immédiat · Ne remplace pas un suivi médical.
      </p>
    </nav>
  );
}
