import { Vector3, type Scene, type TransformNode } from '@babylonjs/core'

/**
 * Pose correctement un modèle importé sur son socle.
 *
 * Les GLB n'ont pas tous leur pivot aux pieds du modèle ni en son centre :
 * placer le TransformNode parent sur le socle ne suffit donc pas, et le props
 * finit en l'air, enfoncé dans le socle ou décalé sur le côté. On mesure ici
 * la boîte englobante réelle, puis on recale la racine.
 */

export interface SeatOptions {
  /** Centre visé, en coordonnées monde. */
  x: number
  z: number
  /** Altitude sur laquelle le bas du modèle doit reposer (dessus du socle). */
  baseY: number
  /** Altitude à ne pas dépasser : le modèle est réduit si besoin. */
  maxTop?: number
}

/**
 * Bornes monde réelles du sous-arbre. On n'utilise pas
 * getHierarchyBoundingVectors : sur les GLB importés (dont la racine glTF
 * porte une échelle négative) il renvoie les bornes visées plutôt que les
 * bornes réelles, et le recalage ne converge jamais.
 */
function worldBounds(root: TransformNode): { min: Vector3; max: Vector3 } | null {
  root.computeWorldMatrix(true)

  let min: Vector3 | null = null
  let max: Vector3 | null = null

  for (const mesh of root.getChildMeshes(false)) {
    if (mesh.getTotalVertices() === 0) continue
    mesh.computeWorldMatrix(true)
    const box = mesh.getBoundingInfo().boundingBox
    if (min === null || max === null) {
      min = box.minimumWorld.clone()
      max = box.maximumWorld.clone()
    } else {
      min.minimizeInPlace(box.minimumWorld)
      max.maximizeInPlace(box.maximumWorld)
    }
  }

  return min !== null && max !== null ? { min, max } : null
}

/**
 * Recale une fois et renvoie l'amplitude de la correction appliquée.
 * Idempotent : une fois posé, la correction vaut zéro.
 */
function applySeat(root: TransformNode, options: SeatOptions): number {
  const bounds = worldBounds(root)
  if (bounds === null) return Number.POSITIVE_INFINITY

  const height = bounds.max.y - bounds.min.y
  if (height <= 0) return Number.POSITIVE_INFINITY

  if (options.maxTop !== undefined) {
    const available = options.maxTop - options.baseY
    if (available > 0 && height > available) {
      root.scaling.scaleInPlace(available / height)
      root.computeWorldMatrix(true)
      applySeat(root, { x: options.x, z: options.z, baseY: options.baseY })
      return Number.POSITIVE_INFINITY
    }
  }

  const dx = options.x - (bounds.min.x + bounds.max.x) / 2
  const dz = options.z - (bounds.min.z + bounds.max.z) / 2
  const dy = options.baseY - bounds.min.y

  root.position.x += dx
  root.position.z += dz
  root.position.y += dy
  root.computeWorldMatrix(true)

  return Math.abs(dx) + Math.abs(dy) + Math.abs(dz)
}

/**
 * Centre le modèle sur (x, z), pose son point le plus bas sur baseY et le
 * réduit s'il dépasse maxTop.
 *
 * Le recalage est répété sur les premières images : juste après
 * ImportMeshAsync, les boîtes englobantes des meshes importés ne sont pas
 * encore à jour et renvoient des valeurs fausses. L'opération étant
 * idempotente, elle converge puis ne bouge plus.
 */
export function seatProp(scene: Scene, root: TransformNode, options: SeatOptions): void {
  const TOLERANCE = 0.001
  const STABLE_FRAMES = 3
  const MAX_FRAMES = 180

  let frames = 0
  let stable = 0

  // Un observateur persistant, et non un addOnce réarmé depuis l'intérieur :
  // réarmer pendant la notification rappelle la fonction dans la même image,
  // sur des bornes identiques et encore périmées, et le recalage n'aboutit pas.
  const observer = scene.onAfterRenderObservable.add(() => {
    const correction = applySeat(root, options)
    frames += 1
    stable = correction < TOLERANCE ? stable + 1 : 0

    if (stable >= STABLE_FRAMES || frames >= MAX_FRAMES) {
      scene.onAfterRenderObservable.remove(observer)
    }
  })
}
