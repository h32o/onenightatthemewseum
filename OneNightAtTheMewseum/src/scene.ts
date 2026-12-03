import { Engine, Scene, Vector3, HemisphericLight, MeshBuilder, StandardMaterial, Color3 } from '@babylonjs/core'
import { createPlayer } from './player'

export function createScene(canvas: HTMLCanvasElement): Scene {
  const engine = new Engine(canvas, true)
  const scene = new Scene(engine)


  const light = new HemisphericLight('hemiLight', new Vector3(0, 1, 0), scene)
  light.intensity = 0.7

  // Dah ground
  const ground = MeshBuilder.CreateGround('ground', { width: 20, height: 20 }, scene)
  const groundMat = new StandardMaterial('groundMat', scene)
  groundMat.diffuseColor = new Color3(0.3, 0.3, 0.35)
  ground.material = groundMat
  ground.checkCollisions = true


  const boxMat = new StandardMaterial('boxMat', scene)
  boxMat.diffuseColor = new Color3(1, 0, 0)

  const positions = [
    new Vector3(3, 0.5, 3),
    new Vector3(-4, 0.5, -2),
    new Vector3(0, 0.5, -5),
    new Vector3(-2, 1, 4),
    new Vector3(5, 0.5, -4),
  ]
  positions.forEach((pos, i) => {
    const box = MeshBuilder.CreateBox(`box${i}`, { size: 1 }, scene)
    box.position = pos
    box.material = boxMat
    box.checkCollisions = true
  })


  createPlayer(scene, canvas)

  window.addEventListener('resize', () => engine.resize())


  engine.runRenderLoop(() => scene.render())

  return scene
}
