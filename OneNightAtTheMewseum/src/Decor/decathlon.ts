import { MeshBuilder, Scene, Vector3 } from '@babylonjs/core'
import { FLOOR_TOP_Y, flatMat } from './common'

/**
 * Décor de Décathlon : 6 socles circulaires disposés en 2 colonnes × 3 rangées
 * (avec allée centrale dégagée entre les passages nord et sud), d'après plan.png.
 */
export function createDecathlonDecor(scene: Scene): void {
  const baseMat = flatMat(scene, 'decathlon_base_mat', '#c23b2e', { emissive: 0.12 })
  const topMat = flatMat(scene, 'decathlon_top_mat', '#f4d9d5')
  const trophyMat = flatMat(scene, 'decathlon_trophy_mat', '#ff8c7a', { emissive: 0.35 })

  for (const x of [24.5, 36.5]) {
    for (const [row, z] of [25.0, 30.5, 36.0].entries()) {
      const id = `${x}_${row}`

      // Podium circulaire
      const plinth = MeshBuilder.CreateCylinder(
        `decathlon_plinth_${id}`,
        { diameter: 2.6, height: 0.7, tessellation: 28 },
        scene,
      )
      plinth.position = new Vector3(x, FLOOR_TOP_Y + 0.35, z)
      plinth.material = baseMat
      plinth.checkCollisions = true

      // Plateau supérieur
      const top = MeshBuilder.CreateCylinder(
        `decathlon_top_${id}`,
        { diameter: 2.3, height: 0.08, tessellation: 28 },
        scene,
      )
      top.position = new Vector3(x, FLOOR_TOP_Y + 0.74, z)
      top.material = topMat

      // Ballon / sphère sportive exposée sur le socle
      const ball = MeshBuilder.CreateSphere(
        `decathlon_ball_${id}`,
        { diameter: 0.85, segments: 16 },
        scene,
      )
      ball.position = new Vector3(x, FLOOR_TOP_Y + 1.25, z)
      ball.material = trophyMat
    }
  }
}
