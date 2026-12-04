import {
  Color3,
  MeshBuilder,
  Quaternion,
  Scene,
  TransformNode,
  Vector3,
} from '@babylonjs/core'
import { FLOOR_TOP_Y, flatMat } from './common'

/**
 * Décor de Progrès Médecine : zone technique hachurée côté ouest avec
 * 4 cylindres médicaux (vitrines/pods) alignés du sud au nord, comme sur
 * plan.png, et un virus holographique lumineux en suspension au centre.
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

  // ── Virus holographique en suspension au centre de la salle ──
  // Socle projecteur : sans lui l'hologramme flotte sans rien en dessous et
  // ressemble a un objet oublie en l'air plutot qu'a une projection.
  const projector = MeshBuilder.CreateCylinder(
    'medecine_projector',
    { diameterTop: 1.5, diameterBottom: 2, height: 0.42, tessellation: 40 },
    scene,
  )
  projector.position = new Vector3(10, FLOOR_TOP_Y + 0.21, 71.5)
  projector.material = flatMat(scene, 'medecine_projector_mat', '#1b2128')
  projector.checkCollisions = true

  const lens = MeshBuilder.CreateCylinder(
    'medecine_projector_lens',
    { diameter: 1.15, height: 0.06, tessellation: 40 },
    scene,
  )
  lens.position = new Vector3(10, FLOOR_TOP_Y + 0.44, 71.5)
  lens.material = flatMat(scene, 'medecine_projector_lens_mat', '#5ff0cf', { emissive: 0.9 })

  const beam = MeshBuilder.CreateCylinder(
    'medecine_projector_beam',
    { diameterTop: 1.8, diameterBottom: 1.05, height: 0.62, tessellation: 32 },
    scene,
  )
  beam.position = new Vector3(10, FLOOR_TOP_Y + 0.78, 71.5)
  beam.material = flatMat(scene, 'medecine_projector_beam_mat', '#5ff0cf', {
    emissive: 0.5,
    alpha: 0.1,
  })
  beam.isPickable = false

  const virusRoot = new TransformNode('medecine_virus', scene)
  virusRoot.position = new Vector3(10, 2.7, 71.5)

  const capsidMat = flatMat(scene, 'virus_capsid_mat', '#9c59d1', { emissive: 0.5, alpha: 0.55 })
  const envelopeMat = flatMat(scene, 'virus_envelope_mat', '#5ff0cf', { emissive: 0.25, alpha: 0.12 })
  const coreMat = flatMat(scene, 'virus_core_mat', '#ff3d7f', { emissive: 1.2 })
  const spikeMat = flatMat(scene, 'virus_spike_mat', '#ffd98a', { emissive: 0.8 })

  // Capside icosaédrique + enveloppe translucide + cœur ARN lumineux
  const capsid = MeshBuilder.CreateIcoSphere('virus_capsid', { radius: 0.8, subdivisions: 1 }, scene)
  capsid.material = capsidMat
  capsid.parent = virusRoot

  const envelope = MeshBuilder.CreateSphere('virus_envelope', { diameter: 1.9, segments: 24 }, scene)
  envelope.material = envelopeMat
  envelope.parent = virusRoot

  const core = MeshBuilder.CreateSphere('virus_core', { diameter: 0.55, segments: 16 }, scene)
  core.material = coreMat
  core.parent = virusRoot

  // 16 spicules (tige + bout arrondi) répartis en sphère de Fibonacci
  const up = new Vector3(0, 1, 0)
  for (let k = 0; k < 16; k++) {
    const y = 1 - (k / 15) * 2
    const r = Math.sqrt(Math.max(0, 1 - y * y))
    const theta = k * Math.PI * (3 - Math.sqrt(5))
    const dir = new Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r)

    const stem = MeshBuilder.CreateCylinder(`virus_stem_${k}`, {
      diameterTop: 0.05,
      diameterBottom: 0.09,
      height: 0.45,
      tessellation: 10,
    }, scene)
    stem.position = dir.scale(1.0)
    const quat = new Quaternion()
    Quaternion.FromUnitVectorsToRef(up, dir, quat)
    stem.rotationQuaternion = quat
    stem.material = spikeMat
    stem.parent = virusRoot

    const tip = MeshBuilder.CreateSphere(`virus_tip_${k}`, { diameter: 0.22, segments: 12 }, scene)
    tip.position = dir.scale(1.45)
    tip.material = spikeMat
    tip.parent = virusRoot
  }

  // rotation lente + pulsation de la capsid + légère lévitation
  let t = 0
  scene.onBeforeRenderObservable.add(() => {
    const dt = scene.getEngine().getDeltaTime() / 1000
    t += dt
    virusRoot.rotation.y += dt * 0.5
    virusRoot.position.y = 2.7 + Math.sin(t * 1.1) * 0.12
    capsidMat.emissiveColor = Color3.FromHexString('#9c59d1').scale(0.4 + 0.3 * (0.5 + 0.5 * Math.sin(t * 2.4)))
  })
}
