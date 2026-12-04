import { Vector3 } from '@babylonjs/core'

// ── Agencement d'après plan.png (vue de dessus : X → est/droite, Z → nord/haut) ──
//
// Grille 3 × 4 (chaque colonne ≈ 20m, chaque rangée ≈ 20m, espacement 0.5m entre murs) :
//
//   Z=81.5 ┌──────────┬────────────────────┐
//          │ Progrès  │    Découvertes     │
//          │ Médecine │    aquatiques      │
//          │ 20 × 20  │     40 × 20        │
//   Z=61.0 ├──────────┴─────────┬──────────┤
//          │                    │          │
//          │      Art IA        │ Progrès  │
//          │      40 × 20       │ Spatiaux │
//   Z=40.5 ├──────────┬─────────┤ 20 × 40  │
//          │          │         │ (pivotée │
//          │  Entrée  │Décathlon│  scaleZ2)│
//          │  20 × 40 │ 20 × 20 │          │
//   Z=20.0 │ (pivotée ├─────────┴──────────┤
//          │ scaleZ2) │     Nouvelles      │
//          │          │    technologies    │
//          │          │      40 × 20       │
//   Z=0.0  └──────────┴────────────────────┘
//         X=0       X=20.5    X=41.0     X=61.0

export type RoomId =
  | 'entree'
  | 'art-ia'
  | 'medecine'
  | 'aquatiques'
  | 'spatiaux'
  | 'decathlon'
  | 'nouvel-techno'

export interface RoomConfig {
  id: RoomId
  name: string
  labelLines: string[]
  color: string
  url: string
  center: Vector3
  /** Dimensions monde (largeur X, profondeur Z) */
  width: number
  depth: number
  /** Demi-épaisseur des murs en X et Z (0.2 si l'axe est scalé ×2, sinon 0.1) */
  wallHalfX: number
  wallHalfZ: number
  rotationY?: number
  scaling?: Vector3
}

const ROOM_EDGE = 0.4

export function roomAt(position: Vector3): RoomId | null {
  for (const room of ROOMS) {
    if (Math.abs(position.x - room.center.x) > room.width / 2 - ROOM_EDGE) continue
    if (Math.abs(position.z - room.center.z) > room.depth / 2 - ROOM_EDGE) continue
    return room.id
  }

  return null
}

export const ROOMS: RoomConfig[] = [
  {
    id: 'entree',
    name: 'Entrée',
    labelLines: ['Entrée'],
    color: '#e8e4d8',
    url: new URL('../assets/scenes3d/Entree.glb', import.meta.url).href,
    center: new Vector3(10, 0, 20.25),
    width: 20,
    depth: 40,
    wallHalfX: 0.2,
    wallHalfZ: 0.1,
    // Entree.glb fait 40×10 : -90° place les portes d'entrée à l'ouest et le fond au nord
    rotationY: -Math.PI / 2,
    scaling: new Vector3(1, 1, 2),
  },
  {
    id: 'nouvel-techno',
    name: 'Nouvelles technologies',
    labelLines: ['Nouvelles', 'technologies'],
    color: '#f2e07b',
    url: new URL('../assets/scenes3d/Grande.glb', import.meta.url).href,
    center: new Vector3(40.75, 0, 10),
    width: 40,
    depth: 20,
    wallHalfX: 0.1,
    wallHalfZ: 0.1,
  },
  {
    id: 'decathlon',
    name: 'Décathlon',
    labelLines: ['Décathlon'],
    color: '#e86f61',
    url: new URL('../assets/scenes3d/Decat.glb', import.meta.url).href,
    center: new Vector3(30.5, 0, 30.5),
    width: 20,
    depth: 20,
    wallHalfX: 0.1,
    wallHalfZ: 0.1,
  },
  {
    id: 'art-ia',
    name: 'Art IA',
    labelLines: ['Art IA'],
    color: '#b07cc6',
    url: new URL('../assets/scenes3d/Grande.glb', import.meta.url).href,
    center: new Vector3(20.25, 0, 51.0),
    width: 40,
    depth: 20,
    wallHalfX: 0.1,
    wallHalfZ: 0.1,
  },
  {
    id: 'spatiaux',
    name: 'Progrès Spatiaux',
    labelLines: ['Progrès', 'Spatiaux'],
    color: '#76c79a',
    url: new URL('../assets/scenes3d/Spatial.glb', import.meta.url).href,
    center: new Vector3(51.0, 0, 40.75),
    width: 20,
    depth: 40,
    wallHalfX: 0.2,
    wallHalfZ: 0.1,
    rotationY: -Math.PI / 2,
    scaling: new Vector3(1, 1, 2),
  },
  {
    id: 'medecine',
    name: 'Progrès Médecine',
    labelLines: ['Progrès', 'Médecine'],
    color: '#9ead63',
    url: new URL('../assets/scenes3d/Medecine.glb', import.meta.url).href,
    center: new Vector3(10, 0, 71.5),
    width: 20,
    depth: 20,
    wallHalfX: 0.1,
    wallHalfZ: 0.1,
    // 180° place la porte latérale (Mur.005) à l'est vers Découvertes aquatiques
    rotationY: Math.PI,
  },
  {
    id: 'aquatiques',
    name: 'Découvertes aquatiques',
    labelLines: ['Découvertes', 'aquatiques'],
    color: '#56a8d8',
    url: new URL('../assets/scenes3d/Grande.glb', import.meta.url).href,
    center: new Vector3(40.75, 0, 71.5),
    width: 40,
    depth: 20,
    wallHalfX: 0.1,
    wallHalfZ: 0.1,
  },
]

export const ROOM_BY_ID = new Map<RoomId, RoomConfig>(ROOMS.map((r) => [r.id, r]))
