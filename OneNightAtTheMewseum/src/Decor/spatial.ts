import { MeshBuilder, Scene, Vector3 } from '@babylonjs/core'
import { FLOOR_TOP_Y, flatMat } from './common'

/**
 * Décor de Progrès Spatiaux : grande fusée centrale sur son pas de tir
 * (avec hublot central, coiffe et ailerons) d'après plan.png.
 */
export function createSpatialDecor(scene: Scene): void {
  const CX = 51.0
  const CZ = 40.75

  // Pas de tir circulaire
  const pad = MeshBuilder.CreateCylinder(
    'spatial_pad',
    { diameter: 7.4, height: 0.24, tessellation: 32 },
    scene,
  )
  pad.position = new Vector3(CX, FLOOR_TOP_Y + 0.12, CZ)
  pad.material = flatMat(scene, 'spatial_pad_mat', '#9aa8a0')

  // Tuyère / réacteur lumineux sous la fusée
  const nozzle = MeshBuilder.CreateCylinder(
    'spatial_nozzle',
    { diameterTop: 1.1, diameterBottom: 1.6, height: 0.6, tessellation: 20 },
    scene,
  )
  nozzle.position = new Vector3(CX, FLOOR_TOP_Y + 0.54, CZ)
  nozzle.material = flatMat(scene, 'spatial_nozzle_mat', '#4d5c55', { emissive: 0.15 })
  nozzle.checkCollisions = true

  // Corps principal de la fusée
  const body = MeshBuilder.CreateCylinder(
    'spatial_body',
    { diameter: 2.3, height: 2.6, tessellation: 24 },
    scene,
  )
  body.position = new Vector3(CX, FLOOR_TOP_Y + 2.1, CZ)
  body.material = flatMat(scene, 'spatial_body_mat', '#dfe9e3')
  body.checkCollisions = true

  // Hublot vert foncé (comme l'ovale central sur plan.png)
  const porthole = MeshBuilder.CreateSphere(
    'spatial_porthole',
    { diameter: 0.9, segments: 12 },
    scene,
  )
  porthole.scaling = new Vector3(0.3, 1.1, 0.7)
  porthole.position = new Vector3(CX - 1.1, FLOOR_TOP_Y + 2.3, CZ)
  porthole.material = flatMat(scene, 'spatial_porthole_mat', '#295740', { emissive: 0.25 })

  // Coiffe conique verte
  const nose = MeshBuilder.CreateCylinder(
    'spatial_nose',
    { diameterTop: 0, diameterBottom: 2.3, height: 1.35, tessellation: 24 },
    scene,
  )
  nose.position = new Vector3(CX, FLOOR_TOP_Y + 4.07, CZ)
  nose.material = flatMat(scene, 'spatial_nose_mat', '#4b9e72')
  nose.checkCollisions = true

  // 4 ailerons autour de la base
  const finMat = flatMat(scene, 'spatial_fin_mat', '#2f7050')
  for (let k = 0; k < 4; k++) {
    const angle = (k * Math.PI) / 2 + Math.PI / 4
    const fin = MeshBuilder.CreateBox(
      `spatial_fin_${k}`,
      { width: 1.4, height: 1.6, depth: 0.18 },
      scene,
    )
    fin.position = new Vector3(
      CX + Math.cos(angle) * 1.55,
      FLOOR_TOP_Y + 1.1,
      CZ + Math.sin(angle) * 1.55,
    )
    fin.rotation.y = -angle
    fin.material = finMat
    fin.checkCollisions = true
  }
}
