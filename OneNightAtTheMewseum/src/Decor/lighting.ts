import { Color3, MeshBuilder, PointLight, Scene, Vector3 } from '@babylonjs/core'
import { ROOMS } from '../Scenes/museumLayout'
import { flatMat } from './common'

/**
 * Éclairage de toute la map : une dalle lumineuse au plafond + une lumière
 * ponctuelle chaude (légèrement teintée à la couleur de la salle) dans
 * chacune des 7 salles, en complément de la lumière hémisphérique globale.
 */
export function createMuseumLighting(scene: Scene): void {
  const warmWhite = new Color3(1, 0.96, 0.88)

  for (const room of ROOMS) {
    // Teinte subtile dérivée de la couleur de la salle sur le plan
    const tint = Color3.Lerp(warmWhite, Color3.FromHexString(room.color), 0.22)

    const light = new PointLight(
      `light_${room.id}`,
      new Vector3(room.center.x, 4.3, room.center.z),
      scene,
    )
    light.diffuse = tint
    light.intensity = 0.33
    light.range = 26

    // Dalles lumineuses au plafond (2 pour les grandes salles de 40 m)
    const offsets = room.width > 30 ? [-10, 10] : [0]
    for (const [i, off] of offsets.entries()) {
      const panel = MeshBuilder.CreateBox(
        `lightpanel_${room.id}_${i}`,
        { width: 4, height: 0.06, depth: 4 },
        scene,
      )
      panel.position = new Vector3(room.center.x + off, 4.85, room.center.z)
      panel.material = flatMat(scene, `lightpanel_${room.id}_${i}_mat`, '#fff6e6', {
        emissive: 0.9,
      })
    }
  }
}
