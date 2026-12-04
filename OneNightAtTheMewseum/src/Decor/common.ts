import { Color3, Scene, StandardMaterial } from '@babylonjs/core'

/** Hauteur du dessus du sol dans tous les modèles GLB des salles. */
export const FLOOR_TOP_Y = 0.1

/** Helper : crée un StandardMaterial simple à partir d'une couleur hexadécimale. */
export function flatMat(
  scene: Scene,
  name: string,
  hex: string,
  opts: { emissive?: number; alpha?: number } = {},
): StandardMaterial {
  const mat = new StandardMaterial(name, scene)
  const color = Color3.FromHexString(hex)
  mat.diffuseColor = color
  mat.emissiveColor = color.scale(opts.emissive ?? 0)
  if (opts.alpha !== undefined) mat.alpha = opts.alpha
  // nécessaire pour que les matériaux reçoivent l'éclairage multi-salles (hémisphérique + 7 points)
  mat.maxSimultaneousLights = 8
  return mat
}
