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
import { registerBuiltInLoaders } from '@babylonjs/loaders/dynamic'
import { createPlayer } from '../player'
registerBuiltInLoaders()

export function createSceneSpatial(canvas: HTMLCanvasElement): Scene {
  const engine = new Engine(canvas, true)
  const sceneSpatial = new Scene(engine)

  const light = new HemisphericLight('hemiLight', new Vector3(0, 0.7, 0), sceneSpatial)
  light.intensity = 0.7

//   const box = MeshBuilder.CreateBox('box', { size: 1 }, sceneSpatial)
//    box.position = new Vector3(0, 0.5, 0)



  // IMPORT DU MODÈLE GLB 
  ImportMeshAsync('src\\assets\\scenes3d\\Spatial.glb', sceneSpatial)
    .then((result) => {
      const rootNode = result.meshes[0] 
      rootNode.position = new Vector3(25, 0, 15) 

      for (const mesh of result.meshes) {
        mesh.checkCollisions = true;
      }
  

      console.log('GLB chargé avec succès :', result.meshes.map(m => m.name))
    })
    .catch((error) => {
      console.error('Erreur lors du chargement du GLB :', error)
    })

  // Joueur 
  createPlayer(sceneSpatial, canvas)

  window.addEventListener('resize', () => engine.resize())

  engine.runRenderLoop(() => sceneSpatial.render())

  return sceneSpatial
}