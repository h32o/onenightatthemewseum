import {
  Color3,
  Mesh,
  MeshBuilder,
  Scene,
  StandardMaterial,
  TransformNode,
  Vector3,
  VertexData,
} from '@babylonjs/core'
import { loftData, type Pt } from './shoe'

/**
 * « Vellumbra abyssicola » (transposée du rendu three.js) : grand poisson
 * abyssal au corps organique, voiles translucides, photophores lumineux,
 * antenne à appâts dorés. Nage lentement dans le grand bassin.
 */

const XA = 1.6, XB = -2.4
/* [u, demi-hauteur, demi-largeur, décalage vertical] — tête massive, queue en fouet */
const BODY: [number, number, number, number][] = [
  [0, .40, .30, -.02], [.06, .48, .34, -.03], [.14, .52, .35, -.02], [.26, .48, .31, 0],
  [.40, .40, .25, .01], [.55, .31, .17, .01], [.70, .22, .105, .01], [.84, .13, .055, 0],
  [.93, .075, .03, 0], [1, .015, .012, 0],
]

function tblAt(tbl: [number, number, number, number][], u: number): [number, number, number] {
  if (u <= tbl[0][0]) return [tbl[0][1], tbl[0][2], tbl[0][3]]
  for (let i = 1; i < tbl.length; i++) {
    if (u <= tbl[i][0]) {
      const a = tbl[i - 1], b = tbl[i]
      let t = (u - a[0]) / (b[0] - a[0])
      t = t * t * (3 - 2 * t)
      return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]
    }
  }
  const l = tbl[tbl.length - 1]
  return [l[1], l[2], l[3]]
}

function mat(scene: Scene, name: string, hex: string, opts: { emissive?: string; scale?: number; alpha?: number; spec?: number } = {}): StandardMaterial {
  const m = new StandardMaterial(name, scene)
  m.diffuseColor = Color3.FromHexString(hex)
  m.emissiveColor = opts.emissive ? Color3.FromHexString(opts.emissive).scale(opts.scale ?? 1) : Color3.Black()
  if (opts.alpha !== undefined) m.alpha = opts.alpha
  const s = opts.spec ?? 0.45
  m.specularColor = new Color3(s, s, s)
  m.backFaceCulling = false
  m.twoSidedLighting = true
  m.maxSimultaneousLights = 8
  return m
}

function vertexMesh(name: string, scene: Scene, positions: number[], indices: number[], material: StandardMaterial): Mesh {
  const mesh = new Mesh(name, scene)
  const normals: number[] = []
  VertexData.ComputeNormals(positions, indices, normals)
  const vd = new VertexData()
  vd.positions = positions
  vd.indices = indices
  vd.normals = normals
  vd.applyToMesh(mesh)
  mesh.material = material
  return mesh
}

/** Corps organique : anneaux super-elliptiques (pT dessus, pB dessous). */
function organicMesh(name: string, scene: Scene, xa: number, xb: number, N: number, M: number, pT: number, pB: number, material: StandardMaterial): Mesh {
  const { positions, indices } = loftData(N, (u) => {
    const [hy, hz, cy] = tblAt(BODY, u)
    const x = xa + (xb - xa) * u
    const r: Pt[] = []
    for (let j = 0; j < M; j++) {
      const a = (2 * Math.PI * j) / M
      const s = Math.sin(a), c = Math.cos(a)
      const p = s >= 0 ? pT : pB
      r.push([x, cy + hy * Math.sign(s) * Math.pow(Math.abs(s), 2 / p), hz * Math.sign(c) * Math.pow(Math.abs(c), 2 / p)])
    }
    return r
  })
  return vertexMesh(name, scene, positions, indices, material)
}

/** Voile paramétrique (grille s×t). */
function membraneMesh(name: string, scene: Scene, fn: (s: number, t: number) => Pt, ns: number, nt: number, material: StandardMaterial): Mesh {
  const positions: number[] = []
  const indices: number[] = []
  const W = nt + 1
  for (let i = 0; i <= ns; i++) {
    for (let j = 0; j <= nt; j++) {
      const p = fn(i / ns, j / nt)
      positions.push(p[0], p[1], p[2])
    }
  }
  for (let i = 0; i < ns; i++) {
    for (let j = 0; j < nt; j++) {
      const a = i * W + j, b = i * W + j + 1, c = (i + 1) * W + j, d = (i + 1) * W + j + 1
      indices.push(a, b, c, b, d, c)
    }
  }
  return vertexMesh(name, scene, positions, indices, material)
}

export function createVellumbra(scene: Scene, base: Vector3, swimMin: number, swimMax: number): void {
  const SCALE = 0.55
  const fish = new TransformNode('vellumbra', scene)
  fish.position = base.clone()
  fish.scaling = new Vector3(SCALE, SCALE, SCALE)

  const skin = mat(scene, 'vellumbra_skin', '#14171f', { spec: 0.6 })
  const veil = mat(scene, 'vellumbra_veil', '#7fd8d2', { alpha: 0.3, emissive: '#0a3b36', scale: 0.8 })
  const rayMat = mat(scene, 'vellumbra_ray', '#04221d', { emissive: '#5ff0cf', scale: 1.5 })
  const mawMat = mat(scene, 'vellumbra_maw', '#07090c', { spec: 0.05 })
  const toothMat = mat(scene, 'vellumbra_tooth', '#f2f6f2', { alpha: 0.9, spec: 0.7 })
  const eyeMat = mat(scene, 'vellumbra_eye', '#1a1408', { spec: 1 })
  const escaMat = mat(scene, 'vellumbra_esca', '#2a2410', { emissive: '#ffd98a', scale: 3 })
  const stalkMat = mat(scene, 'vellumbra_stalk', '#101520', { spec: 0.5 })
  const photoMat = mat(scene, 'vellumbra_photo', '#04221d', { emissive: '#5ff0cf', scale: 2 })

  // corps
  organicMesh('vellumbra_body', scene, XA, XB, 90, 28, 2.5, 1.7, skin).parent = fish

  // voiles (dorsale, anale, caudale en lyre, 2 voiles pectoraux traînants)
  const topY = (x: number): number => {
    const p = tblAt(BODY, Math.min(1, Math.max(0, (XA - x) / (XA - XB))))
    return p[2] + p[0] * 0.97
  }
  const botY = (x: number): number => {
    const p = tblAt(BODY, Math.min(1, Math.max(0, (XA - x) / (XA - XB))))
    return p[2] - p[0] * 0.97
  }
  membraneMesh('vellumbra_dorsal', scene, (s, t) => {
    const x = 1.02 - 2.62 * s - 0.16 * t
    const H = 0.58 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.04 + 0.02)), 0.62) * (1 + 0.10 * Math.sin(s * 15))
    return [x, topY(x) - 0.03 + H * t, 0.055 * Math.sin(s * 6.5 + t * 3.2) * t]
  }, 40, 8, veil).parent = fish
  membraneMesh('vellumbra_anal', scene, (s, t) => {
    const x = -0.05 - 1.42 * s - 0.12 * t
    const H = 0.30 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.05 + 0.04)), 0.6)
    return [x, botY(x) + 0.02 - H * t, 0.04 * Math.sin(s * 7 + t * 3) * t]
  }, 26, 6, veil).parent = fish
  membraneMesh('vellumbra_caudal', scene, (s, t) => {
    const lobe = 0.52 + 0.48 * Math.abs(Math.cos(Math.PI * s))
    return [-2.02 - 1.02 * t * lobe, (s - 0.5) * 2 * (0.09 + 0.66 * t), 0.07 * Math.sin(s * 5.5 + t * 4.2) * t]
  }, 30, 9, rayMat).parent = fish
  for (const sg of [-1, 1] as const) {
    membraneMesh(`vellumbra_pectoral_${sg}`, scene, (s, t) => {
      const x0 = 1.00 - 0.52 * s
      const x = x0 - (0.42 + 1.46 * t) * t
      const spread = tblAt(BODY, Math.min(1, Math.max(0, (XA - x0) / (XA - XB))))[1] + (0.22 + 0.58 * s) * Math.pow(t, 0.72)
      return [x, -0.04 + 0.12 * s - 0.34 * t * t + 0.05 * Math.sin(s * 4 + t * 5), sg * spread]
    }, 22, 10, veil).parent = fish
  }

  // tête : cavité buccale, 4 crochets, yeux dorés
  const maw = MeshBuilder.CreateSphere('vellumbra_maw', { diameter: 0.6, segments: 18 }, scene)
  maw.scaling = new Vector3(1.15, 0.62, 0.86)
  maw.position.set(1.80, 0.015, 0)
  maw.material = mawMat
  maw.parent = fish
  for (const s of [-1, 1] as const) {
    for (const [fx, fy, tilt] of [[1.72, -0.06, -0.06], [1.72, -0.02, 0.06]] as const) {
      const fang = MeshBuilder.CreateCylinder(`vellumbra_fang_${s}_${fx}_${tilt}`, { diameterTop: 0, diameterBottom: 0.05, height: 0.3, tessellation: 10 }, scene)
      fang.position.set(fx, fy, s * 0.1)
      fang.rotation.x = Math.PI
      fang.rotation.z = tilt
      fang.material = toothMat
      fang.parent = fish
    }
    const eye = MeshBuilder.CreateSphere(`vellumbra_eye_${s}`, { diameter: 0.29, segments: 18 }, scene)
    eye.position.set(1.30, 0.17, s * 0.245)
    eye.material = eyeMat
    eye.parent = fish
    const iris = MeshBuilder.CreateSphere(`vellumbra_iris_${s}`, { diameter: 0.1, segments: 12 }, scene)
    iris.position.set(1.41, 0.19, s * 0.27)
    iris.material = escaMat
    iris.parent = fish
  }

  // antenne ramifiée à 3 appâts lumineux (balancement propre)
  const ant = new TransformNode('vellumbra_antenna', scene)
  ant.position.set(1.18, 0.48, 0)
  ant.parent = fish
  const stalk = MeshBuilder.CreateTube('vellumbra_stalk', {
    path: [new Vector3(0, 0, 0), new Vector3(0.26, 0.52, 0), new Vector3(0.72, 0.86, 0), new Vector3(1.26, 0.94, 0)],
    radius: 0.042,
    radiusFunction: (i, c) => 0.042 + (0.014 - 0.042) * (i / (c - 1)),
    tessellation: 10,
    cap: Mesh.CAP_ALL,
  }, scene)
  stalk.material = stalkMat
  stalk.parent = ant
  const halos: Mesh[] = []
  for (const [dx, dy, dz, r] of [[1.30, 0.95, 0, 0.072], [1.16, 1.06, 0.17, 0.052], [1.16, 1.00, -0.19, 0.052]] as const) {
    const bulb = MeshBuilder.CreateSphere(`vellumbra_esca_${dx}_${dz}`, { diameter: r * 2, segments: 14 }, scene)
    bulb.position.set(dx + 0.06, dy + 0.02, dz)
    bulb.material = escaMat
    bulb.parent = ant
    const halo = MeshBuilder.CreateSphere(`vellumbra_halo_${dx}_${dz}`, { diameter: r * 4.6, segments: 12 }, scene)
    halo.position.copyFrom(bulb.position)
    halo.material = mat(scene, `vellumbra_halo_mat_${dx}_${dz}`, '#ffd98a', { alpha: 0.14, emissive: '#ffd98a', scale: 1 })
    halo.parent = ant
    halos.push(halo)
  }

  // photophores du flanc (petites lueurs cyan, en instances)
  const dot = MeshBuilder.CreateSphere('vellumbra_dot', { diameter: 0.05, segments: 8 }, scene)
  dot.material = photoMat
  dot.parent = fish
  dot.isVisible = false
  let count = 0
  for (let x = 1.35; x > -2.2; x -= 0.18) {
    const [hy, hz, cy] = tblAt(BODY, Math.min(1, Math.max(0, (XA - x) / (XA - XB))))
    for (const s of [-1, 1] as const) {
      const inst = dot.createInstance(`vellumbra_dot_${count++}`)
      inst.position.set(x, cy - hy * 0.45, s * hz * 0.82)
      inst.parent = fish
    }
  }

  // nage : va-et-vient lent dans le bassin + ondulation du corps et de l'antenne
  let t = 0
  scene.onBeforeRenderObservable.add(() => {
    const dt = scene.getEngine().getDeltaTime() / 1000
    t += dt
    const phase = t * 0.12
    const u = phase % 2
    const tri = u < 1 ? u : 2 - u
    fish.position.x = swimMin + (swimMax - swimMin) * tri
    fish.rotation.y = (u < 1 ? 0 : Math.PI) + Math.sin(t * 0.33) * 0.1
    fish.rotation.z = Math.sin(t * 0.27) * 0.05
    fish.position.y = base.y + Math.sin(t * 0.42) * 0.09
    ant.rotation.z = Math.sin(t * 0.9) * 0.11 - 0.04
    ant.rotation.y = Math.sin(t * 0.63 + 1) * 0.16
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.5)
    halos.forEach((h, i) => {
      (h.material as StandardMaterial).alpha = 0.07 + 0.22 * Math.abs(Math.sin(t * 1.5 - i * 0.7))
    })
    escaMat.emissiveColor = Color3.FromHexString('#ffd98a').scale(2.2 + 2.4 * pulse)
  })
}
