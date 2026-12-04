import {
  Color3,
  ImportMeshAsync,
  Mesh,
  MeshBuilder,
  Scene,
  StandardMaterial,
  Texture,
  TransformNode,
  Vector3,
} from '@babylonjs/core'
import { FLOOR_TOP_Y, flatMat } from './common'
import { seatProp } from './placement'

/**
 * Décor de Nouvelles technologies : long présentoir rectangulaire avec
 * 5 bornes circulaires à hologrammes, la carte graphique QTX 30 077 en
 * pièce maîtresse rotative, et deux panneaux photo du concept Mac.
 */
export function createNouvelTechnoDecor(scene: Scene): void {
  const CENTER_X = 40.75
  const CENTER_Z = 7.5

  // Grande plateforme rectangulaire (comme le cadre jaune sur plan.png)
  const platform = MeshBuilder.CreateBox(
    'techno_platform',
    { width: 28, height: 0.35, depth: 4.8 },
    scene,
  )
  platform.position = new Vector3(CENTER_X, FLOOR_TOP_Y + 0.175, CENTER_Z)
  platform.material = flatMat(scene, 'techno_platform_mat', '#d9c66a')
  platform.checkCollisions = true

  const podMat = flatMat(scene, 'techno_pod_mat', '#4a473a')
  const ringMat = flatMat(scene, 'techno_ring_mat', '#f2cf46', { emissive: 0.4 })
  const holoMat = flatMat(scene, 'techno_holo_mat', '#6be7ff', {
    emissive: 0.7,
    alpha: 0.75,
  })

  // Bornes circulaires alignées avec cube holographique flottant.
  // Le créneau central (40.75) est laissé libre : il est occupé par le socle
  // de la carte QTX, qui sinon se superposait exactement à la borne.
  const holos: Mesh[] = []
  const xs = [29.75, 35.25, 46.25, 51.75]
  xs.forEach((x, i) => {
    const pod = MeshBuilder.CreateCylinder(
      `techno_pod_${i}`,
      { diameter: 2.2, height: 0.85, tessellation: 24 },
      scene,
    )
    pod.position = new Vector3(x, FLOOR_TOP_Y + 0.77, CENTER_Z)
    pod.material = podMat
    pod.checkCollisions = true

    const ring = MeshBuilder.CreateCylinder(
      `techno_ring_${i}`,
      { diameter: 2.35, height: 0.12, tessellation: 24 },
      scene,
    )
    ring.position = new Vector3(x, FLOOR_TOP_Y + 1.24, CENTER_Z)
    ring.material = ringMat

    const holo = MeshBuilder.CreateBox(`techno_holo_${i}`, { size: 0.85 }, scene)
    holo.position = new Vector3(x, FLOOR_TOP_Y + 2.05, CENTER_Z)
    holo.material = holoMat
    holos.push(holo)
  })

  // ── Carte graphique QTX 30 077 : pièce maîtresse rotative au centre ──
  const qtxPlinth = MeshBuilder.CreateCylinder(
    'techno_qtx_plinth',
    { diameter: 3.2, height: 0.5, tessellation: 32 },
    scene,
  )
  qtxPlinth.position = new Vector3(CENTER_X, FLOOR_TOP_Y + 0.6, CENTER_Z)
  qtxPlinth.material = flatMat(scene, 'techno_qtx_plinth_mat', '#12161c')
  qtxPlinth.checkCollisions = true

  const qtxRing = MeshBuilder.CreateCylinder(
    'techno_qtx_ring',
    { diameter: 3.45, height: 0.1, tessellation: 32 },
    scene,
  )
  qtxRing.position = new Vector3(CENTER_X, FLOOR_TOP_Y + 0.89, CENTER_Z)
  qtxRing.material = flatMat(scene, 'techno_qtx_ring_mat', '#58b7c9', { emissive: 0.8 })

  const qtxRoot = new TransformNode('techno_qtx', scene)
  // GLB de 0,36 m de long, agrandi ×8 (≈ 2,9 m) pour l'exposition
  qtxRoot.scaling = new Vector3(8, 8, 8)
  qtxRoot.position = new Vector3(CENTER_X, FLOOR_TOP_Y + 0.6 + 0.096, CENTER_Z)

  ImportMeshAsync(
    new URL('../assets/Decor/QTX_30_077.glb', import.meta.url).href,
    scene,
  )
    .then((result) => {
      result.meshes[0].parent = qtxRoot
      // Le GLB est modelise loin de son origine : sans recalage la carte est
      // enfoncee dans le socle et debordee d'environ 1,2 m vers le nord.
      seatProp(scene, qtxRoot, {
        x: CENTER_X,
        z: CENTER_Z,
        baseY: FLOOR_TOP_Y + 0.85,
        maxTop: 4.4,
      })
      console.log('QTX 30 077 chargée :', result.meshes.map((m) => m.name))
    })
    .catch((error) => console.error('Erreur QTX :', error))

  // ── Deux panneaux photo du concept Mac, mur nord ──
  const frameMat = flatMat(scene, 'techno_mac_frame_mat', '#1d2126')
  const macs: { x: number; tex: string; label: string }[] = [
    { x: 36, tex: new URL('../assets/Decor/mac_lid.png', import.meta.url).href, label: 'dessus' },
    { x: 45.5, tex: new URL('../assets/Decor/mac_bottom.png', import.meta.url).href, label: 'dessous' },
  ]
  for (const [i, m] of macs.entries()) {
    const frame = MeshBuilder.CreateBox(`techno_mac_frame_${i}`, { width: 1.66, height: 1.66, depth: 0.07 }, scene)
    frame.position = new Vector3(m.x, FLOOR_TOP_Y + 2.25, 0.44)
    frame.material = frameMat

    const tex = new Texture(m.tex, scene)
    const imgMat = new StandardMaterial(`techno_mac_img_mat_${i}`, scene)
    imgMat.diffuseTexture = tex
    imgMat.emissiveTexture = tex
    imgMat.emissiveColor = new Color3(0.85, 0.85, 0.85)
    imgMat.maxSimultaneousLights = 8

    const img = MeshBuilder.CreatePlane(`techno_mac_img_${i}`, { width: 1.55, height: 1.55 }, scene)
    img.rotation.y = 0 // la face avant (-Z) regarde vers le sud, vers l'intérieur de la salle
    img.position = new Vector3(m.x, FLOOR_TOP_Y + 2.25, 0.49)
    img.material = imgMat
  }

  // Rotation lente des hologrammes + présentation rotative de la QTX
  let t = 0
  scene.onBeforeRenderObservable.add(() => {
    t += scene.getEngine().getDeltaTime() / 1000
    holos.forEach((h, i) => {
      h.rotation.y = t * 1.1 + i * 0.7
      h.rotation.x = t * 0.6 + i * 0.4
      h.position.y = FLOOR_TOP_Y + 2.05 + Math.sin(t * 2 + i) * 0.12
    })
    qtxRoot.rotation.y = t * 0.45
  })
}
