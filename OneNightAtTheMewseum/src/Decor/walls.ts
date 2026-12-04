import { MeshBuilder, Scene, Vector3 } from '@babylonjs/core'
import { ROOM_BY_ID, type RoomId } from '../Scenes/museumLayout'
import { FLOOR_TOP_Y, flatMat } from './common'

type Side = 'west' | 'east' | 'north' | 'south'

/**
 * Toutes les parois des modèles GLB percées d'ouvertures donnant sur le vide
 * ou sur l'interstice entre deux salles. On les ferme avec un revêtement :
 * les rectangles de téléportation servent de seules portes entre les salles.
 */
const SEALED_WALLS: { room: RoomId; side: Side; color: string }[] = [
  // Entrée : portes d'entrée fermées (décor de portes posé par entree.ts) + mur sud
  { room: 'entree', side: 'west', color: '#e8e4d8' },
  { room: 'entree', side: 'south', color: '#e8e4d8' },
  // Progrès Spatiaux : ouverture ouest (mur plein côté Décathlon sur le plan) + ouverture nord
  { room: 'spatiaux', side: 'west', color: '#d9f2e4' },
  { room: 'spatiaux', side: 'north', color: '#d9f2e4' },
  // Progrès Médecine : ouvertures ouest, nord et sud (interstices / extérieur)
  { room: 'medecine', side: 'west', color: '#e2ecd0' },
  { room: 'medecine', side: 'north', color: '#e2ecd0' },
  { room: 'medecine', side: 'south', color: '#e2ecd0' },
]

const WALL_HEIGHT = 4.75 // du sol (0.1) jusqu'au plafond (≈ 4.85)
const LINER_THICKNESS = 0.12
const LINER_GAP = 0.06 // léger décalage pour éviter le z-fighting avec le mur GLB

/** Ferme toutes les ouvertures résiduelles des salles (murs « finis » partout). */
export function createMuseumWalls(scene: Scene): void {
  const centerY = FLOOR_TOP_Y + WALL_HEIGHT / 2

  for (const seal of SEALED_WALLS) {
    const room = ROOM_BY_ID.get(seal.room)!
    const isNorthSouth = seal.side === 'north' || seal.side === 'south'
    // Longueur couverte : entre les faces intérieures des murs perpendiculaires
    const length = isNorthSouth
      ? room.width - 2 * room.wallHalfX
      : room.depth - 2 * room.wallHalfZ

    let x: number
    let z: number
    switch (seal.side) {
      case 'west':
        x = room.center.x - room.width / 2 + room.wallHalfX + LINER_GAP
        z = room.center.z
        break
      case 'east':
        x = room.center.x + room.width / 2 - room.wallHalfX - LINER_GAP
        z = room.center.z
        break
      case 'north':
        x = room.center.x
        z = room.center.z + room.depth / 2 - room.wallHalfZ - LINER_GAP
        break
      case 'south':
        x = room.center.x
        z = room.center.z - room.depth / 2 + room.wallHalfZ + LINER_GAP
        break
    }

    const liner = isNorthSouth
      ? MeshBuilder.CreateBox(`seal_${seal.room}_${seal.side}`, {
          width: length,
          height: WALL_HEIGHT,
          depth: LINER_THICKNESS,
        }, scene)
      : MeshBuilder.CreateBox(`seal_${seal.room}_${seal.side}`, {
          width: LINER_THICKNESS,
          height: WALL_HEIGHT,
          depth: length,
        }, scene)
    liner.position = new Vector3(x, centerY, z)
    liner.material = flatMat(scene, `seal_${seal.room}_${seal.side}_mat`, seal.color)
    liner.checkCollisions = true
  }
}
