import { Scene } from '@babylonjs/core'
import { createAquariumDecor } from './aquarium'
import { createArtIADecor } from './artIA'
import { createDecathlonDecor } from './decathlon'
import { createEntreeDecor } from './entree'
import { createMedecineDecor } from './medecine'
import { createNouvelTechnoDecor } from './nouvelTechno'
import { createSpatialDecor } from './spatial'

/**
 * Crée tout le décor du musée (meubles, props et animations) salle par salle,
 * en reprenant l'iconographie de plan.png. À appeler une fois les salles chargées.
 */
export function createMuseumDecor(scene: Scene): void {
  createEntreeDecor(scene)
  createNouvelTechnoDecor(scene)
  createDecathlonDecor(scene)
  createArtIADecor(scene)
  createSpatialDecor(scene)
  createMedecineDecor(scene)
  createAquariumDecor(scene)
}
