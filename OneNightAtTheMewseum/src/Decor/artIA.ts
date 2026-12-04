import { MeshBuilder, Scene, Vector3 } from '@babylonjs/core'
import { FLOOR_TOP_Y, flatMat } from './common'

/**
 * Décor d'Art IA : 2 grandes stèles/cloisons noires centrales +
 * cadres lumineux sur les murs ouest, nord et est, d'après plan.png.
 */
export function createArtIADecor(scene: Scene): void {
  const monolithMat = flatMat(scene, 'artia_monolith_mat', '#1a1822')
  const frameMat = flatMat(scene, 'artia_frame_mat', '#221f2b')
  const glowColors = ['#9c59d1', '#e066a6', '#5ec8e5', '#b983ff']

  // 2 grandes stèles noires au centre de la salle
  for (const [i, x] of [14.5, 26.0].entries()) {
    const monolith = MeshBuilder.CreateBox(
      `artia_monolith_${i}`,
      { width: 2.2, height: 3.8, depth: 9.6 },
      scene,
    )
    monolith.position = new Vector3(x, FLOOR_TOP_Y + 1.9, 51.0)
    monolith.material = monolithMat
    monolith.checkCollisions = true

    // Écrans lumineux IA sur chaque face longue de la stèle
    for (const side of [-1, 1]) {
      const screen = MeshBuilder.CreateBox(
        `artia_screen_${i}_${side}`,
        { width: 0.08, height: 2.2, depth: 6.4 },
        scene,
      )
      screen.position = new Vector3(x + side * 1.14, FLOOR_TOP_Y + 2.0, 51.0)
      screen.material = flatMat(
        scene,
        `artia_screen_mat_${i}_${side}`,
        glowColors[(i * 2 + (side > 0 ? 1 : 0)) % glowColors.length],
        { emissive: 0.65 },
      )
    }
  }

  // Tableaux lumineux mur ouest (2 cadres comme sur le plan)
  for (const [i, z] of [46.5, 55.5].entries()) {
    const panel = MeshBuilder.CreateBox(
      `artia_west_${i}`,
      { width: 0.16, height: 2.3, depth: 4.5 },
      scene,
    )
    panel.position = new Vector3(0.55, FLOOR_TOP_Y + 2.2, z)
    panel.material = frameMat

    const art = MeshBuilder.CreateBox(
      `artia_west_art_${i}`,
      { width: 0.06, height: 1.9, depth: 4.0 },
      scene,
    )
    art.position = new Vector3(0.66, FLOOR_TOP_Y + 2.2, z)
    art.material = flatMat(scene, `artia_west_mat_${i}`, glowColors[i], { emissive: 0.5 })
  }

  // Tableaux lumineux mur est (2 cadres comme sur le plan)
  for (const [i, z] of [46.5, 55.5].entries()) {
    const panel = MeshBuilder.CreateBox(
      `artia_east_${i}`,
      { width: 0.16, height: 2.3, depth: 4.5 },
      scene,
    )
    panel.position = new Vector3(39.95, FLOOR_TOP_Y + 2.2, z)
    panel.material = frameMat

    const art = MeshBuilder.CreateBox(
      `artia_east_art_${i}`,
      { width: 0.06, height: 1.9, depth: 4.0 },
      scene,
    )
    art.position = new Vector3(39.84, FLOOR_TOP_Y + 2.2, z)
    art.material = flatMat(scene, `artia_east_mat_${i}`, glowColors[i + 2], { emissive: 0.5 })
  }

  // Tableaux lumineux mur nord (2 cadres à droite du passage vers Médecine)
  for (const [i, x] of [21.5, 33.5].entries()) {
    const panel = MeshBuilder.CreateBox(
      `artia_north_${i}`,
      { width: 5.5, height: 2.3, depth: 0.16 },
      scene,
    )
    panel.position = new Vector3(x, FLOOR_TOP_Y + 2.2, 60.7)
    panel.material = frameMat

    const art = MeshBuilder.CreateBox(
      `artia_north_art_${i}`,
      { width: 5.0, height: 1.9, depth: 0.06 },
      scene,
    )
    art.position = new Vector3(x, FLOOR_TOP_Y + 2.2, 60.59)
    art.material = flatMat(scene, `artia_north_mat_${i}`, glowColors[i + 1], { emissive: 0.5 })
  }
}
