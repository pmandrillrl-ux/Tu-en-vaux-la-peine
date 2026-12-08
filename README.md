# Tu-en-vaux-la-peine

Application web d'accompagnement anti-craving et de relance par micro-étapes :
sas de crise immédiat (cercle « J'AI UN RUSH », quatre minutes, « Choisis pour
moi »), enregistrements vocaux avec effets, photos repères, défis hors zone,
textes-commandes et objectifs à court/moyen terme, sans jugement ni compteur
punitif.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4 (configuration CSS, aucun `tailwind.config.js`)
- Dexie (IndexedDB) : cartes du sas et projets du studio disponibles
  localement, sans réseau
- Konva / react-konva + `@imgly/background-removal` : studio photo
- Supabase (auth courriel, contenus et buts lus avec RLS)

## Démarrage

```bash
npm install
cp .env.example .env.local   # facultatif tant que Supabase n'est pas branché
npm run dev                  # http://localhost:3000
```

Autres scripts : `npm run build`, `npm start`, `npm run typecheck`, `npm test`.

## Direction visuelle

Fond zinc-950, cartes zinc-900, accent ambre (`--color-accent`), urgence en
rouge. Le bouton principal est un grand cercle ambre lumineux au centre de
l'écran ; la navigation est une barre fixe à quatre sections.

## Arborescence

```
src/
  app/
    layout.tsx              métadonnées, viewport, barre de navigation
    globals.css             Tailwind + jetons zinc/ambre + animation de souffle
    page.tsx                accueil : cercle « J'AI UN RUSH », Choisis pour moi
    urgence/page.tsx        911, 811, APPELLE, DAR, antipoison, naloxone
    buts/page.tsx           buts et micro-étapes de la personne
    banque/page.tsx         contenus (voix, photos, textes, défis) + niaiseries
    studio/page.tsx         studio photo (chargé côté navigateur uniquement)
    profil/page.tsx         compte, déconnexion, Loi 25
    connexion/
      page.tsx              connexion / création de compte
      formulaire.tsx        formulaire client (useActionState)
    actions/auth.ts         Server Actions : connexion, inscription, déconnexion
  components/
    enregistrement-sw.tsx   active le cache hors ligne en production
    entete.tsx              titre, sous-titre, accès « Urgence / Aide »
    nav-mobile.tsx          Sas · Mes Buts · Ma Banque · Profil
    PhotoStudio.tsx         scène Konva, calques, détourage, export, sauvegarde
    photo-studio-loader.tsx charge Konva uniquement dans le navigateur
    sas.tsx                 cercle ambre + sas plein écran de 4 minutes
    ressources-urgence.tsx  bloc d'appels d'urgence et naloxone
  lib/
    cartes.ts               types de cartes + cartes de repli
    db.ts                   base locale Dexie (cartes, buts, micro-étapes, sas)
    db.test.ts              tests du seed et de la pige locale
    studio-db.ts            projets du studio (scène JSON + Blob d'aperçu)
    remove-bg.ts            détourage local du sujet
    donnees.ts              cartes, buts et contenus lus dans Supabase
    session.ts              personne connectée (tolérant aux pannes)
    supabase/client.ts      client navigateur, inactif sans variables d'env
    supabase/serveur.ts     client serveur (cookies async)
    supabase/session.ts     rafraîchissement du jeton pour le proxy
  proxy.ts                  ancien « middleware » : rafraîchit la session
public/
  sw.js                     cache hors ligne des pages publiques du sas
supabase/
  migrations/0001_init.sql  schéma avec RLS (à appliquer)
```

## Règles du projet

1. **Aucun jugement.** Pas de série de jours, pas de score, pas de remise à
   zéro, aucun message de déception. « Même si tu as rechuté, tu as toujours ta
   place ici. »
2. **Le sas d'abord.** Un seul geste pour l'ouvrir, aucun formulaire, fonctionne
   sans compte. Il pioche dans les contenus personnels (voix, photos, défis,
   textes-commandes, micro-étapes).
3. **Micro-étapes courtes.** Deux minutes par étape, validation en un geste.
4. **Confidentialité (Loi 25).** Données dans le compte de la personne, jamais
   vendues, aucun profilage publicitaire, RLS activée sur chaque table. Aucune
   clé `service_role` dans le code client.
5. **Ressources d'urgence visibles** en tout temps : 911, 811 (option 2),
   1 866 APPELLE, Drogue : aide et référence, Centre antipoison, naloxone
   gratuite en pharmacie.

## Supabase

1. Coller le contenu de `supabase/migrations/0001_init.sql` dans l'éditeur SQL
   du projet Supabase, puis l'exécuter (les tables et la RLS sont créées).
2. Renseigner, côté serveur, `NEXT_PUBLIC_SUPABASE_URL` et
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` (dans `.env.local` en local).
3. Redémarrer : `/connexion` permet de créer un compte et de se connecter.

La clé `service_role` n'est pas utilisée : rien dans l'application n'a besoin
de contourner la RLS, et elle ne doit jamais atteindre le navigateur.

## Studio photo

Le studio est accessible à `/studio` (et depuis « Ma Banque »). Il fonctionne
sans compte : la scène et l'aperçu sont enregistrés dans IndexedDB, dans la
base `TuEnVauxLaPeineStudioDB`.

- Composition 1080 × 1350 (4:5), calques image et texte, déplacement,
  rotation et redimensionnement au doigt.
- Export PNG, JPEG ou WebP en 2160 × 2700 px.
- Détourage du sujet avec `@imgly/background-removal`, exécuté dans le
  navigateur : la photo ne quitte pas l'appareil.

### Détourage hors ligne et licence

Le premier détourage télécharge un modèle de 40 à 80 Mo depuis le CDN IMG.LY,
puis le navigateur le met en cache. Pour que le studio fonctionne hors ligne
dès le premier usage, héberge les assets toi-même :

1. Télécharge `https://staticimgly.com/@imgly/background-removal-data/1.7.0/package.tgz`
   (la version doit correspondre à celle du paquet).
2. Décompresse `package/dist` dans `public/bg-removal/`.
3. Renseigne `NEXT_PUBLIC_BG_REMOVAL_PUBLIC_PATH=/bg-removal/`.

`@imgly/background-removal` est distribué sous **AGPL-3.0** : si l'application
est exposée sur un réseau, le code source correspondant doit être offert aux
utilisateurs. Pour un usage propriétaire, une licence commerciale IMG.LY est
nécessaire. MediaPipe (Apache-2.0) est l'alternative libre si cette contrainte
n'est pas acceptable.

## État actuel

- Accueil, sas de quatre minutes, niaiseries et ressources d'urgence
  fonctionnels sans réseau : les cartes vivent dans IndexedDB et l'accueil est
  prérendu statiquement. Un service worker met en cache `/` et `/urgence` en
  production (`/`, `/urgence` et `/studio`) ; les pages de session ne sont
  jamais mises en cache.
- Authentification par courriel et mot de passe, session rafraîchie par
  `src/proxy.ts`.
- Le sas pige dans les cartes actives de la base locale (Dexie), avec un seed
  automatique si la banque est vide et un repli intégré si IndexedDB est
  indisponible. Les pages Buts et Banque lisent encore Supabase.
- Studio photo local : scène Konva, calques, détourage, export et projets
  IndexedDB. Le détourage n'est pas couvert par le service worker du sas ; son
  modèle doit être auto-hébergé pour un premier usage hors ligne.
- Reste à faire : création et modification des contenus et des buts depuis
  l'interface.
