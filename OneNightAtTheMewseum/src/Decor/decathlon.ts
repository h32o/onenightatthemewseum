import { MeshBuilder, Scene, Vector3 } from '@babylonjs/core'
import { FLOOR_TOP_Y, flatMat } from './common'
import { createAetherBike } from './aether'
import { createKubikTent } from './kubik'
import { createVoltaShoe } from './shoe'

/**
 * Décor de Décathlon : espace « sport & outdoor du futur » avec le vélo
 * volant AETHER R2 au centre, la chaussure concept VOLTA V1 et la
 * tente-cube KUBIK ONE déployée.
 */
export function createDecathlonDecor(scene: Scene): void {
  // ── Vélo AETHER R2 au centre, sur un podium circulaire ──
  const bikePlinth = MeshBuilder.CreateCylinder(
    'decathlon_bike_plinth',
    { diameter: 5, height: 0.3, tessellation: 48 },
    scene,
  )
  bikePlinth.position = new Vector3(30.5, FLOOR_TOP_Y + 0.15, 30.5)
  bikePlinth.material = flatMat(scene, 'decathlon_bike_plinth_mat', '#241a19')
  bikePlinth.checkCollisions = true

  const bikeRing = MeshBuilder.CreateCylinder(
    'decathlon_bike_ring',
    { diameter: 5.3, height: 0.08, tessellation: 48 },
    scene,
  )
  bikeRing.position = new Vector3(30.5, FLOOR_TOP_Y + 0.34, 30.5)
  bikeRing.material = flatMat(scene, 'decathlon_bike_ring_mat', '#c23b2e', { emissive: 0.35 })

  createAetherBike(scene, new Vector3(30.5, FLOOR_TOP_Y + 0.3, 30.5), -Math.PI / 2 + 0.35)

  // ── Chaussure concept VOLTA V1 (sud-ouest) ──
  const shoePlinth = MeshBuilder.CreateCylinder(
    'decathlon_shoe_plinth',
    { diameter: 2.5, height: 0.5, tessellation: 32 },
    scene,
  )
  shoePlinth.position = new Vector3(25.2, FLOOR_TOP_Y + 0.25, 36.4)
  shoePlinth.material = flatMat(scene, 'decathlon_shoe_plinth_mat', '#2a2333')
  shoePlinth.checkCollisions = true

  const shoeRing = MeshBuilder.CreateCylinder(
    'decathlon_shoe_ring',
    { diameter: 2.7, height: 0.1, tessellation: 32 },
    scene,
  )
  shoeRing.position = new Vector3(25.2, FLOOR_TOP_Y + 0.58, 36.4)
  shoeRing.material = flatMat(scene, 'decathlon_shoe_ring_mat', '#2ef0ff', { emissive: 0.7 })

  createVoltaShoe(scene, new Vector3(25.2, FLOOR_TOP_Y + 1.7, 36.4))

  // ── Tente-cube KUBIK ONE déployée (sud-est) ──
  const tentPad = MeshBuilder.CreateBox(
    'decathlon_tent_pad',
    { width: 4.6, height: 0.06, depth: 4.2 },
    scene,
  )
  tentPad.position = new Vector3(36.2, FLOOR_TOP_Y + 0.03, 25.6)
  tentPad.material = flatMat(scene, 'decathlon_tent_pad_mat', '#4a3f34')
  createKubikTent(scene, new Vector3(36.2, FLOOR_TOP_Y + 0.06, 25.6), -2.4)
}
