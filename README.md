# 🏛️ One Night at the Mewseum

<div align="center">

**Un musée 3D en ligne, à explorer dans le navigateur, seul ou à deux.**

*A 3D online museum you can explore from your browser, solo or with a friend.*

![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Babylon.js](https://img.shields.io/badge/Babylon.js-9.x-B9178C?logo=babylon.js&logoColor=white)
![PixiJS](https://img.shields.io/badge/PixiJS-8.x-E1124B?logo=pixi.js&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?logo=vite&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-1.x-FBF0DF?logo=bun&logoColor=black)
![License](https://img.shields.io/badge/License-MIT-green)

</div>

---

## 🇫🇷 Français

### Le concept

*One Night at the Mewseum* est un **musée 3D jouable directement dans le navigateur**, seul ou à deux. Vous incarnez un visiteur qui explore des salles thématiques reliées par des portails de téléportation : **Entrée, Art & IA, Médecine, Nouvelles Technologies, Spatiaux, Aquatiques, Décathlon**, plus une **Station de Métro** cachée. Votre personnage possède un **téléphone en jeu** qui sert d'interface principale : recherche d'adversaire en multijoueur, présence des visiteurs en temps réel et **mini-jeux** (Blackjack, Snake, 2048, Petit Bac).

Le projet est explicitement découpé en deux parties : le **web (client)** — tout le rendu 3D, l'UI et la logique de jeu — et le **serveur** — un service Bun minimal qui sert le build et met les joueurs en relation.

### Architecture : client web ↔ serveur

```text
┌──────────────────── Navigateur (client web) ────────────────────┐
│  index.html  →  src/main.ts                                     │
│  ├── Babylon.js : scène du musée                                │
│  │     salles GLB alignées sur plan.png, portails TP,           │
│  │     joueur (collisions, spawn), métro, déco, UI (Mewsy…)     │
│  ├── PixiJS : téléphone en jeu                                  │
│  │     GUI, apps et mini-jeux (Blackjack, Snake, 2048, Petit    │
│  └── src/net/ : client réseau                                   │
│        matchmaking.ts, presence.ts, searchScreen.ts             │
└──────────────┬─────────────────────────────┬────────────────────┘
        HTTP (pages, assets)              WebSocket /ws
┌──────────────┴─────────────────────────────┴────────────────────┐
│  Serveur Bun — server/index.ts (un seul process, port 3000)     │
│  ├── Fichiers statiques du build Vite (dist/)                   │
│  ├── GET /health          → "ok"                                │
│  └── WS  /ws              → matchmaking, présence, relais       │
└─────────────────────────────────────────────────────────────────┘
```

Le serveur est **volontairement léger** : il ne connaît rien au gameplay. Il apparie les clients, diffuse la liste des visiteurs et **relaie les messages entre deux joueurs appariés** — toute la logique de jeu vit dans le navigateur.

### 🖥️ Côté web (client)

Tout le code client vit dans `src/` et est servi par trois pages HTML (build multi-pages Vite) :

| Page | Rôle |
| --- | --- |
| `index.html` | Le jeu : scène Babylon.js plein écran |
| `phone.html` | Banc d'essai du téléphone (GUI seule, navigation clavier) |
| `decathlon.html` | Démo autonome « fiche produit caméléon » (Nuit de l'Info) |

**Le musée 3D** (`src/Scenes/`, `src/Decor/`) :
- Chaque salle est un **modèle GLB** chargé et positionné selon `plan.png`, avec matériaux et lumières propres (`applyRoomSurfaces`, `Decor/lighting`).
- Les salles sont reliées par des **portails de téléportation** bidirectionnels (`PASSAGES` dans `Scenes/Museum.ts`) : un trigger au sol téléporte le joueur avec un cooldown de 700 ms, avec panneau « TP → » généré en `DynamicTexture`.
- **Station de Métro** : portails spéciaux avec secousse noire (`triggerBlackShake`) ; monter dans le wagon de l'Entrée = quitter le musée.
- Filet de sécurité : si le joueur tombe hors des sols (`y < -5`), il est ramené à l'Entrée.

**Le joueur et l'UI** (`src/player/`, `src/ui/`) : caméra et corps avec collisions, spawn après chargement des salles, écran de bienvenue, tutoriel, badge visiteur et **Mewsy**, le guide qui annonce la salle courante.

**Le téléphone en jeu** (`src/phone/`, `src/mini_games/`) : un rig 3D attaché à la caméra (`phoneRig`, `phoneButton`) ouvre une GUI PixiJS (`phoneGui/`) avec des apps et mini-jeux : **Blackjack, Snake, 2048, Petit Bac** (`mini_games/registry.ts`).

**Le client réseau** (`src/net/`) :
- `matchmaking.ts` : ouvre `ws(s)://…/ws`, envoie `join`, expose un `Link` (interface `send/close/open`) au jeu une fois apparié.
- `presence.ts` : connexion persistante qui annonce le nom du visiteur (stocké en `localStorage`, ex. « Visiteur 427 »), suit la salle courante et **reconnecte automatiquement** avec back-off exponentiel (2 s → 15 s).
- `searchScreen.ts` : écran PixiJS « Multijoueur » du téléphone — animation de recherche, message d'erreur clair si le serveur est absent (*« Lance le serveur du musée (bun run server) »*).

**PWA hors-ligne** : au build, le plugin Vite `offlineCache()` génère `sw.js` (pré-cache de tous les fichiers, version par empreinte FNV) ; `main.ts` l'enregistre en production sur contexte sécurisé.

### ⚙️ Côté serveur

Un **unique fichier** : `server/index.ts`, un process Bun qui fait tout sur le **port 3000** (`PORT` configurable).

**HTTP :**
- `GET /health` → `ok` (healthcheck, utilisé par le plugin Vite en dev)
- Tout le reste → fichiers statiques de `dist/` : protection path traversal (`..` bloqué avant et après `decodeURIComponent`), cache immutable 1 an pour `/assets/`, `no-cache` pour le reste, fallback SPA vers `index.html`, 404 explicite si le build est absent.

**WebSocket `/ws` — trois rôles :**

| Message (JSON, champ `t`) | Direction | Rôle |
| --- | --- | --- |
| `join { game }` | client → serveur | Rejoint la file d'attente d'une salle de jeu |
| `waiting` | serveur → client | En attente d'un adversaire |
| `matched { role }` | serveur → client | Apparié : `host` (premier arrivé) ou `guest` |
| `peer { data }` | les deux | Relais de messages de jeu entre les deux pairs appariés |
| `peer-left` | serveur → client | L'autre joueur s'est déconnecté |
| `presence { name }` | client → serveur | Annonce du nom du visiteur |
| `room { room }` | client → serveur | Le visiteur change de salle du musée |
| `visitors { you, visitors[] }` | serveur → client | Diffusion de la liste des visiteurs (id, nom, salle) |

- **Matchmaking** : une file d'attente par jeu (`waiting: Map<game, Client[]>`) ; dès qu'un second client `join`, l'un devient `host`, l'autre `guest`. Ensuite **tous les messages de jeu transitent par le serveur** (`peer` relayé au pair) — pas de WebRTC : la connexion reste le WebSocket du serveur.
- **Présence** : jusqu'à **64 visiteurs** (`MAX_VISITORS`) ; chaque changement (arrivée, nom, salle, déconnexion) rediffuse la liste complète à tous.

> 💡 Il n'y a **aucune base de données** : l'état (files d'attente, visiteurs) vit en mémoire, le temps du process. Redémarrer le serveur remet tout à zéro.

### Stack technique

| Couche | Techno |
| --- | --- |
| Rendu 3D (client) | Babylon.js 9 (`@babylonjs/core`, `@babylonjs/loaders`) |
| Téléphone & mini-jeux (client) | PixiJS 8 |
| Langage | TypeScript 5.9 |
| Build (client) | Vite 8 + service worker PWA |
| Serveur (statique + WebSocket) | Bun 1, aucun framework, aucune dépendance |
| Déploiement | Docker (`oven/bun:1-alpine`) |

### Structure du projet

```text
OneNightAtTheMewseum/
├── index.html                  # Page du jeu (client)
├── phone.html                  # Banc d'essai du téléphone (client)
├── decathlon.html              # Démo fiche produit caméléon (client)
├── sw.js                       # Template du service worker (complété au build)
├── vite.config.ts              # Build 3 pages + plugins matchmakingServer()/offlineCache()
├── src/                        # ═══ TOUT LE CLIENT ═══
│   ├── main.ts                 # Bootstrap : canvas, musique, scène du musée, sw.js
│   ├── Scenes/                 # Museum.ts (portails, salles GLB), Entree, Aquarium,
│   │                           #   Medecine, NouvelTechno, Spatial, Train, AI,
│   │                           #   Decathlon, museumLayout, productHotspots
│   ├── Decor/                  # Décor, éclairage, surfaces, metroRoom, trainRide
│   ├── player/                 # Joueur : caméra, collisions, téléportation
│   ├── phone/                  # phoneRig, phoneButton, phoneGui/, apps/
│   ├── mini_games/             # blackjack/, snake/, game_2048/, petit_bac/,
│   │                           #   registry.ts, modeMenu.ts, pixiGameApp.ts
│   ├── net/                    # CLIENT réseau : matchmaking.ts, presence.ts,
│   │                           #   link.ts, searchScreen.ts
│   ├── decathlon/              # Démo produit accessible (a11y, archetype, sizing…)
│   ├── ui/                     # welcome, tutorial, mewsy, visitorBadge
│   ├── audio/                  # Musique & sons
│   └── assets/                 # Modèles GLB, textures…
└── server/                     # ═══ TOUT LE SERVEUR ═══
    └── index.ts                # Bun : statique + /health + WS /ws (matchmaking,
                                #   présence, relais peer)
```

### Démarrage local

Prérequis : [Bun](https://bun.sh). En dev, tout est automatique :

```bash
cd OneNightAtTheMewseum
bun install

bun run dev
```

Le plugin Vite `matchmakingServer()` **démarre tout seul** `server/index.ts` avec Bun (port 3000), le redémarre quand vous modifiez `server/`, et le proxy `/ws` de Vite route les WebSocket vers lui. Un seul terminal suffit ; si Bun est absent, le plugin vous demande de lancer `bun run server` à la main.

Production (build + serveur unique sur le port 3000) :

```bash
bun run start          # = bun run build && bun run server
# → http://localhost:3000
```

Pour tester le multijoueur en local : ouvrez deux onglets sur la même adresse, choisissez « Multijoueur » sur le téléphone en jeu — les deux visiteurs sont appariés automatiquement.

### Déploiement Docker

```bash
cp .env.example .env   # NAME=onenightatthemewseum
docker compose up -d --build
```

L'image `oven/bun:1-alpine` compile le front avec Vite puis lance `server/index.ts`, qui sert **le jeu, les assets et le matchmaking sur le même port 3000**. Le `docker-compose.yml` fourni ajoute les labels Traefik (TLS) si vous déployez derrière votre instance.

| Variable | Rôle | Défaut |
| --- | --- | --- |
| `PORT` | Port d'écoute du serveur | `3000` |
| `NAME` | Nom des conteneurs / host Traefik (compose) | `onenightatthemewseum` |

### Contribuer

Les PR sont les bienvenues ! Idées : nouveaux mini-jeux sur le téléphone, nouvelles salles du musée, vrai P2P WebRTC à la place du relais serveur, meilleure adaptation mobile.

---

## 🇬🇧 English

### The concept

*One Night at the Mewseum* is a **3D museum you explore directly in your browser**, solo or with a friend. You play a visitor walking through themed rooms connected by teleport portals: **Entrance, Art & AI, Medicine, New Technologies, Space, Aquatic, Decathlon**, plus a hidden **Metro Station**. Your character carries an **in-game phone** used as the main interface: multiplayer matchmaking, real-time visitor presence, and **mini-games** (Blackjack, Snake, 2048, Petit Bac).

The project is deliberately split in two parts: the **web (client)** — all 3D rendering, UI and game logic — and the **server** — a minimal Bun service that serves the build and pairs players together.

### Architecture: web client ↔ server

```text
┌──────────────────── Browser (web client) ───────────────────────┐
│  index.html  →  src/main.ts                                     │
│  ├── Babylon.js: museum scene                                   │
│  │     GLB rooms aligned on plan.png, TP portals,               │
│  │     player (collisions, spawn), metro, decor, UI (Mewsy…)    │
│  ├── PixiJS: in-game phone                                      │
│  │     GUI, apps and mini-games (Blackjack, Snake, 2048, Petit  │
│  └── src/net/: network client                                   │
│        matchmaking.ts, presence.ts, searchScreen.ts             │
└──────────────┬─────────────────────────────┬────────────────────┘
        HTTP (pages, assets)              WebSocket /ws
┌──────────────┴─────────────────────────────┴────────────────────┐
│  Bun server — server/index.ts (single process, port 3000)       │
│  ├── Static files from the Vite build (dist/)                   │
│  ├── GET /health          → "ok"                                │
│  └── WS  /ws              → matchmaking, presence, relay        │
└─────────────────────────────────────────────────────────────────┘
```

The server is **intentionally thin**: it knows nothing about gameplay. It pairs clients, broadcasts the visitor list and **relays messages between two matched players** — all game logic lives in the browser.

### 🖥️ Web side (client)

All client code lives in `src/` and is served through three HTML pages (Vite multi-page build):

| Page | Purpose |
| --- | --- |
| `index.html` | The game: full-screen Babylon.js scene |
| `phone.html` | Phone test bench (GUI only, keyboard navigation) |
| `decathlon.html` | Standalone "chameleon product page" demo (Nuit de l'Info) |

**The 3D museum** (`src/Scenes/`, `src/Decor/`):
- Each room is a **GLB model** loaded and positioned according to `plan.png`, with its own materials and lights (`applyRoomSurfaces`, `Decor/lighting`).
- Rooms are connected by **bidirectional teleport portals** (`PASSAGES` in `Scenes/Museum.ts`): a floor trigger teleports the player with a 700 ms cooldown, with a "TP →" sign drawn in a `DynamicTexture`.
- **Metro Station**: dedicated portals with a black-shake effect (`triggerBlackShake`); boarding the Entrance wagon = leaving the museum.
- Safety net: if the player falls off the floors (`y < -5`), they are sent back to the Entrance.

**Player & UI** (`src/player/`, `src/ui/`): camera and body with collisions, spawned after the rooms load, welcome screen, tutorial, visitor badge and **Mewsy**, the guide that announces the current room.

**The in-game phone** (`src/phone/`, `src/mini_games/`): a 3D rig attached to the camera (`phoneRig`, `phoneButton`) opens a PixiJS GUI (`phoneGui/`) with apps and mini-games: **Blackjack, Snake, 2048, Petit Bac** (`mini_games/registry.ts`).

**The network client** (`src/net/`):
- `matchmaking.ts`: opens `ws(s)://…/ws`, sends `join`, exposes a `Link` (`send/close/open` interface) to the game once matched.
- `presence.ts`: persistent connection announcing the visitor's name (stored in `localStorage`, e.g. "Visiteur 427"), tracking the current room and **auto-reconnecting** with exponential back-off (2 s → 15 s).
- `searchScreen.ts`: the PixiJS "Multiplayer" screen on the phone — search animation, clear error message if the server is missing (*"Run the museum server (bun run server)"*).

**Offline PWA**: at build time, the `offlineCache()` Vite plugin generates `sw.js` (pre-cache of every file, FNV-fingerprint version); `main.ts` registers it in production on secure contexts.

### ⚙️ Server side

A **single file**: `server/index.ts`, one Bun process doing everything on **port 3000** (`PORT` configurable).

**HTTP:**
- `GET /health` → `ok` (healthcheck, used by the Vite plugin in dev)
- Everything else → static files from `dist/`: path-traversal protection (`..` blocked before and after `decodeURIComponent`), 1-year immutable cache for `/assets/`, `no-cache` for the rest, SPA fallback to `index.html`, explicit 404 when the build is missing.

**WebSocket `/ws` — three jobs:**

| Message (JSON, `t` field) | Direction | Purpose |
| --- | --- | --- |
| `join { game }` | client → server | Join a game queue |
| `waiting` | server → client | Waiting for an opponent |
| `matched { role }` | server → client | Paired: `host` (first in) or `guest` |
| `peer { data }` | both | Relays game messages between the two matched peers |
| `peer-left` | server → client | The other player disconnected |
| `presence { name }` | client → server | Announce the visitor's name |
| `room { room }` | client → server | Visitor moved to another museum room |
| `visitors { you, visitors[] }` | server → client | Broadcast of the visitor list (id, name, room) |

- **Matchmaking**: one queue per game (`waiting: Map<game, Client[]>`); as soon as a second client joins, one becomes `host`, the other `guest`. After that, **all game messages flow through the server** (`peer` relayed to the peer) — no WebRTC: the connection stays on the server's WebSocket.
- **Presence**: up to **64 visitors** (`MAX_VISITORS`); every change (join, name, room, disconnect) re-broadcasts the full list to everyone.

> 💡 There is **no database**: state (queues, visitors) lives in memory for the lifetime of the process. Restarting the server resets everything.

### Tech stack

| Layer | Technology |
| --- | --- |
| 3D rendering (client) | Babylon.js 9 (`@babylonjs/core`, `@babylonjs/loaders`) |
| Phone & mini-games (client) | PixiJS 8 |
| Language | TypeScript 5.9 |
| Build (client) | Vite 8 + PWA service worker |
| Server (static + WebSocket) | Bun 1, no framework, zero dependencies |
| Deployment | Docker (`oven/bun:1-alpine`) |

### Project structure

```text
OneNightAtTheMewseum/
├── index.html                  # Game page (client)
├── phone.html                  # Phone test bench (client)
├── decathlon.html              # Chameleon product page demo (client)
├── sw.js                       # Service worker template (filled in at build)
├── vite.config.ts              # 3-page build + matchmakingServer()/offlineCache() plugins
├── src/                        # ═══ THE WHOLE CLIENT ═══
│   ├── main.ts                 # Bootstrap: canvas, music, museum scene, sw.js
│   ├── Scenes/                 # Museum.ts (portals, GLB rooms), Entree, Aquarium,
│   │                           #   Medecine, NouvelTechno, Spatial, Train, AI,
│   │                           #   Decathlon, museumLayout, productHotspots
│   ├── Decor/                  # Decor, lighting, surfaces, metroRoom, trainRide
│   ├── player/                 # Player: camera, collisions, teleport
│   ├── phone/                  # phoneRig, phoneButton, phoneGui/, apps/
│   ├── mini_games/             # blackjack/, snake/, game_2048/, petit_bac/,
│   │                           #   registry.ts, modeMenu.ts, pixiGameApp.ts
│   ├── net/                    # NETWORK CLIENT: matchmaking.ts, presence.ts,
│   │                           #   link.ts, searchScreen.ts
│   ├── decathlon/              # Accessible product-page demo (a11y, archetype…)
│   ├── ui/                     # welcome, tutorial, mewsy, visitorBadge
│   ├── audio/                  # Music & sounds
│   └── assets/                 # GLB models, textures…
└── server/                     # ═══ THE WHOLE SERVER ═══
    └── index.ts                # Bun: static + /health + WS /ws (matchmaking,
                                #   presence, peer relay)
```

### Getting started locally

Prerequisite: [Bun](https://bun.sh). In dev, everything is automatic:

```bash
cd OneNightAtTheMewseum
bun install

bun run dev
```

The `matchmakingServer()` Vite plugin **automatically spawns** `server/index.ts` with Bun (port 3000), restarts it whenever you edit `server/`, and Vite's `/ws` proxy routes WebSockets to it. One terminal is enough; without Bun, the plugin tells you to run `bun run server` manually.

Production (build + single server on port 3000):

```bash
bun run start          # = bun run build && bun run server
# → http://localhost:3000
```

To test multiplayer locally: open two tabs on the same address, pick "Multiplayer" on the in-game phone — both visitors are matched automatically.

### Docker deployment

```bash
cp .env.example .env   # NAME=onenightatthemewseum
docker compose up -d --build
```

The `oven/bun:1-alpine` image builds the front-end with Vite, then runs `server/index.ts`, which serves **the game, assets and matchmaking on the same port 3000**. The bundled `docker-compose.yml` adds Traefik labels (TLS) if you deploy behind your own instance.

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | Server listening port | `3000` |
| `NAME` | Container / Traefik host name (compose) | `onenightatthemewseum` |

### Contributing

PRs are welcome! Ideas: new phone mini-games, new museum rooms, true WebRTC P2P instead of the server relay, better mobile support.

---

## 📄 License / Licence

MIT — see [LICENSE](LICENSE).
