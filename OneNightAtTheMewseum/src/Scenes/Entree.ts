import {
  Engine,
  Scene,
  Vector3,
  HemisphericLight,
  MeshBuilder,
  StandardMaterial,
  Color3,
  ImportMeshAsync,
} from '@babylonjs/core'
// Enregistrement des loaders (nécessaire pour GLB/glTF)
import { registerBuiltInLoaders } from '@babylonjs/loaders/dynamic'
import { createPlayer } from '../player'

// On enregistre les loaders une seule fois au chargement du module
registerBuiltInLoaders()

export function createSceneEntree(canvas: HTMLCanvasElement): Scene {
  const engine = new Engine(canvas, true)
  const sceneEntree = new Scene(engine)

  const light = new HemisphericLight('hemiLight', new Vector3(0, 0.7, 0), sceneEntree)
  light.intensity = 0.7

//   const box = MeshBuilder.CreateBox('box', { size: 1 }, sceneEntree)
//    box.position = new Vector3(0, 0.5, 0)



  // --- IMPORT DU MODÈLE GLB ---
  ImportMeshAsync('src\\assets\\scenes3d\\Entree.glb   ', sceneEntree)
    .then((result) => {
      const rootNode = result.meshes[0] 
      rootNode.position = new Vector3(0, 0, 0) 
  

      console.log('GLB chargé avec succès :', result.meshes.map(m => m.name))
    })
    .catch((error) => {
      console.error('Erreur lors du chargement du GLB :', error)
    })

  // --- Joueur ---
  createPlayer(sceneEntree, canvas)

  window.addEventListener('resize', () => engine.resize())

  engine.runRenderLoop(() => sceneEntree.render())

  return sceneEntree
}