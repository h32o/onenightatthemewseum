import {
  Color3,
  Mesh,
  MeshBuilder,
  Scene,
  StandardMaterial,
  TransformNode,
  Vector3,
} from '@babylonjs/core'

/**
 * « Poisson-bombe » violet : corps rond comme un obus, queue-effilerement,
 * nageoires violettes et mèche d'amorce scintillante sur le crâne.
 * Nage tranquillement dans l'aquarium.
 */

function mat(scene: Scene, name: string, hex: string, opts: { emissive?: string; scale?: number; spec?: number } = {}): StandardMaterial {
  const m = new StandardMaterial(name, scene)
  m.diffuseColor = Color3.FromHexString(hex)
  m.emissiveColor = opts.emissive ? Color3.FromHexString(opts.emissive).scale(opts.scale ?? 1) : Color3.Black()
  const s = opts.spec ?? 0.45
  m.specularColor = new Color3(s, s, s)
  m.backFaceCulling = false
  m.twoSidedLighting = true
  m.maxSimultaneousLights = 8
  return m
}

export function createBombFish(scene: Scene, base: Vector3, swimMin: number, swimMax: number): void {
  const SCALE = 0.35
  const fish = new TransformNode('bomb_fish', scene)
  fish.position = base.clone()
  fish.scaling = new Vector3(SCALE, SCALE, SCALE)

  const purple = mat(scene, 'bomb_body_mat', '#7d3fc4', { spec: 0.6 })
  const purpleDark = mat(scene, 'bomb_belly_mat', '#5a2b91', { spec: 0.5 })
  const finMat = mat(scene, 'bomb_fin_mat', '#9a6ae0', { emissive: '#9a6ae0', scale: 0.35 })
  const white = mat(scene, 'bomb_eye_white', '#f4f0ff', { spec: 0.7 })
  const black = mat(scene, 'bomb_eye_black', '#141018', { spec: 0.7 })
  const sparkMat = mat(scene, 'bomb_spark_mat', '#ffb563', { emissive: '#ffb563', scale: 3 })

  // corps rond comme une bombe + ventre
  const body = MeshBuilder.CreateSphere('bomb_body', { diameter: 2, segments: 32 }, scene)
  body.scaling = new Vector3(1.1, 0.95, 0.85)
  body.material = purple
  body.parent = fish
  body.checkCollisions = true
  const belly = MeshBuilder.CreateSphere('bomb_belly', { diameter: 1.6, segments: 24 }, scene)
  belly.scaling = new Vector3(1.0, 0.6, 0.75)
  belly.position.set(0, -0.3, 0)
  belly.material = purpleDark
  belly.parent = fish

  // queue effilée (cône) + aileron caudal
  const tailCone = MeshBuilder.CreateCylinder('bomb_tail_cone', { diameterTop: 0, diameterBottom: 0.55, height: 0.7, tessellation: 16 }, scene)
  tailCone.rotation.z = -Math.PI / 2 // pointe vers l'arrière (-x)
  tailCone.position.set(-1.25, 0, 0)
  tailCone.material = purpleDark
  tailCone.parent = fish
  const tailFin = MeshBuilder.CreateBox('bomb_tail_fin', { width: 0.08, height: 0.7, depth: 0.45 }, scene)
  tailFin.position.set(-1.65, 0, 0)
  tailFin.rotation.z = 0.15
  tailFin.material = finMat
  tailFin.parent = fish

  // nageoire dorsale + pectorales
  const dorsal = MeshBuilder.CreateBox('bomb_dorsal', { width: 0.6, height: 0.28, depth: 0.06 }, scene)
  dorsal.position.set(0, 0.85, 0)
  dorsal.rotation.z = 0.25
  dorsal.material = finMat
  dorsal.parent = fish
  const pects: Mesh[] = []
  for (const s of [1, -1] as const) {
    const p = MeshBuilder.CreateBox(`bomb_pect_${s}`, { width: 0.45, height: 0.06, depth: 0.3 }, scene)
    p.position.set(0.4, -0.2, s * 0.5)
    p.rotation.y = s * 0.7
    p.rotation.z = -0.3
    p.material = finMat
    p.parent = fish
    pects.push(p)
  }

  // yeux
  for (const s of [1, -1] as const) {
    const eye = MeshBuilder.CreateSphere(`bomb_eye_${s}`, { diameter: 0.3, segments: 16 }, scene)
    eye.position.set(0.72, 0.25, s * 0.42)
    eye.material = white
    eye.parent = fish
    const pupil = MeshBuilder.CreateSphere(`bomb_pupil_${s}`, { diameter: 0.15, segments: 12 }, scene)
    pupil.position.set(0.78, 0.25, s * 0.5)
    pupil.material = black
    pupil.parent = fish
  }

  // mèche d'amorce sur le crâne + étincelle
  const fuse = MeshBuilder.CreateCylinder('bomb_fuse', { diameterTop: 0.05, diameterBottom: 0.07, height: 0.38, tessellation: 10 }, scene)
  fuse.position.set(0.05, 1.05, 0)
  fuse.rotation.z = -0.35
  fuse.material = purpleDark
  fuse.parent = fish
  const spark = MeshBuilder.CreateSphere('bomb_spark', { diameter: 0.14, segments: 10 }, scene)
  spark.position.set(0.24, 1.22, 0)
  spark.material = sparkMat
  spark.parent = fish

  // nage : va-et-vient dans son couloir + roulis, étincelle qui scintille
  let t = 0
  scene.onBeforeRenderObservable.add(() => {
    const dt = scene.getEngine().getDeltaTime() / 1000
    t += dt
    const phase = t * 0.09
    const u = phase % 2
    const tri = u < 1 ? u : 2 - u
    fish.position.x = swimMin + (swimMax - swimMin) * tri
    fish.rotation.y = (u < 1 ? 0 : Math.PI) + Math.sin(t * 0.5) * 0.08
    fish.rotation.z = Math.sin(t * 1.2) * 0.05
    fish.position.y = base.y + Math.sin(t * 1.4) * 0.1 * SCALE
    tailFin.rotation.z = 0.15 + Math.sin(t * 3.4) * 0.3
    pects.forEach((p, i) => {
      p.rotation.x = (i === 0 ? 1 : -1) * Math.sin(t * 2.4) * 0.35
    })
    sparkMat.emissiveColor = Color3.FromHexString('#ffb563').scale(2 + 2 * Math.abs(Math.sin(t * 7)))
  })
}
