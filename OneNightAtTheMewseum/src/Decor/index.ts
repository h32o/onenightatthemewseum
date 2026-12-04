import { Scene } from '@babylonjs/core'
import { createAquariumDecor } from './aquarium'
import { createArtIADecor } from './artIA'
import { createDecathlonDecor } from './decathlon'
import { createEntreeDecor } from './entree'
import { createMuseumLighting } from './lighting'
import { createMedecineDecor } from './medecine'
import { createMetroRoom } from './metroRoom'
import { createMuseumWalls } from './walls'
import { createNouvelTechnoDecor } from './nouvelTechno'
import { createSpatialDecor } from './spatial'

/**
 * Crée toute la finition du musée : d'abord les murs (fermeture de toutes
 * les ouvertures résiduelles des GLB), l'éclairage de toutes les salles,
 * puis le décor salle par salle (meubles, props et animations) en reprenant
 * l'iconographie de plan.png, et la salle Station de Métro à l'ouest.
 * À appeler une fois les salles chargées.
 */
export function createMuseumDecor(scene: Scene): void {
  createMuseumWalls(scene)
  createMuseumLighting(scene)
  createMetroRoom(scene)

  createEntreeDecor(scene)
  createNouvelTechnoDecor(scene)
  createDecathlonDecor(scene)
  createArtIADecor(scene)
  createSpatialDecor(scene)
  createMedecineDecor(scene)
  createAquariumDecor(scene)
}
