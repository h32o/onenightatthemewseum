import { MeshBuilder, Scene, Vector3 } from '@babylonjs/core'
import { FLOOR_TOP_Y, flatMat } from './common'

/**
 * Décor de Progrès Médecine : zone technique hachurée côté ouest avec
 * 4 cylindres médicaux (vitrine/pods) alignés du sud au nord, comme sur plan.png.
 */
export function createMedecineDecor(scene: Scene): void {
  // Estrade de la bande ouest (zone hachurée du plan)
  const zone = MeshBuilder.CreateBox(
    'medecine_zone',
    { width: 4.8, height: 0.12, depth: 18.2 },
    scene,
  )
  zone.position = new Vector3(2.8, FLOOR_TOP_Y + 0.06, 71.5)
  zone.material = flatMat(scene, 'medecine_zone_mat', '#7c8b47')

  const baseMat = flatMat(scene, 'medecine_pod_base_mat', '#4d592b')
  const glassMat = flatMat(scene, 'medecine_pod_glass_mat', '#d6f5e3', {
    emissive: 0.2,
    alpha: 0.35,
  })
  const coreWhite = flatMat(scene, 'medecine_core_white', '#f2efe4', { emissive: 0.25 })
  const coreRed = flatMat(scene, 'medecine_core_red', '#c93c30', { emissive: 0.25 })

  // 4 colonnes/pods médicaux correspondant aux 4 cercles sur plan.png
  const zPositions = [64.8, 69.25, 73.75, 78.2]
  zPositions.forEach((z, i) => {
    const base = MeshBuilder.CreateCylinder(
      `medecine_pod_base_${i}`,
      { diameter: 2.6, height: 0.5, tessellation: 24 },
      scene,
    )
    base.position = new Vector3(2.8, FLOOR_TOP_Y + 0.37, z)
    base.material = baseMat
    base.checkCollisions = true

    const glass = MeshBuilder.CreateCylinder(
      `medecine_pod_glass_${i}`,
      { diameter: 2.2, height: 2.4, tessellation: 24 },
      scene,
    )
    glass.position = new Vector3(2.8, FLOOR_TOP_Y + 1.82, z)
    glass.material = glassMat
    glass.checkCollisions = true

    const cap = MeshBuilder.CreateCylinder(
      `medecine_pod_cap_${i}`,
      { diameter: 2.6, height: 0.35, tessellation: 24 },
      scene,
    )
    cap.position = new Vector3(2.8, FLOOR_TOP_Y + 3.18, z)
    cap.material = baseMat

    // Gélule médicale exposée à l'intérieur du pod
    const pill = MeshBuilder.CreateCapsule(
      `medecine_pill_${i}`,
      { radius: 0.35, height: 1.3 },
      scene,
    )
    pill.position = new Vector3(2.8, FLOOR_TOP_Y + 1.82, z)
    pill.rotation.z = Math.PI / 6
    pill.material = i % 2 === 0 ? coreWhite : coreRed
  })
}
