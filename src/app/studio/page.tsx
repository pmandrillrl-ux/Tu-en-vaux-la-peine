import type { Metadata } from "next";
import PhotoStudioLoader from "@/components/photo-studio-loader";

export const metadata: Metadata = {
  title: "Studio photo — Tu en vaux la peine",
  description:
    "Compose une image repère : photo, texte, détourage et export, directement sur ton appareil.",
};

export default function StudioPage() {
  return <PhotoStudioLoader />;
}
