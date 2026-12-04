import { MeshBuilder, Scene, TransformNode, Vector3 } from '@babylonjs/core'
import { FLOOR_TOP_Y, flatMat } from './common'
import { createVellumbra } from './vellumbra'
import { createChainsawFish } from './chainsawFish'
import { createBombFish } from './bombFish'

/**
 * Décor de Découvertes aquatiques : grand aquarium central vitré avec
 * socle, sable, eau et poissons animés, d'après plan.png.
 */
export function createAquariumDecor(scene: Scene): void {
  const TANK_X = 40.75
  const TANK_Z = 71.5
  const TANK_W = 22
  const TANK_D = 5.4
  const SWIM_MIN = TANK_X - TANK_W / 2 + 2.2
  const SWIM_MAX = TANK_X + TANK_W / 2 - 2.2

  // Socle de l'aquarium
  const plinth = MeshBuilder.CreateBox(
    'aqua_plinth',
    { width: TANK_W + 0.6, height: 0.6, depth: TANK_D + 0.6 },
    scene,
  )
  plinth.position = new Vector3(TANK_X, FLOOR_TOP_Y + 0.3, TANK_Z)
  plinth.material = flatMat(scene, 'aqua_plinth_mat', '#233b4d')
  plinth.checkCollisions = true

  // Sable au fond du bassin
  const sand = MeshBuilder.CreateBox(
    'aqua_sand',
    { width: TANK_W - 0.3, height: 0.25, depth: TANK_D - 0.3 },
    scene,
  )
  sand.position = new Vector3(TANK_X, FLOOR_TOP_Y + 0.72, TANK_Z)
  sand.material = flatMat(scene, 'aqua_sand_mat', '#d9c79a')

  // Volume d'eau translucide
  const water = MeshBuilder.CreateBox(
    'aqua_water',
    { width: TANK_W - 0.4, height: 2.6, depth: TANK_D - 0.4 },
    scene,
  )
  water.position = new Vector3(TANK_X, FLOOR_TOP_Y + 2.15, TANK_Z)
  water.material = flatMat(scene, 'aqua_water_mat', '#1e6fa8', {
    emissive: 0.2,
    alpha: 0.45,
  })

  // Parois vitrées (collision active pour empêcher d'entrer dans le bassin)
  const glass = MeshBuilder.CreateBox(
    'aqua_glass',
    { width: TANK_W, height: 2.9, depth: TANK_D },
    scene,
  )
  glass.position = new Vector3(TANK_X, FLOOR_TOP_Y + 2.05, TANK_Z)
  glass.material = flatMat(scene, 'aqua_glass_mat', '#bfe6f5', { alpha: 0.2 })
  glass.checkCollisions = true

  // Poissons qui nagent en va-et-vient dans le bassin
  const fishMat = flatMat(scene, 'aqua_fish_mat', '#1b354d')
  const specs = [
    { y: FLOOR_TOP_Y + 2.1, z: TANK_Z - 0.9, speed: 0.22, offset: 0 },
    { y: FLOOR_TOP_Y + 2.5, z: TANK_Z + 0.8, speed: 0.18, offset: 0.8 },
    { y: FLOOR_TOP_Y + 1.6, z: TANK_Z + 0.1, speed: 0.25, offset: 1.4 },
  ]

  const fishes: { root: TransformNode; speed: number; offset: number }[] = []
  specs.forEach((s, i) => {
    const root = new TransformNode(`aqua_fish_${i}`, scene)
    root.position = new Vector3(TANK_X, s.y, s.z)

    const body = MeshBuilder.CreateSphere(
      `aqua_fish_body_${i}`,
      { diameter: 1, segments: 10 },
      scene,
    )
    body.scaling = new Vector3(1.8, 0.65, 0.45)
    body.parent = root
    body.material = fishMat

    const tail = MeshBuilder.CreateCylinder(
      `aqua_fish_tail_${i}`,
      { diameterTop: 0, diameterBottom: 0.75, height: 0.65, tessellation: 3 },
      scene,
    )
    tail.rotation.z = Math.PI / 2
    tail.position.x = -1.15
    tail.parent = root
    tail.material = fishMat

    fishes.push({ root, speed: s.speed, offset: s.offset })
  })

  let t = 0
  scene.onBeforeRenderObservable.add(() => {
    t += scene.getEngine().getDeltaTime() / 1000
    for (const fish of fishes) {
      const phase = t * fish.speed + fish.offset
      const u = phase % 2
      const tri = u < 1 ? u : 2 - u
      fish.root.position.x = SWIM_MIN + (SWIM_MAX - SWIM_MIN) * tri
      fish.root.rotation.y = (u < 1 ? 0 : Math.PI) + Math.sin(phase * Math.PI * 10) * 0.08
    }
  })

  // Le grand poisson abyssal « Vellumbra abyssicola » rejoint le bassin
  createVellumbra(scene, new Vector3(TANK_X, FLOOR_TOP_Y + 2.0, TANK_Z), SWIM_MIN + 6.4, SWIM_MAX - 6.2)

  // Le poisson-tronçonneuse nage dans le couloir nord du bassin
  createChainsawFish(scene, new Vector3(TANK_X, FLOOR_TOP_Y + 2.1, TANK_Z + 1.4), SWIM_MIN + 2, SWIM_MAX - 2)

  // Le poisson-bombe violet patrouille le couloir sud du bassin
  createBombFish(scene, new Vector3(TANK_X, FLOOR_TOP_Y + 1.9, TANK_Z - 1.6), SWIM_MIN + 4, SWIM_MAX - 4)
}
