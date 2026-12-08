import type { Metadata, Viewport } from "next";
import EnregistrementServiceWorker from "@/components/enregistrement-sw";
import NavMobile from "@/components/nav-mobile";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tu en vaux la peine",
  description:
    "Accompagnement anti-rush : un sas de quatre minutes, des niaiseries pour casser la boucle et des buts découpés en micro-étapes. Sans jugement, sans compteur punitif.",
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr-CA">
      <body>
        <div className="min-h-dvh pb-28">{children}</div>
        <NavMobile />
        <EnregistrementServiceWorker />
      </body>
    </html>
  );
}
