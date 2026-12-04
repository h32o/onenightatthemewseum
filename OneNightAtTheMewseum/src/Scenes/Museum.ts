import {
  Engine,
  Scene,
  Vector3,
  HemisphericLight,
  ImportMeshAsync,
  Quaternion,
} from '@babylonjs/core'
import { registerBuiltInLoaders } from '@babylonjs/loaders/dynamic'
import { createPlayer } from '../player'
registerBuiltInLoaders()

// ── Agencement d'après le plan du musée (vue de dessus : X → vers la droite/est, Z → vers le fond/nord) ──
//
//   z=50  ┌──────────┬───────────────────┐
//         │ Médecine │   Aquatiques      │
//   z=30  ├──────────┴───┬───────────────┘
//         │              │        │
//         │   Art IA     │ (trou) │Spatiaux
//   z=10  ├──────────────┤        │(pivotée)
//         │   Entrée     │Décathlon
//   z=0   │ portes →     │        │
//         └──────────────┤        │
//         │ Nouv. techno │
//   z=-20 └──────────────┘
//
// Dimensions réelles des salles (mesurées) :
//   Entree  : 40 × 10    Decat : 20 × 20    Spatial : 40 × 10 (pivotée 90° → 10 × 40)
//   Medecine: 20 × 20    Grande (placeholder Art IA / Aquarium / Nouv. techno) : 40 × 20
// Toutes les salles font ~5 de haut (murs épais de 0.1) → sols et plafonds alignés.
const ROOMS = [
  // Bande sud
  { name: 'Entrée', url: new URL('../assets/scenes3d/Entree.glb', import.meta.url).href, position: new Vector3(20, 0, 5) },
  { name: 'Décathlon', url: new URL('../assets/scenes3d/Decat.glb', import.meta.url).href, position: new Vector3(50.2, 0, 10) },
  { name: 'Nouvelles technologies', url: new URL('../assets/scenes3d/Grande.glb', import.meta.url).href, position: new Vector3(40, 0, -10.2) },
  // Bande du milieu
  { name: 'Art IA', url: new URL('../assets/scenes3d/Grande.glb', import.meta.url).href, position: new Vector3(20, 0, 20.2) },
  { name: 'Progrès Spatiaux', url: new URL('../assets/scenes3d/Spatial.glb', import.meta.url).href, position: new Vector3(65.4, 0, 20), rotationY: Math.PI / 2 },
  // Bande nord
  { name: 'Progrès Médecine', url: new URL('../assets/scenes3d/Medecine.glb', import.meta.url).href, position: new Vector3(10, 0, 40.4) },
  { name: 'Découvertes aquatiques', url: new URL('../assets/scenes3d/Grande.glb', import.meta.url).href, position: new Vector3(40.2, 0, 40.4) },
]

export function createMuseumScene(canvas: HTMLCanvasElement): Scene {
  const engine = new Engine(canvas, true)
  const scene = new Scene(engine)

  const light = new HemisphericLight('hemiLight', new Vector3(0, 0.7, 0), scene)
  light.intensity = 0.7

  // Chargement de toutes les salles dans la même scène, collées selon le plan
  const loaded = ROOMS.map((room) =>
    ImportMeshAsync(room.url, scene)
      .then((result) => {
        result.meshes[0].position = room.position
        if (room.rotationY) {
          // Les racines glTF utilisent un quaternion : l'Euler (rotation.y) est ignoré,
          // il faut assigner un rotationQuaternion pour pivoter la salle.
          result.meshes[0].rotationQuaternion = Quaternion.RotationYawPitchRoll(room.rotationY, 0, 0)
        }
        for (const mesh of result.meshes) {
          mesh.checkCollisions = true
        }
        console.log(`${room.name} chargée :`, result.meshes.map(m => m.name))
      })
      .catch((error) => console.error(`Erreur ${room.name} :`, error))
  )

  // Un seul joueur pour tout le musée, créé une fois les salles en place :
  // sinon il tombe dans le vide pendant le chargement des GLB.
  // La render loop démarre en même temps : scene.render() exige une caméra active.
  Promise.all(loaded).then(() => {
    createPlayer(scene, canvas)
    engine.runRenderLoop(() => scene.render())
  })

  window.addEventListener('resize', () => engine.resize())

  return scene
}
