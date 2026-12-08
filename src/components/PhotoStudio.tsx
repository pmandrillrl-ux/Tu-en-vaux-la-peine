"use client";

import Konva from "konva";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Image as KonvaImage,
  Layer,
  Rect,
  Stage,
  Text as KonvaText,
  Transformer,
} from "react-konva";
import {
  deleteStudioProject,
  getStudioProject,
  listStudioProjects,
  saveStudioProject,
  type StudioProject,
} from "@/lib/studio-db";

/** Espace de travail logique : la scène est toujours composée en 4:5. */
const LARGEUR = 1080;
const HAUTEUR = 1350;
const TAILLE_MAX_IMAGE = 2400;
const POIDS_MAX_FICHIER = 25 * 1024 * 1024;

type SceneNodeBase = {
  id: string;
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
};

type SceneImage = SceneNodeBase & {
  type: "image";
  src: string;
  width: number;
  height: number;
};

type SceneText = SceneNodeBase & {
  type: "text";
  text: string;
  width: number;
  fontSize: number;
  fill: string;
  fontStyle: string;
  align: "left" | "center" | "right";
};

type SceneNode = SceneImage | SceneText;

type StudioScene = {
  version: 1;
  background: string;
  nodes: SceneNode[];
};

type ExportFormat = "png" | "jpeg" | "webp";
type Panneau = "aucun" | "export" | "projets";
type Occupation = null | "image" | "detourage" | "sauvegarde" | "export";

const FONDS = [
  { valeur: "transparent", libelle: "Transparent" },
  { valeur: "#ffffff", libelle: "Blanc" },
  { valeur: "#09090b", libelle: "Noir" },
  { valeur: "#fbbf24", libelle: "Ambre" },
  { valeur: "#27272a", libelle: "Zinc" },
];

const COULEURS_TEXTE = [
  "#ffffff",
  "#09090b",
  "#fbbf24",
  "#f87171",
  "#60a5fa",
  "#34d399",
];

const DAMIER = {
  backgroundImage:
    "repeating-conic-gradient(#27272a 0% 25%, #18181b 0% 50%)",
  backgroundSize: "28px 28px",
} as const;

const FORMAT_DATE = new Intl.DateTimeFormat("fr-CA", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function identifiant(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `calque-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function estNoeud(valeur: unknown): valeur is SceneNode {
  if (!valeur || typeof valeur !== "object") return false;
  const noeud = valeur as Partial<SceneNode>;
  return (
    typeof noeud.id === "string" &&
    (noeud.type === "image" || noeud.type === "text") &&
    typeof noeud.x === "number" &&
    typeof noeud.y === "number"
  );
}

function lireScene(brut: string): StudioScene | null {
  try {
    const donnees: unknown = JSON.parse(brut);
    if (!donnees || typeof donnees !== "object") return null;

    const scene = donnees as {
      version?: unknown;
      background?: unknown;
      nodes?: unknown;
    };
    if (
      scene.version !== 1 ||
      typeof scene.background !== "string" ||
      !Array.isArray(scene.nodes)
    ) {
      return null;
    }

    return {
      version: 1,
      background: scene.background,
      nodes: scene.nodes.filter(estNoeud),
    };
  } catch {
    return null;
  }
}

function fichierEnDataUrl(fichier: Blob): Promise<string> {
  return new Promise((resoudre, rejeter) => {
    const lecteur = new FileReader();
    lecteur.onload = () => resoudre(String(lecteur.result));
    lecteur.onerror = () => rejeter(lecteur.error);
    lecteur.readAsDataURL(fichier);
  });
}

function chargerImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resoudre, rejeter) => {
    const image = new window.Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resoudre(image);
    image.onerror = () => rejeter(new Error("Image illisible"));
    image.src = src;
  });
}

async function dataUrlEnBlob(dataUrl: string): Promise<Blob> {
  const reponse = await fetch(dataUrl);
  return reponse.blob();
}

async function preparerImage(
  fichier: File,
): Promise<{ src: string; width: number; height: number }> {
  const brut = await fichierEnDataUrl(fichier);
  const image = await chargerImage(brut);
  const ratio = Math.min(
    1,
    TAILLE_MAX_IMAGE / Math.max(image.width, image.height),
  );

  if (ratio === 1 && fichier.size <= 2.5 * 1024 * 1024) {
    return { src: brut, width: image.width, height: image.height };
  }

  const largeur = Math.max(1, Math.round(image.width * ratio));
  const hauteur = Math.max(1, Math.round(image.height * ratio));
  const canvas = document.createElement("canvas");
  canvas.width = largeur;
  canvas.height = hauteur;
  const contexte = canvas.getContext("2d");
  if (!contexte) {
    return { src: brut, width: image.width, height: image.height };
  }

  contexte.imageSmoothingQuality = "high";
  contexte.drawImage(image, 0, 0, largeur, hauteur);
  return {
    src: canvas.toDataURL("image/webp", 0.92),
    width: largeur,
    height: hauteur,
  };
}

function nomFichier(titre: string): string {
  const base = titre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return base || "studio";
}

function formaterDate(date: Date): string {
  const valeur = date instanceof Date ? date : new Date(date);
  return Number.isNaN(valeur.getTime()) ? "" : FORMAT_DATE.format(valeur);
}

type OutilProps = {
  icone: ReactNode;
  libelle: string;
  onClick: () => void;
  disabled?: boolean;
};

function Outil({ icone, libelle, onClick, disabled = false }: OutilProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-medium text-texte-doux transition-colors hover:bg-white/5 hover:text-texte disabled:pointer-events-none disabled:opacity-35"
    >
      {icone}
      <span className="w-full truncate text-center">{libelle}</span>
    </button>
  );
}

type NoeudProps<T extends SceneNode> = {
  noeud: T;
  onSelect: (evenement: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => void;
  onSync: (id: string) => void;
};

function NoeudImage({ noeud, onSelect, onSync }: NoeudProps<SceneImage>) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    let annule = false;
    const element = new window.Image();
    element.crossOrigin = "anonymous";
    element.onload = () => {
      if (!annule) setImage(element);
    };
    element.onerror = () => {
      if (!annule) setImage(null);
    };
    element.src = noeud.src;

    return () => {
      annule = true;
      element.onload = null;
      element.onerror = null;
    };
  }, [noeud.src]);

  if (!image) return null;

  return (
    <KonvaImage
      id={noeud.id}
      image={image}
      x={noeud.x}
      y={noeud.y}
      width={noeud.width}
      height={noeud.height}
      scaleX={noeud.scaleX}
      scaleY={noeud.scaleY}
      rotation={noeud.rotation}
      draggable
      onClick={onSelect}
      onTap={onSelect}
      onDragEnd={() => onSync(noeud.id)}
      onTransformEnd={() => onSync(noeud.id)}
    />
  );
}

function NoeudTexte({ noeud, onSelect, onSync }: NoeudProps<SceneText>) {
  return (
    <KonvaText
      id={noeud.id}
      text={noeud.text}
      x={noeud.x}
      y={noeud.y}
      width={noeud.width}
      fontSize={noeud.fontSize}
      fontFamily="ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
      fontStyle={noeud.fontStyle}
      fill={noeud.fill}
      align={noeud.align}
      lineHeight={1.15}
      scaleX={noeud.scaleX}
      scaleY={noeud.scaleY}
      rotation={noeud.rotation}
      draggable
      onClick={onSelect}
      onTap={onSelect}
      onDragEnd={() => onSync(noeud.id)}
      onTransformEnd={() => onSync(noeud.id)}
    />
  );
}

function Miniature({ blob }: { blob: Blob }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!(blob instanceof Blob)) return;
    const objetUrl = URL.createObjectURL(blob);
    setUrl(objetUrl);
    return () => URL.revokeObjectURL(objetUrl);
  }, [blob]);

  if (!url) {
    return <div className="h-16 w-12 shrink-0 rounded-lg bg-zinc-800" />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt=""
      className="h-16 w-12 shrink-0 rounded-lg object-cover"
    />
  );
}

function Feuille({
  titre,
  onClose,
  children,
}: {
  titre: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titre}
        className="w-full max-w-md rounded-t-3xl border border-trait bg-zinc-900 p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl"
        onClick={(evenement) => evenement.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold">{titre}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-full p-1.5 text-texte-doux transition-colors hover:bg-white/5 hover:text-texte"
          >
            <IconeFermer />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function PhotoStudio() {
  const [scale, setScale] = useState(0);
  const [noeuds, setNoeuds] = useState<SceneNode[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [fond, setFond] = useState("transparent");
  const [titre, setTitre] = useState("Sans titre");
  const [projectId, setProjectId] = useState<number | null>(null);
  const [projets, setProjets] = useState<StudioProject[]>([]);
  const [panneau, setPanneau] = useState<Panneau>("aucun");
  const [occupation, setOccupation] = useState<Occupation>(null);
  const [progression, setProgression] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const zoneRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const layerRef = useRef<Konva.Layer | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const fichierRef = useRef<HTMLInputElement | null>(null);
  const minuterieMessage = useRef<number | null>(null);

  const selectedNode =
    noeuds.find((noeud) => noeud.id === selectedId) ?? null;

  const notifier = useCallback((texte: string) => {
    setMessage(texte);
    if (minuterieMessage.current != null) {
      window.clearTimeout(minuterieMessage.current);
    }
    minuterieMessage.current = window.setTimeout(() => {
      setMessage(null);
      minuterieMessage.current = null;
    }, 3800);
  }, []);

  const rafraichirProjets = useCallback(async () => {
    try {
      setProjets(await listStudioProjects());
    } catch (erreur) {
      console.error(erreur);
      notifier("Impossible de lire les projets locaux.");
    }
  }, [notifier]);

  useEffect(() => {
    void rafraichirProjets();
  }, [rafraichirProjets]);

  useEffect(() => {
    return () => {
      if (minuterieMessage.current != null) {
        window.clearTimeout(minuterieMessage.current);
      }
    };
  }, []);

  useEffect(() => {
    if (panneau === "aucun") return;

    const surTouche = (evenement: KeyboardEvent) => {
      if (evenement.key === "Escape") setPanneau("aucun");
    };
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [panneau]);

  useEffect(() => {
    const zone = zoneRef.current;
    if (!zone) return;

    const observateur = new ResizeObserver((entrees) => {
      const rect = entrees[0]?.contentRect;
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      setScale(
        Math.min(rect.width / LARGEUR, rect.height / HAUTEUR, 0.72),
      );
    });

    observateur.observe(zone);
    return () => observateur.disconnect();
  }, []);

  useEffect(() => {
    const transformer = transformerRef.current;
    const layer = layerRef.current;
    if (!transformer || !layer) return;

    const noeud = selectedId
      ? layer.findOne(`#${selectedId}`)
      : null;
    transformer.nodes(noeud ? [noeud] : []);
    transformer.getLayer()?.batchDraw();
  }, [selectedId, noeuds]);

  function synchroniser(id: string) {
    const noeud = layerRef.current?.findOne(`#${id}`);
    if (!noeud) return;

    setNoeuds((precedents) =>
      precedents.map((element) =>
        element.id === id
          ? {
              ...element,
              x: noeud.x(),
              y: noeud.y(),
              rotation: noeud.rotation(),
              scaleX: noeud.scaleX(),
              scaleY: noeud.scaleY(),
            }
          : element,
      ),
    );
  }

  function selectionner(
    evenement: Konva.KonvaEventObject<MouseEvent | TouchEvent>,
  ) {
    evenement.cancelBubble = true;
    const id = evenement.target.id();
    if (id) setSelectedId(id);
  }

  function deselectionner(
    evenement: Konva.KonvaEventObject<MouseEvent | TouchEvent>,
  ) {
    if (evenement.target === evenement.target.getStage()) {
      setSelectedId(null);
    }
  }

  function modifierNoeud(
    id: string,
    modifications: Partial<SceneText> | Partial<SceneImage>,
  ) {
    setNoeuds((precedents) =>
      precedents.map((noeud) =>
        noeud.id === id
          ? ({ ...noeud, ...modifications } as SceneNode)
          : noeud,
      ),
    );
  }

  function supprimerNoeud(id: string) {
    setNoeuds((precedents) =>
      precedents.filter((noeud) => noeud.id !== id),
    );
    setSelectedId(null);
  }

  function deplacerNoeud(id: string, direction: -1 | 1) {
    setNoeuds((precedents) => {
      const index = precedents.findIndex((noeud) => noeud.id === id);
      const destination = index + direction;
      if (
        index < 0 ||
        destination < 0 ||
        destination >= precedents.length
      ) {
        return precedents;
      }
      const copie = [...precedents];
      [copie[index], copie[destination]] = [
        copie[destination],
        copie[index],
      ];
      return copie;
    });
  }

  function ajouterTexte() {
    const id = identifiant();
    const noeud: SceneText = {
      id,
      type: "text",
      text: "Ton texte",
      x: LARGEUR / 2 - 300,
      y: HAUTEUR / 2 - 45,
      width: 600,
      fontSize: 72,
      fill: "#ffffff",
      fontStyle: "bold",
      align: "center",
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
    };
    setNoeuds((precedents) => [...precedents, noeud]);
    setSelectedId(id);
  }

  async function ajouterImage(fichier: File) {
    if (!fichier.type.startsWith("image/")) {
      notifier("Choisis un fichier image.");
      return;
    }
    if (fichier.size > POIDS_MAX_FICHIER) {
      notifier("Image trop lourde (25 Mo maximum).");
      return;
    }

    setOccupation("image");
    try {
      const { src, width, height } = await preparerImage(fichier);
      const ratio = Math.min(
        (LARGEUR * 0.72) / width,
        (HAUTEUR * 0.62) / height,
        1,
      );
      const largeur = Math.max(1, width * ratio);
      const hauteur = Math.max(1, height * ratio);
      const noeud: SceneImage = {
        id: identifiant(),
        type: "image",
        src,
        width: largeur,
        height: hauteur,
        x: (LARGEUR - largeur) / 2,
        y: (HAUTEUR - hauteur) / 2,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
      };

      setNoeuds((precedents) => [...precedents, noeud]);
      setSelectedId(noeud.id);
    } catch (erreur) {
      console.error(erreur);
      notifier("Impossible d'ouvrir cette image.");
    } finally {
      setOccupation(null);
      if (fichierRef.current) fichierRef.current.value = "";
    }
  }

  async function detourer() {
    if (!selectedNode || selectedNode.type !== "image" || occupation) {
      return;
    }

    setOccupation("detourage");
    setProgression(0);
    try {
      const { isolateSubjectBlob } = await import("@/lib/remove-bg");
      const blob = await isolateSubjectBlob(selectedNode.src, {
        onProgress: setProgression,
      });
      const src = await fichierEnDataUrl(blob);
      const image = await chargerImage(src);

      setNoeuds((precedents) =>
        precedents.map((noeud) => {
          if (noeud.id !== selectedNode.id || noeud.type !== "image") {
            return noeud;
          }

          const largeurAffichee = noeud.width * noeud.scaleX;
          const hauteurAffichee = noeud.height * noeud.scaleY;
          const centreX = noeud.x + largeurAffichee / 2;
          const centreY = noeud.y + hauteurAffichee / 2;
          const echelle = Math.min(
            largeurAffichee / image.width,
            hauteurAffichee / image.height,
          );
          const largeur = image.width * echelle;
          const hauteur = image.height * echelle;

          return {
            ...noeud,
            src,
            width: largeur,
            height: hauteur,
            x: centreX - largeur / 2,
            y: centreY - hauteur / 2,
            scaleX: 1,
            scaleY: 1,
          };
        }),
      );
      notifier("Fond détouré. Pense à enregistrer le projet.");
    } catch (erreur) {
      console.error(erreur);
      notifier(
        "Détourage impossible. Le modèle doit être téléchargé une première fois.",
      );
    } finally {
      setOccupation(null);
      setProgression(null);
    }
  }

  function dataUrlExport(format: ExportFormat, multiplicateur: number) {
    const stage = stageRef.current;
    if (!stage || scale <= 0) {
      throw new Error("Scène indisponible");
    }

    const transformer = transformerRef.current;
    const etaitVisible = transformer?.visible() ?? false;
    transformer?.visible(false);
    try {
      return stage.toDataURL({
        mimeType: `image/${format}`,
        quality: 0.95,
        pixelRatio: multiplicateur / scale,
      });
    } finally {
      transformer?.visible(etaitVisible);
      transformer?.getLayer()?.batchDraw();
    }
  }

  async function exporter(format: ExportFormat) {
    if (!stageRef.current) return;
    if (format === "jpeg" && fond === "transparent") {
      notifier("Choisis un fond avant d'exporter en JPEG.");
      return;
    }

    setOccupation("export");
    try {
      const dataUrl = dataUrlExport(format, 2);
      const blob = await dataUrlEnBlob(dataUrl);
      const url = URL.createObjectURL(blob);
      const lien = document.createElement("a");
      lien.href = url;
      lien.download = `${nomFichier(titre)}.${
        format === "jpeg" ? "jpg" : format
      }`;
      document.body.appendChild(lien);
      lien.click();
      lien.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);

      setPanneau("aucun");
      notifier(`Image ${format.toUpperCase()} exportée.`);
    } catch (erreur) {
      console.error(erreur);
      notifier("L'export a échoué.");
    } finally {
      setOccupation(null);
    }
  }

  async function sauvegarder() {
    if (!stageRef.current || scale <= 0) return;

    setOccupation("sauvegarde");
    try {
      const dataUrl = dataUrlExport(
        fond === "transparent" ? "png" : "jpeg",
        0.5,
      );
      const previewBlob = await dataUrlEnBlob(dataUrl);
      const scene: StudioScene = {
        version: 1,
        background: fond,
        nodes: noeuds,
      };
      const id = await saveStudioProject({
        id: projectId ?? undefined,
        title: titre.trim() || "Sans titre",
        sceneJson: JSON.stringify(scene),
        previewBlob,
        updatedAt: new Date(),
      });

      setProjectId(id);
      setTitre((actuel) => actuel.trim() || "Sans titre");
      await rafraichirProjets();
      notifier("Projet enregistré sur cet appareil.");
    } catch (erreur) {
      console.error(erreur);
      notifier("Enregistrement impossible (stockage local bloqué ?).");
    } finally {
      setOccupation(null);
    }
  }

  async function ouvrirProjet(id: number) {
    if (
      noeuds.length > 0 &&
      !window.confirm(
        "Ouvrir un autre projet ? Les modifications non enregistrées seront perdues.",
      )
    ) {
      return;
    }

    try {
      const projet = await getStudioProject(id);
      if (!projet) {
        notifier("Projet introuvable.");
        return;
      }
      const scene = lireScene(projet.sceneJson);
      if (!scene) {
        notifier("La scène de ce projet est illisible.");
        return;
      }

      setNoeuds(scene.nodes);
      setFond(scene.background);
      setTitre(projet.title);
      setProjectId(id);
      setSelectedId(null);
      setPanneau("aucun");
      notifier("Projet rouvert.");
    } catch (erreur) {
      console.error(erreur);
      notifier("Ouverture impossible.");
    }
  }

  function nouveauProjet() {
    if (
      noeuds.length > 0 &&
      !window.confirm(
        "Créer un nouveau projet ? Les modifications non enregistrées seront perdues.",
      )
    ) {
      return;
    }

    setProjectId(null);
    setTitre("Sans titre");
    setNoeuds([]);
    setFond("transparent");
    setSelectedId(null);
    setPanneau("aucun");
  }

  async function supprimerProjet(id: number) {
    if (!window.confirm("Supprimer ce projet de cet appareil ?")) return;

    try {
      await deleteStudioProject(id);
      if (projectId === id) {
        setProjectId(null);
        setTitre("Sans titre");
        setNoeuds([]);
        setFond("transparent");
        setSelectedId(null);
      }
      await rafraichirProjets();
      notifier("Projet supprimé.");
    } catch (erreur) {
      console.error(erreur);
      notifier("Suppression impossible.");
    }
  }

  const enCours = occupation !== null;
  const progressionPourcent =
    progression == null ? null : Math.round(progression * 100);

  return (
    <main className="flex h-[calc(100dvh-7rem)] flex-col overflow-hidden">
      <header className="flex items-center gap-2 px-4 pt-4 pb-2">
        <Link
          href="/"
          aria-label="Retour au sas"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-trait text-texte-doux transition-colors hover:border-white/20 hover:text-texte"
        >
          <IconeRetour />
        </Link>
        <input
          value={titre}
          onChange={(evenement) => setTitre(evenement.target.value)}
          maxLength={80}
          aria-label="Titre du projet"
          className="min-w-0 flex-1 rounded-xl border border-transparent bg-transparent px-1 py-1 text-sm font-semibold text-texte outline-none transition-colors focus:border-trait focus:bg-carte"
        />
        <button
          type="button"
          onClick={() => void sauvegarder()}
          disabled={enCours}
          className="shrink-0 rounded-full bg-accent px-3.5 py-2 text-xs font-semibold text-accent-encre transition-opacity disabled:opacity-50"
        >
          {occupation === "sauvegarde" ? "…" : "Enregistrer"}
        </button>
      </header>

      <div
        ref={zoneRef}
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4 py-3"
      >
        {scale > 0 ? (
          <div
            className="relative overflow-hidden rounded-2xl shadow-2xl shadow-black/60 ring-1 ring-white/10"
            style={{
              width: LARGEUR * scale,
              height: HAUTEUR * scale,
              ...DAMIER,
            }}
          >
            <Stage
              ref={stageRef}
              width={LARGEUR * scale}
              height={HAUTEUR * scale}
              scaleX={scale}
              scaleY={scale}
              style={{ touchAction: "none" }}
              onMouseDown={deselectionner}
              onTouchStart={deselectionner}
            >
              <Layer ref={layerRef}>
                {fond !== "transparent" && (
                  <Rect
                    x={0}
                    y={0}
                    width={LARGEUR}
                    height={HAUTEUR}
                    fill={fond}
                    listening={false}
                  />
                )}
                {noeuds.map((noeud) =>
                  noeud.type === "image" ? (
                    <NoeudImage
                      key={noeud.id}
                      noeud={noeud}
                      onSelect={selectionner}
                      onSync={synchroniser}
                    />
                  ) : (
                    <NoeudTexte
                      key={noeud.id}
                      noeud={noeud}
                      onSelect={selectionner}
                      onSync={synchroniser}
                    />
                  ),
                )}
              </Layer>
              <Layer>
                <Transformer
                  ref={transformerRef}
                  rotateEnabled
                  keepRatio={selectedNode?.type === "image"}
                  borderStroke="#fbbf24"
                  anchorStroke="#fbbf24"
                  anchorFill="#09090b"
                  anchorSize={22 / scale}
                  anchorCornerRadius={11 / scale}
                  borderStrokeWidth={2 / scale}
                  rotateAnchorOffset={36 / scale}
                  boundBoxFunc={(ancien, nouveau) =>
                    nouveau.width < 24 / scale ||
                    nouveau.height < 24 / scale
                      ? ancien
                      : nouveau
                  }
                />
              </Layer>
            </Stage>

            {noeuds.length === 0 && (
              <button
                type="button"
                onClick={() => fichierRef.current?.click()}
                className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-zinc-950/35 text-white transition-colors hover:bg-zinc-950/50"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-encre shadow-lg shadow-amber-500/20">
                  <IconeImage />
                </span>
                <span className="text-sm font-medium">Ajouter une photo</span>
                <span className="text-xs text-white/60">
                  ou utilise « Texte » en bas
                </span>
              </button>
            )}

            {occupation === "detourage" && (
              <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/45">
                <div className="rounded-2xl bg-zinc-900/95 px-5 py-4 text-center text-xs text-white shadow-xl">
                  <div className="mx-auto mb-2 h-6 w-6 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
                  Détourage…
                  {progressionPourcent != null
                    ? ` ${progressionPourcent} %`
                    : ""}
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-texte-doux">Préparation du canevas…</p>
        )}
      </div>

      <section className="border-t border-trait bg-carte/90 px-4 py-2.5">
        {!selectedNode ? (
          <div className="flex items-center gap-2 overflow-x-auto">
            <span className="shrink-0 text-[11px] font-medium text-texte-doux">
              Fond
            </span>
            {FONDS.map((option) => (
              <button
                key={option.valeur}
                type="button"
                onClick={() => setFond(option.valeur)}
                aria-label={`Fond ${option.libelle}`}
                aria-pressed={fond === option.valeur}
                className={`h-7 w-7 shrink-0 rounded-full border-2 transition-transform ${
                  fond === option.valeur
                    ? "border-accent"
                    : "border-white/20"
                }`}
                style={
                  option.valeur === "transparent"
                    ? DAMIER
                    : { backgroundColor: option.valeur }
                }
              />
            ))}
            <span className="ml-auto hidden shrink-0 text-[10px] text-texte-doux/60 sm:block">
              Touche un calque pour le modifier
            </span>
          </div>
        ) : selectedNode.type === "text" ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <input
                value={selectedNode.text}
                onChange={(evenement) =>
                  modifierNoeud(selectedNode.id, {
                    text: evenement.target.value,
                  })
                }
                aria-label="Texte du calque"
                className="min-w-0 flex-1 rounded-lg border border-trait bg-zinc-950/60 px-2.5 py-1.5 text-sm text-texte outline-none focus:border-accent/60"
              />
              <button
                type="button"
                onClick={() => supprimerNoeud(selectedNode.id)}
                aria-label="Supprimer le texte"
                className="rounded-lg border border-trait p-2 text-texte-doux transition-colors hover:border-urgence/50 hover:text-urgence"
              >
                <IconeCorbeille />
              </button>
            </div>
            <div className="flex items-center gap-2.5">
              <label
                htmlFor="taille-texte"
                className="text-[11px] text-texte-doux"
              >
                Taille
              </label>
              <input
                id="taille-texte"
                type="range"
                min={24}
                max={160}
                step={2}
                value={selectedNode.fontSize}
                onChange={(evenement) =>
                  modifierNoeud(selectedNode.id, {
                    fontSize: Number(evenement.target.value),
                  })
                }
                className="min-w-0 flex-1 accent-amber-400"
              />
              <span className="w-7 text-right text-[11px] text-texte-doux">
                {selectedNode.fontSize}
              </span>
              <div className="flex gap-1">
                {COULEURS_TEXTE.map((couleur) => (
                  <button
                    key={couleur}
                    type="button"
                    onClick={() =>
                      modifierNoeud(selectedNode.id, { fill: couleur })
                    }
                    aria-label={`Couleur ${couleur}`}
                    aria-pressed={selectedNode.fill === couleur}
                    className={`h-5 w-5 rounded-full border ${
                      selectedNode.fill === couleur
                        ? "border-accent"
                        : "border-white/20"
                    }`}
                    style={{ backgroundColor: couleur }}
                  />
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-texte-doux/60">
                Glisse, tourne ou redimensionne directement sur l’image.
              </span>
              <div className="flex shrink-0 gap-1">
                <BoutonOrdre
                  libelle="Arrière"
                  onClick={() => deplacerNoeud(selectedNode.id, -1)}
                />
                <BoutonOrdre
                  libelle="Avant"
                  onClick={() => deplacerNoeud(selectedNode.id, 1)}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-[11px] text-texte-doux">
              Image sélectionnée
            </span>
            <button
              type="button"
              onClick={() => void detourer()}
              disabled={enCours}
              className="shrink-0 rounded-full border border-accent/40 bg-accent/10 px-3 py-1.5 text-[11px] font-medium text-accent transition-colors disabled:opacity-40"
            >
              {occupation === "detourage"
                ? "Détourage…"
                : "Détourer le fond"}
            </button>
            <BoutonOrdre
              libelle="Arrière"
              onClick={() => deplacerNoeud(selectedNode.id, -1)}
            />
            <BoutonOrdre
              libelle="Avant"
              onClick={() => deplacerNoeud(selectedNode.id, 1)}
            />
            <button
              type="button"
              onClick={() => supprimerNoeud(selectedNode.id)}
              aria-label="Supprimer l’image"
              className="rounded-lg border border-trait p-1.5 text-texte-doux transition-colors hover:border-urgence/50 hover:text-urgence"
            >
              <IconeCorbeille />
            </button>
          </div>
        )}
      </section>

      <div className="border-t border-trait bg-zinc-950/95 px-2 py-2 backdrop-blur">
        <div className="mx-auto flex max-w-md items-start">
          <Outil
            icone={<IconeImage />}
            libelle="Image"
            onClick={() => fichierRef.current?.click()}
            disabled={enCours}
          />
          <Outil
            icone={<IconeTexte />}
            libelle="Texte"
            onClick={ajouterTexte}
            disabled={enCours}
          />
          <Outil
            icone={<IconeCiseaux />}
            libelle={
              occupation === "detourage" && progressionPourcent != null
                ? `${progressionPourcent} %`
                : "Détourer"
            }
            onClick={() => void detourer()}
            disabled={
              enCours ||
              !selectedNode ||
              selectedNode.type !== "image"
            }
          />
          <Outil
            icone={<IconeExport />}
            libelle="Exporter"
            onClick={() => setPanneau("export")}
            disabled={enCours || noeuds.length === 0}
          />
          <Outil
            icone={<IconeDossier />}
            libelle="Projets"
            onClick={() => setPanneau("projets")}
          />
        </div>
      </div>

      <input
        ref={fichierRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(evenement) => {
          const fichier = evenement.target.files?.[0];
          if (fichier) void ajouterImage(fichier);
        }}
      />

      {panneau === "export" && (
        <Feuille titre="Exporter l’image" onClose={() => setPanneau("aucun")}>
          <p className="mb-3 text-xs leading-relaxed text-texte-doux">
            Format 4:5, exporté en 2160 × 2700 px. Le JPEG aplatit la
            transparence.
          </p>
          <div className="grid grid-cols-3 gap-2">
            {(["png", "jpeg", "webp"] as const).map((format) => {
              const desactive = format === "jpeg" && fond === "transparent";
              return (
                <button
                  key={format}
                  type="button"
                  onClick={() => void exporter(format)}
                  disabled={enCours || desactive}
                  className="rounded-xl border border-trait bg-zinc-950/60 px-3 py-4 text-sm font-semibold uppercase text-texte transition-colors hover:border-accent/50 hover:text-accent disabled:pointer-events-none disabled:opacity-35"
                >
                  {format === "jpeg" ? "JPG" : format}
                </button>
              );
            })}
          </div>
          {fond === "transparent" && (
            <p className="mt-3 text-[11px] leading-relaxed text-amber-300/80">
              Fond transparent : choisis PNG ou WebP, ou sélectionne une
              couleur de fond.
            </p>
          )}
        </Feuille>
      )}

      {panneau === "projets" && (
        <Feuille titre="Mes projets" onClose={() => setPanneau("aucun")}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={nouveauProjet}
              className="rounded-full border border-trait px-3 py-1.5 text-xs font-medium text-texte transition-colors hover:border-accent/50 hover:text-accent"
            >
              Nouveau projet
            </button>
            <span className="text-[11px] text-texte-doux">
              {projets.length} projet{projets.length > 1 ? "s" : ""}
            </span>
          </div>

          {projets.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-trait px-4 py-8 text-center text-xs text-texte-doux">
              Aucun projet enregistré. Compose une image, puis touche
              « Enregistrer ».
            </p>
          ) : (
            <ul className="max-h-[48dvh] space-y-2 overflow-y-auto pr-1">
              {projets.map((projet) => (
                <li
                  key={projet.id}
                  className="flex items-center gap-2 rounded-2xl border border-trait bg-zinc-950/60 p-2"
                >
                  <button
                    type="button"
                    onClick={() =>
                      projet.id != null && void ouvrirProjet(projet.id)
                    }
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <Miniature blob={projet.previewBlob} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-texte">
                        {projet.title}
                      </span>
                      <span className="block text-[11px] text-texte-doux">
                        {formaterDate(projet.updatedAt)}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      projet.id != null && void supprimerProjet(projet.id)
                    }
                    aria-label={`Supprimer ${projet.title}`}
                    className="rounded-lg p-2 text-texte-doux transition-colors hover:bg-urgence/10 hover:text-urgence"
                  >
                    <IconeCorbeille />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Feuille>
      )}

      {message && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-[60] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full bg-zinc-100 px-4 py-2 text-center text-xs font-medium text-zinc-900 shadow-xl"
        >
          {message}
        </div>
      )}
    </main>
  );
}

function BoutonOrdre({
  libelle,
  onClick,
}: {
  libelle: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border border-trait px-2 py-1 text-[10px] text-texte-doux transition-colors hover:border-white/20 hover:text-texte"
    >
      {libelle}
    </button>
  );
}

function IconeRetour() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function IconeImage() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="8.5" cy="9" r="1.5" />
      <path d="m4 17 5-5 4 4 2.5-2.5L20 18" />
    </svg>
  );
}

function IconeTexte() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M5 6h14M12 6v13" />
    </svg>
  );
}

function IconeCiseaux() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="6" cy="7" r="2.5" />
      <circle cx="6" cy="17" r="2.5" />
      <path d="m8.2 8.4 11.3 6.1M8.2 15.6 19.5 9.5" />
    </svg>
  );
}

function IconeExport() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 4v11" />
      <path d="m8 11 4 4 4-4" />
      <path d="M5 19h14" />
    </svg>
  );
}

function IconeDossier() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
    </svg>
  );
}

function IconeCorbeille() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
    </svg>
  );
}

function IconeFermer() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}
