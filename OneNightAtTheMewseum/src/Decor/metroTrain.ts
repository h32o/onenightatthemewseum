import { ImportMeshAsync, Scene, TransformNode, Vector3 } from '@babylonjs/core'

/**
 * Wagon de métro (src/assets/Decor/metro_interieur.glb, modèle « Interieur
 * metro » extrait du visualiseur HTML) : garé dans le hall d'entrée le long
 * du mur ouest, portes et vitres face au visiteur. 11,4 m × 2,9 m × 2,57 m.
 * Le joueur peut y monter : déclenche la séquence de départ (trainRide.ts).
 */
export function createMetroTrain(scene: Scene, position: Vector3, rotationY = 0): TransformNode {
  const root = new TransformNode('metro_train', scene)
  root.position = position.clone()
  root.rotation.y = rotationY

  ImportMeshAsync(
    new URL('../assets/Decor/metro_interieur.glb', import.meta.url).href,
    scene,
  )
    .then((result) => {
      result.meshes[0].parent = root
      for (const mesh of result.meshes) {
        mesh.checkCollisions = true
      }
      console.log('Métro chargé :', result.meshes.length, 'maillages')
    })
    .catch((error) => console.error('Erreur train :', error))

  return root
}
