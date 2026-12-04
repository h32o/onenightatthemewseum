import { MeshBuilder, Scene, TransformNode, Vector3 } from '@babylonjs/core'
import { FLOOR_TOP_Y, flatMat } from './common'

/**
 * Décor de Progrès Spatiaux : immense fusée exposée à l'horizontale sur
 * toute la longueur de la salle (~31 m du sud au nord, d'après plan.png),
 * posée sur 4 berceaux d'assemblage avec nez ogival, hublot allongé,
 * ailerons delta et tuyères lumineuses.
 */
export function createSpatialDecor(scene: Scene): void {
  const CX = 51.0
  const CZ = 40.75
  const AXIS_Y = FLOOR_TOP_Y + 2.55 // centre à y = 2.65 (haut à 4.25, sous le plafond 4.85)

  const rocket = new TransformNode('spatial_rocket', scene)
  rocket.position = new Vector3(CX, AXIS_Y, CZ)

  const hullMat = flatMat(scene, 'spatial_hull_mat', '#d6e7dd')
  const bandMat = flatMat(scene, 'spatial_band_mat', '#4b9e72')
  const finMat = flatMat(scene, 'spatial_fin_mat', '#2f7050')
  const darkMat = flatMat(scene, 'spatial_dark_mat', '#1f332a')
  const windowMat = flatMat(scene, 'spatial_window_mat', '#162b22', { emissive: 0.25 })
  const cradleMat = flatMat(scene, 'spatial_cradle_mat', '#5e6b64')
  const glowMat = flatMat(scene, 'spatial_thruster_glow', '#58d8ff', { emissive: 1.2 })

  // ── Profil complet de la fusée par révolution (axe Y local → couché sur +Z) ──
  // Longueur totale du corps principal : z local -13.5 (arrière) → +15.8 (pointe nord) = 29,3 m
  const profile: Vector3[] = [
    new Vector3(0.95, -13.5, 0),  // arrière du cône moteur
    new Vector3(1.25, -12.0, 0),
    new Vector3(1.55, -10.0, 0),  // début du fuselage principal
    new Vector3(1.62, -4.0, 0),
    new Vector3(1.62, 5.5, 0),    // fin du cylindre principal
    new Vector3(1.50, 8.2, 0),    // début de l'ogive (coiffe)
    new Vector3(1.22, 10.8, 0),
    new Vector3(0.82, 13.0, 0),
    new Vector3(0.36, 14.7, 0),
    new Vector3(0.02, 15.8, 0),   // pointe avant (nord)
  ]
  const hull = MeshBuilder.CreateLathe(
    'spatial_hull',
    { shape: profile, tessellation: 32, sideOrientation: 2 },
    scene,
  )
  hull.rotation.x = Math.PI / 2 // +Y local → +Z monde (pointe vers le nord)
  hull.material = hullMat
  hull.parent = rocket
  hull.checkCollisions = true

  // ── Bagues de séparation d'étages (comme la ligne de coiffe sur plan.png) ──
  for (const [i, z] of [-10.0, -2.5, 6.2].entries()) {
    const ring = MeshBuilder.CreateCylinder(
      `spatial_ring_${i}`,
      { diameter: 3.32, height: 0.35, tessellation: 32 },
      scene,
    )
    ring.rotation.x = Math.PI / 2
    ring.position.z = z
    ring.material = bandMat
    ring.parent = rocket
  }

  // ── Hublot / baie allongée vert foncé (comme l'ovale central sur plan.png) ──
  for (const [i, side] of [-1, 1].entries()) {
    const win = MeshBuilder.CreateSphere(
      `spatial_window_side_${i}`,
      { diameter: 1, segments: 18 },
      scene,
    )
    win.scaling = new Vector3(0.35, 1.05, 7.2)
    win.position.set(side * 1.52, 0.1, 0.5)
    win.material = windowMat
    win.parent = rocket
  }
  const topWin = MeshBuilder.CreateSphere(
    'spatial_window_top',
    { diameter: 1, segments: 18 },
    scene,
  )
  topWin.scaling = new Vector3(1.1, 0.35, 7.2)
  topWin.position.set(0, 1.52, 0.5)
  topWin.material = windowMat
  topWin.parent = rocket

  // ── 3 tuyères arrière (moteur central + 2 boosters latéraux) ──
  const nozzleSpecs: [number, number, number, number][] = [
    [0, 0, 1.35, 1.9],
    [-0.95, 0, 0.9, 1.45],
    [0.95, 0, 0.9, 1.45],
  ]
  nozzleSpecs.forEach(([nx, ny, dBot, len], i) => {
    const nozzle = MeshBuilder.CreateCylinder(
      `spatial_nozzle_${i}`,
      { diameterTop: dBot * 0.62, diameterBottom: dBot, height: len, tessellation: 20 },
      scene,
    )
    nozzle.rotation.x = Math.PI / 2
    nozzle.position.set(nx, ny, -13.5 - len / 2 + 0.25)
    nozzle.material = darkMat
    nozzle.parent = rocket
    nozzle.checkCollisions = true

    const glow = MeshBuilder.CreateCylinder(
      `spatial_nozzle_glow_${i}`,
      { diameter: dBot * 0.78, height: 0.08, tessellation: 20 },
      scene,
    )
    glow.rotation.x = Math.PI / 2
    glow.position.set(nx, ny, -13.5 - len + 0.32)
    glow.material = glowMat
    glow.parent = rocket
  })

  // ── Ailerons arrière en delta (2 grands latéraux + dérive dorsale) ──
  for (const side of [-1, 1] as const) {
    const fin = MeshBuilder.CreateBox(
      `spatial_fin_lat_${side}`,
      { width: 3.0, height: 0.22, depth: 5.8 },
      scene,
    )
    fin.position.set(side * 2.55, -0.15, -11.4)
    fin.rotation.y = side * -0.32 // flèche vers l'arrière
    fin.material = finMat
    fin.parent = rocket
    fin.checkCollisions = true
  }
  const dorsalFin = MeshBuilder.CreateBox(
    'spatial_fin_dorsal',
    { width: 0.22, height: 1.6, depth: 4.2 },
    scene,
  )
  dorsalFin.position.set(0, 1.05, -11.6)
  dorsalFin.rotation.x = 0.24
  dorsalFin.material = finMat
  dorsalFin.parent = rocket

  // ── 4 berceaux de maintien au sol sur toute la longueur ──
  for (const [i, dz] of [-9.5, -3.0, 3.5, 9.5].entries()) {
    const zWorld = CZ + dz
    // Socle au sol
    const foot = MeshBuilder.CreateBox(
      `spatial_cradle_foot_${i}`,
      { width: 4.6, height: 0.3, depth: 1.1 },
      scene,
    )
    foot.position.set(CX, FLOOR_TOP_Y + 0.15, zWorld)
    foot.material = cradleMat
    foot.checkCollisions = true

    // Deux montants latéraux qui soutiennent le fuselage
    for (const side of [-1, 1] as const) {
      const strut = MeshBuilder.CreateBox(
        `spatial_cradle_strut_${i}_${side}`,
        { width: 0.45, height: 1.55, depth: 0.75 },
        scene,
      )
      strut.position.set(CX + side * 1.35, FLOOR_TOP_Y + 1.05, zWorld)
      strut.rotation.z = side * 0.22
      strut.material = cradleMat
      strut.checkCollisions = true
    }
  }
}
