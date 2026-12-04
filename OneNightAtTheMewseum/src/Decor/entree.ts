import { MeshBuilder, Scene, Vector3 } from '@babylonjs/core'
import { FLOOR_TOP_Y, flatMat } from './common'

/**
 * Décor de l'Entrée : tapis d'entrée devant les portes ouest,
 * banque d'accueil et bancs d'attente.
 */
export function createEntreeDecor(scene: Scene): void {
  const wood = flatMat(scene, 'entree_wood', '#6f5233')
  const counterTop = flatMat(scene, 'entree_desk_top_mat', '#d8d2c4')

  // Tapis devant les portes d'entrée (mur ouest)
  const doormat = MeshBuilder.CreateBox(
    'entree_doormat',
    { width: 4.5, height: 0.04, depth: 6 },
    scene,
  )
  doormat.position = new Vector3(2.8, FLOOR_TOP_Y + 0.02, 20.25)
  doormat.material = flatMat(scene, 'entree_doormat_mat', '#7d3530')

  // Banque d'accueil (à l'écart du spawn et des deux passages TP)
  const desk = MeshBuilder.CreateBox(
    'entree_desk',
    { width: 1.6, height: 1.15, depth: 5 },
    scene,
  )
  desk.position = new Vector3(15.5, FLOOR_TOP_Y + 0.575, 26.5)
  desk.material = wood
  desk.checkCollisions = true

  const deskTop = MeshBuilder.CreateBox(
    'entree_desk_top',
    { width: 1.9, height: 0.1, depth: 5.4 },
    scene,
  )
  deskTop.position = new Vector3(15.5, FLOOR_TOP_Y + 1.2, 26.5)
  deskTop.material = counterTop

  // Bancs d'attente près du mur sud
  for (const x of [6, 14]) {
    const bench = MeshBuilder.CreateBox(
      `entree_bench_${x}`,
      { width: 3.2, height: 0.5, depth: 1.0 },
      scene,
    )
    bench.position = new Vector3(x, FLOOR_TOP_Y + 0.25, 2.2)
    bench.material = wood
    bench.checkCollisions = true
  }
}
