import { MeshBuilder, Scene, Vector3, type Mesh } from '@babylonjs/core'
import { FLOOR_TOP_Y, flatMat } from './common'

/**
 * Décor de Nouvelles technologies : long présentoir rectangulaire avec
 * 5 bornes circulaires alignées et hologrammes en rotation, d'après plan.png.
 */
export function createNouvelTechnoDecor(scene: Scene): void {
  const CENTER_X = 40.75
  const CENTER_Z = 7.5

  // Grande plateforme rectangulaire (comme le cadre jaune sur plan.png)
  const platform = MeshBuilder.CreateBox(
    'techno_platform',
    { width: 28, height: 0.35, depth: 4.8 },
    scene,
  )
  platform.position = new Vector3(CENTER_X, FLOOR_TOP_Y + 0.175, CENTER_Z)
  platform.material = flatMat(scene, 'techno_platform_mat', '#d9c66a')
  platform.checkCollisions = true

  const podMat = flatMat(scene, 'techno_pod_mat', '#4a473a')
  const ringMat = flatMat(scene, 'techno_ring_mat', '#f2cf46', { emissive: 0.4 })
  const holoMat = flatMat(scene, 'techno_holo_mat', '#6be7ff', {
    emissive: 0.7,
    alpha: 0.75,
  })

  // 5 bornes circulaires alignées avec cube holographique flottant
  const holos: Mesh[] = []
  const xs = [29.75, 35.25, 40.75, 46.25, 51.75]
  xs.forEach((x, i) => {
    const pod = MeshBuilder.CreateCylinder(
      `techno_pod_${i}`,
      { diameter: 2.2, height: 0.85, tessellation: 24 },
      scene,
    )
    pod.position = new Vector3(x, FLOOR_TOP_Y + 0.77, CENTER_Z)
    pod.material = podMat
    pod.checkCollisions = true

    const ring = MeshBuilder.CreateCylinder(
      `techno_ring_${i}`,
      { diameter: 2.35, height: 0.12, tessellation: 24 },
      scene,
    )
    ring.position = new Vector3(x, FLOOR_TOP_Y + 1.24, CENTER_Z)
    ring.material = ringMat

    const holo = MeshBuilder.CreateBox(`techno_holo_${i}`, { size: 0.85 }, scene)
    holo.position = new Vector3(x, FLOOR_TOP_Y + 2.05, CENTER_Z)
    holo.material = holoMat
    holos.push(holo)
  })

  // Rotation lente des hologrammes
  let t = 0
  scene.onBeforeRenderObservable.add(() => {
    t += scene.getEngine().getDeltaTime() / 1000
    holos.forEach((h, i) => {
      h.rotation.y = t * 1.1 + i * 0.7
      h.rotation.x = t * 0.6 + i * 0.4
      h.position.y = FLOOR_TOP_Y + 2.05 + Math.sin(t * 2 + i) * 0.12
    })
  })
}
