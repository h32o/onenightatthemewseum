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
 * Vélo volant « AETHER R2 » (transposé du rendu three.js vers Babylon.js),
 * présenté en configuration ROUTE (roues-rotors verticales) sur un socle.
 * Les soufflantes tournent lentement en exposition.
 */

type V3 = Vector3

const HUB = 0.74
const FX = 1.26
const RX = -1.26

function catmull(a: number, b: number, c: number, d: number, t: number): number {
  const t2 = t * t, t3 = t2 * t
  return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
}

/** Échantillonne une Catmull-Rom uniforme sur des Vector3. */
function catmullPoints(pts: V3[], perSeg = 14): V3[] {
  const out: V3[] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]
    for (let j = 0; j < perSeg; j++) {
      const t = j / perSeg
      out.push(new Vector3(
        catmull(p0.x, p1.x, p2.x, p3.x, t),
        catmull(p0.y, p1.y, p2.y, p3.y, t),
        catmull(p0.z, p1.z, p2.z, p3.z, t),
      ))
    }
  }
  out.push(pts[pts.length - 1].clone())
  return out
}

/** Profils de rayon effilés : rayon au milieu / aux extrémités (k = sin^pw(πu)). */
function taperRadius(mid: number, end: number, pw: number) {
  return (i: number, count: number): number => {
    const u = count <= 1 ? 0 : i / (count - 1)
    const k = Math.pow(Math.sin(Math.PI * Math.min(Math.max(u, 0), 1)), pw)
    return end + (mid - end) * k
  }
}

function mat(scene: Scene, name: string, hex: string, opts: { emissive?: string; scale?: number; alpha?: number; spec?: number } = {}): StandardMaterial {
  const m = new StandardMaterial(name, scene)
  m.diffuseColor = Color3.FromHexString(hex)
  m.emissiveColor = opts.emissive ? Color3.FromHexString(opts.emissive).scale(opts.scale ?? 1) : Color3.Black()
  if (opts.alpha !== undefined) m.alpha = opts.alpha
  const s = opts.spec ?? 0.4
  m.specularColor = new Color3(s, s, s)
  m.maxSimultaneousLights = 8
  return m
}

function tube(
  scene: Scene, name: string, pts: V3[], mid: number, end: number, pw: number,
  material: StandardMaterial, parent: TransformNode,
): Mesh {
  const t = MeshBuilder.CreateTube(name, {
    path: catmullPoints(pts),
    radius: end,
    radiusFunction: taperRadius(mid, end, pw),
    tessellation: 14,
    cap: Mesh.CAP_ALL,
  }, scene)
  t.material = material
  t.parent = parent
  return t
}

export function createAetherBike(scene: Scene, base: Vector3, rotationY = 0): void {
  const bike = new TransformNode('aether_bike', scene)
  bike.position = base.clone()
  bike.rotation.y = rotationY

  const bodyMat = mat(scene, 'aether_body', '#eef3f2', { spec: 0.5 })
  const darkMat = mat(scene, 'aether_dark', '#0c1114', { spec: 0.5 })
  const rubberMat = mat(scene, 'aether_rubber', '#14171a', { spec: 0.12 })
  const chromeMat = mat(scene, 'aether_chrome', '#d4e8e6', { spec: 1, emissive: '#ffffff', scale: 0.05 })
  const glowMat = mat(scene, 'aether_glow', '#04140f', { emissive: '#45f5c8', scale: 1.6 })
  const glassMat = mat(scene, 'aether_glass', '#aef0ff', { alpha: 0.45, emissive: '#aef0ff', scale: 0.25 })

  // poutre supérieure + nervure lumineuse + quille + longerons
  tube(scene, 'aether_spine', [
    new Vector3(FX, HUB, 0), new Vector3(1.00, 1.19, 0), new Vector3(0.34, 1.34, 0),
    new Vector3(-0.36, 1.20, 0), new Vector3(-0.98, 1.12, 0), new Vector3(RX, HUB, 0),
  ], 0.13, 0.055, 0.45, bodyMat, bike)
  tube(scene, 'aether_seam', [
    new Vector3(FX, HUB + 0.10, 0), new Vector3(1.00, 1.34, 0), new Vector3(0.34, 1.49, 0),
    new Vector3(-0.36, 1.35, 0), new Vector3(-0.98, 1.26, 0), new Vector3(RX, HUB + 0.10, 0),
  ], 0.016, 0.016, 0.5, glowMat, bike)
  tube(scene, 'aether_keel', [
    new Vector3(FX, HUB, 0), new Vector3(0.62, 0.50, 0), new Vector3(-0.16, 0.47, 0),
    new Vector3(-0.86, 0.54, 0), new Vector3(RX, HUB, 0),
  ], 0.095, 0.05, 0.5, darkMat, bike)
  for (const s of [-1, 1] as const) {
    tube(scene, `aether_rail_${s}`, [
      new Vector3(0.95, 0.95, 0), new Vector3(0.45, 1.00, s * 0.21),
      new Vector3(-0.25, 0.92, s * 0.23), new Vector3(-0.92, 0.96, 0),
    ], 0.042, 0.022, 0.6, chromeMat, bike)
  }

  // module batterie
  const pack = MeshBuilder.CreateSphere('aether_pack', { diameter: 0.6, segments: 20 }, scene)
  pack.scaling = new Vector3(2.0, 0.52, 0.8)
  pack.position = new Vector3(0.12, 0.86, 0)
  pack.material = chromeMat
  pack.parent = bike
  const packGlass = MeshBuilder.CreateSphere('aether_pack_glass', { diameter: 0.54, segments: 18 }, scene)
  packGlass.scaling = new Vector3(1.9, 0.42, 0.7)
  packGlass.position = new Vector3(0.12, 0.845, 0)
  packGlass.material = glassMat
  packGlass.parent = bike
  const packLine = MeshBuilder.CreateTorus('aether_pack_line', { diameter: 0.6, thickness: 0.028, tessellation: 48 }, scene)
  packLine.rotation.x = Math.PI / 2
  packLine.scaling = new Vector3(1.98, 0.8, 1)
  packLine.position = new Vector3(0.12, 0.86, 0)
  packLine.material = glowMat
  packLine.parent = bike

  // selle en porte-à-faux
  tube(scene, 'aether_seat', [
    new Vector3(-0.42, 1.19, 0), new Vector3(-0.66, 1.26, 0), new Vector3(-0.98, 1.29, 0),
  ], 0.085, 0.05, 0.6, darkMat, bike)
  const pad = MeshBuilder.CreateSphere('aether_seat_pad', { diameter: 0.44, segments: 16 }, scene)
  pad.scaling = new Vector3(1.25, 0.26, 0.52)
  pad.position = new Vector3(-0.76, 1.33, 0)
  pad.material = bodyMat
  pad.parent = bike

  // guidon + poignées + potence + HUD
  tube(scene, 'aether_bar', [
    new Vector3(0.88, 1.21, -0.34), new Vector3(1.03, 1.30, -0.16), new Vector3(1.07, 1.33, 0),
    new Vector3(1.03, 1.30, 0.16), new Vector3(0.88, 1.21, 0.34),
  ], 0.040, 0.055, 0.7, darkMat, bike)
  for (const s of [-1, 1] as const) {
    const grip = MeshBuilder.CreateCylinder(`aether_grip_${s}`, { diameterTop: 0.104, diameterBottom: 0.092, height: 0.17, tessellation: 20 }, scene)
    grip.rotation.x = Math.PI / 2
    grip.rotation.y = s * 0.28
    grip.position = new Vector3(0.855, 1.205, s * 0.37)
    grip.material = rubberMat
    grip.parent = bike
  }
  tube(scene, 'aether_stem', [
    new Vector3(0.80, 1.26, 0), new Vector3(0.95, 1.31, 0), new Vector3(1.05, 1.33, 0),
  ], 0.055, 0.035, 0.6, chromeMat, bike)
  const hud = MeshBuilder.CreateBox('aether_hud', { width: 0.02, height: 0.17, depth: 0.34 }, scene)
  hud.position = new Vector3(1.02, 1.47, 0)
  hud.rotation.z = -0.42
  hud.material = glassMat
  hud.parent = bike
  const hudGlow = MeshBuilder.CreateBox('aether_hud_glow', { width: 0.006, height: 0.12, depth: 0.27 }, scene)
  hudGlow.position = new Vector3(1.035, 1.47, 0)
  hudGlow.rotation.z = -0.42
  hudGlow.material = glowMat
  hudGlow.parent = bike

  // repose-pieds magnétiques
  for (const s of [-1, 1] as const) {
    const plate = MeshBuilder.CreateBox(`aether_plate_${s}`, { width: 0.40, height: 0.035, depth: 0.19 }, scene)
    plate.position = new Vector3(0.16, 0.60, s * 0.30)
    plate.rotation.x = s * 0.07
    plate.material = darkMat
    plate.parent = bike
    const lip = MeshBuilder.CreateBox(`aether_lip_${s}`, { width: 0.40, height: 0.012, depth: 0.025 }, scene)
    lip.position = new Vector3(0.16, 0.618, s * 0.395)
    lip.rotation.x = s * 0.07
    lip.material = glowMat
    lip.parent = bike
    const arm = MeshBuilder.CreateCylinder(`aether_arm_${s}`, { diameterTop: 0.06, diameterBottom: 0.068, height: 0.22, tessellation: 14 }, scene)
    arm.rotation.x = Math.PI / 2
    arm.position = new Vector3(0.16, 0.57, s * 0.16)
    arm.material = chromeMat
    arm.parent = bike
  }

  // canards déployés
  for (const s of [-1, 1] as const) {
    const pivot = new TransformNode(`aether_canard_${s}`, scene)
    pivot.position = new Vector3(-0.05, 1.02, s * 0.22)
    pivot.parent = bike
    tube(scene, `aether_canard_wing_${s}`, [
      new Vector3(0, 0, 0), new Vector3(0.02, 0.03, s * 0.34), new Vector3(-0.04, 0.05, s * 0.66),
    ], 0.07, 0.035, 0.55, bodyMat, pivot)
    tube(scene, `aether_canard_led_${s}`, [
      new Vector3(0, 0.03, 0), new Vector3(0.02, 0.06, s * 0.34), new Vector3(-0.04, 0.08, s * 0.66),
    ], 0.012, 0.012, 0.5, glowMat, pivot)
  }

  // roues-rotors
  const fans: TransformNode[] = []
  for (const px of [FX, RX]) {
    const pivot = new TransformNode(`aether_wheel_${px}`, scene)
    pivot.position = new Vector3(px, HUB, 0)
    pivot.parent = bike

    const duct = MeshBuilder.CreateTorus(`aether_duct_${px}`, { diameter: 1.2, thickness: 0.23, tessellation: 48 }, scene)
    duct.material = darkMat
    duct.parent = pivot
    const tread = MeshBuilder.CreateTorus(`aether_tread_${px}`, { diameter: 1.2, thickness: 0.246, tessellation: 48 }, scene)
    tread.scaling = new Vector3(1, 1, 0.62)
    tread.material = rubberMat
    tread.parent = pivot
    const wheelLip = MeshBuilder.CreateTorus(`aether_wheel_lip_${px}`, { diameter: 1.2, thickness: 0.254, tessellation: 48 }, scene)
    wheelLip.scaling = new Vector3(1, 1, 0.3)
    wheelLip.material = chromeMat
    wheelLip.parent = pivot
    const inner = MeshBuilder.CreateTorus(`aether_inner_${px}`, { diameter: 0.95, thickness: 0.032, tessellation: 48 }, scene)
    inner.material = glowMat
    inner.parent = pivot

    const fan = new TransformNode(`aether_fan_${px}`, scene)
    fan.parent = pivot
    const nac = MeshBuilder.CreateSphere(`aether_nac_${px}`, { diameter: 0.24, segments: 16 }, scene)
    nac.scaling = new Vector3(1, 1, 1.9)
    nac.material = chromeMat
    nac.parent = fan
    for (let k = 0; k < 7; k++) {
      const a = (2 * Math.PI * k) / 7
      const bl = MeshBuilder.CreateBox(`aether_blade_${px}_${k}`, { width: 0.42, height: 0.014, depth: 0.135 }, scene)
      bl.position.set(Math.cos(a) * 0.33, Math.sin(a) * 0.33, 0)
      bl.rotation.x = 0.62
      bl.rotation.z = a
      bl.material = bodyMat
      bl.parent = fan
    }
    const fan2 = new TransformNode(`aether_fan2_${px}`, scene)
    fan2.position.z = -0.09
    fan2.parent = pivot
    for (let k = 0; k < 5; k++) {
      const a = (2 * Math.PI * k) / 5 + 0.3
      const bl = MeshBuilder.CreateBox(`aether_blade2_${px}_${k}`, { width: 0.34, height: 0.012, depth: 0.10 }, scene)
      bl.position.set(Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0)
      bl.rotation.x = -0.5
      bl.rotation.z = a
      bl.material = chromeMat
      bl.parent = fan2
    }
    fans.push(fan, fan2)

    const yoke = MeshBuilder.CreateCylinder(`aether_yoke_${px}`, { diameterTop: 0.11, diameterBottom: 0.15, height: 0.30, tessellation: 18 }, scene)
    yoke.rotation.x = Math.PI / 2
    yoke.material = chromeMat
    yoke.parent = pivot

    duct.checkCollisions = true
    tread.checkCollisions = true
  }

  // rotation lente des soufflantes
  let t = 0
  scene.onBeforeRenderObservable.add(() => {
    const dt = scene.getEngine().getDeltaTime() / 1000
    t += dt
    for (const [i, f] of fans.entries()) {
      f.rotation.z += dt * (i % 2 === 0 ? 0.9 : -1.2)
    }
    bike.position.y = base.y + Math.sin(t * 0.8) * 0.008 // frisson subtil
  })
}
