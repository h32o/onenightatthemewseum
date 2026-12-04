import {
  Color3,
  Matrix,
  Mesh,
  MeshBuilder,
  Scene,
  StandardMaterial,
  TransformNode,
  Vector3,
  VertexData,
} from '@babylonjs/core'

/**
 * Chaussure concept « VOLTA V1 » (transposée du rendu three.js vers Babylon.js) :
 * tige et semelle loftées d'après les mêmes profils mathématiques, hydrofoils
 * déployés, 4 rotors et liserés lumineux cyan/magenta. Affichée en lévitation
 * et en rotation lente, comme une pièce de concept-car.
 */

export type Pt = [number, number, number]

const LEN = 2.55
const X = (u: number): number => LEN * 0.5 - LEN * u

const W: [number, number][] = [[0, .055], [.05, .25], [.14, .38], [.28, .435], [.44, .405], [.60, .355], [.78, .395], [.92, .335], [1, .20]]
const SOLE_TOP: [number, number][] = [[0, .165], [.18, .145], [.34, .155], [.52, .205], [.70, .30], [.86, .40], [1, .40]]
const SOLE_BOT: [number, number][] = [[0, .085], [.10, .012], [.84, .012], [.94, .055], [1, .115]]
const H: [number, number][] = [[0, .085], [.08, .20], [.20, .33], [.35, .45], [.50, .57], [.62, .655], [.74, .70], [.86, .72], [.93, .655], [1, .60]]

const sm = (t: number): number => t * t * (3 - 2 * t)

function curve(tab: [number, number][], u: number): number {
  if (u <= tab[0][0]) return tab[0][1]
  for (let i = 1; i < tab.length; i++) {
    if (u <= tab[i][0]) {
      const [x0, y0] = tab[i - 1]
      const [x1, y1] = tab[i]
      return y0 + (y1 - y0) * sm((u - x0) / (x1 - x0))
    }
  }
  return tab[tab.length - 1][1]
}

const w = (u: number): number => curve(W, u)
const st = (u: number): number => curve(SOLE_TOP, u)
const sb = (u: number): number => curve(SOLE_BOT, u)
const h = (u: number): number => curve(H, u)
/* creux du col de cheville */
const BOWL = (u: number): number => 0.30 * Math.exp(-Math.pow((u - 0.84) / 0.085, 2))

/* section dôme : arc en super-ellipse + base plate */
function dome(u: number, sx: number, sy: number, dy = 0, p = 2.7): Pt[] {
  const half = w(u) * sx
  const hh = (h(u) - BOWL(u)) * sy
  const y0 = st(u) + dy
  const A = 34, B = 10
  const r: Pt[] = []
  for (let i = 0; i <= A; i++) {
    const f = (Math.PI * i) / A
    const c = Math.cos(f), s = Math.sin(f)
    r.push([X(u), y0 + hh * Math.pow(Math.abs(s), 2 / p), half * Math.sign(c) * Math.pow(Math.abs(c), 2 / p)])
  }
  for (let i = 1; i < B; i++) r.push([X(u), y0, -half + (2 * half * i) / B])
  return r
}

/* section semelle : super-ellipse entre dessous et dessus */
function soleSec(u: number, sx: number, inset = 0): Pt[] {
  const half = w(u) * 1.055 * sx
  const y0 = sb(u), y1 = st(u)
  const cy = (y0 + y1) / 2, ry = (y1 - y0) / 2 + 0.001, p = 4.6, M = 46
  const r: Pt[] = []
  for (let i = 0; i < M; i++) {
    const f = (2 * Math.PI * i) / M
    const c = Math.cos(f), s = Math.sin(f)
    r.push([
      X(u),
      cy + (ry - inset) * Math.sign(s) * Math.pow(Math.abs(s), 2 / p),
      (half - inset) * Math.sign(c) * Math.pow(Math.abs(c), 2 / p),
    ])
  }
  return r
}

/* liseré lumineux dans la semelle */
function bandSec(u: number): Pt[] {
  const y0 = sb(u), y1 = st(u)
  const half = w(u) * 1.062
  const mid = y0 + (y1 - y0) * 0.56
  const ry = (y1 - y0) * 0.10
  const M = 40
  const r: Pt[] = []
  for (let i = 0; i < M; i++) {
    const f = (2 * Math.PI * i) / M
    const c = Math.cos(f), s = Math.sin(f)
    r.push([X(u), mid + ry * s, half * Math.sign(c) * Math.pow(Math.abs(c), 0.55)])
  }
  return r
}

/** Lofts : même topologie que le générateur three.js (rings + index + caps). */
export function loftData(n: number, ringFn: (u: number) => Pt[]): { positions: number[]; indices: number[] } {
  const rings: Pt[][] = []
  for (let i = 0; i <= n; i++) rings.push(ringFn(i / n))
  const m = rings[0].length
  const positions: number[] = []
  const indices: number[] = []
  for (const ring of rings) for (const p of ring) positions.push(p[0], p[1], p[2])
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const a = i * m + j
      const b = i * m + ((j + 1) % m)
      const c = (i + 1) * m + j
      const d = (i + 1) * m + ((j + 1) % m)
      indices.push(a, b, c, b, d, c)
    }
  }
  const cap = (ri: number, flip: boolean): void => {
    const base = positions.length / 3
    const ring = rings[ri]
    let cx = 0, cy = 0, cz = 0
    for (const p of ring) { cx += p[0]; cy += p[1]; cz += p[2] }
    positions.push(cx / m, cy / m, cz / m)
    for (let j = 0; j < m; j++) {
      const a = ri * m + j
      const b = ri * m + ((j + 1) % m)
      if (flip) indices.push(base, b, a)
      else indices.push(base, a, b)
    }
  }
  cap(0, true)
  cap(n, false)
  return { positions, indices }
}

function loftMesh(name: string, scene: Scene, n: number, ringFn: (u: number) => Pt[], mat: StandardMaterial): Mesh {
  const mesh = new Mesh(name, scene)
  const { positions, indices } = loftData(n, ringFn)
  const normals: number[] = []
  VertexData.ComputeNormals(positions, indices, normals)
  const vd = new VertexData()
  vd.positions = positions
  vd.indices = indices
  vd.normals = normals
  vd.applyToMesh(mesh)
  mesh.material = mat
  return mesh
}

/** Matière de la chaussure : éclairage des deux faces (normales de loft quelconques). */
function shoeMat(
  scene: Scene,
  name: string,
  hex: string,
  opts: { emissive?: string; emissiveScale?: number; alpha?: number; specPower?: number; specular?: number } = {},
): StandardMaterial {
  const mat = new StandardMaterial(name, scene)
  mat.diffuseColor = Color3.FromHexString(hex)
  mat.emissiveColor = opts.emissive
    ? Color3.FromHexString(opts.emissive).scale(opts.emissiveScale ?? 1)
    : Color3.Black()
  if (opts.alpha !== undefined) mat.alpha = opts.alpha
  mat.specularPower = opts.specPower ?? 64
  const s = opts.specular ?? 0.45
  mat.specularColor = new Color3(s, s, s)
  mat.backFaceCulling = false
  mat.twoSidedLighting = true
  mat.maxSimultaneousLights = 8
  return mat
}

/** Échantillonnage d'une courbe de Bézier cubique (profils des hydrofoils). */
function cubicBezier(p0: Pt, c1: Pt, c2: Pt, p1: Pt, n: number): Pt[] {
  const pts: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t
    pts.push([
      s * s * s * p0[0] + 3 * s * s * t * c1[0] + 3 * s * t * t * c2[0] + t * t * t * p1[0],
      s * s * s * p0[1] + 3 * s * s * t * c1[1] + 3 * s * t * t * c2[1] + t * t * t * p1[1],
      0,
    ])
  }
  return pts
}

/** Pale d'hydrofoil : extrusion de la silhouette Bézier, centrée comme g.center(). */
function bladeMesh(name: string, scene: Scene, mat: StandardMaterial): Mesh {
  const outline = [
    ...cubicBezier([-0.62, 0, 0], [-0.30, 0.30, 0], [0.34, 0.26, 0], [0.70, 0.04, 0], 24),
    ...cubicBezier([0.70, 0.04, 0], [0.44, -0.14, 0], [-0.22, -0.17, 0], [-0.62, 0, 0], 24).slice(1),
  ].map((p) => new Vector3(p[0], p[1], p[2]))
  const mesh = MeshBuilder.ExtrudeShape(name, {
    shape: outline,
    path: [new Vector3(0, 0, 0), new Vector3(0, 0, 0.035)], // extrusion droite de 3,5 cm
    closeShape: true,
    cap: Mesh.CAP_ALL,
    sideOrientation: Mesh.DOUBLESIDE,
  }, scene)
  const center = mesh.getBoundingInfo().boundingBox.center
  mesh.bakeTransformIntoVertices(Matrix.Translation(-center.x, -center.y, -center.z))
  mesh.material = mat
  return mesh
}

/** Pose la chaussure VOLTA V1 en lévitation au-dessus de `base` (rotation de présentoir). */
export function createVoltaShoe(scene: Scene, base: Vector3): void {
  const root = new TransformNode('volta_shoe', scene)
  root.position = base.clone()

  const upperMat = shoeMat(scene, 'volta_upper', '#e7eef3', { specPower: 48 })
  const soleMat = shoeMat(scene, 'volta_sole', '#121820', { specPower: 32, specular: 0.35 })
  const chromeMat = shoeMat(scene, 'volta_chrome', '#cfe4f2', { specPower: 256, specular: 1, emissive: '#ffffff', emissiveScale: 0.05 })
  const darkMat = shoeMat(scene, 'volta_dark', '#0b0f15', { specPower: 96, specular: 0.4 })
  const glowMat = shoeMat(scene, 'volta_glow', '#061018', { emissive: '#2ef0ff', emissiveScale: 1.6 })
  const hotMat = shoeMat(scene, 'volta_hot', '#100307', { emissive: '#ff3d7f', emissiveScale: 1.2 })
  const glassMat = shoeMat(scene, 'volta_glass', '#9fe8ff', { alpha: 0.45, emissive: '#9fe8ff', emissiveScale: 0.25 })

  const slice = (name: string, f: (u: number) => Pt[], a: number, b: number, n: number, mat: StandardMaterial): void => {
    loftMesh(name, scene, n, (t) => f(a + (b - a) * t), mat).parent = root
  }

  // tige + semelle + liseré lumineux
  loftMesh('volta_upper', scene, 150, (u) => dome(u, 1, 1), upperMat).parent = root
  loftMesh('volta_sole', scene, 150, (u) => soleSec(u, 1), soleMat).parent = root
  loftMesh('volta_band', scene, 150, bandSec, glowMat).parent = root

  // pare-pointe + talon chromé + sangle d'instep
  slice('volta_toecap', (u) => dome(u, 1.028, 1.012, -0.004, 3.1), 0, 0.17, 26, darkMat)
  slice('volta_heel', (u) => dome(u, 1.03, 1.01, -0.004, 3.0), 0.80, 1, 28, chromeMat)
  slice('volta_strap_dark', (u) => dome(u, 1.045, 1.02, -0.01, 3.2), 0.50, 0.60, 16, darkMat)
  slice('volta_strap_glow', (u) => dome(u, 1.052, 1.028, -0.012, 3.2), 0.645, 0.70, 12, glowMat)

  // nervures latérales
  for (const [i, u0] of [0.30, 0.38, 0.46].entries()) {
    slice(`volta_rib_${i}`, (u) => dome(u, 1.022, 1.006, -0.02, 3.4), u0, u0 + 0.028, 8, chromeMat)
  }

  // col de cheville : chaussette technique + anneau lumineux
  slice('volta_collar', (u) => dome(u, 0.90, 1, 0.013, 3.0), 0.70, 0.985, 30, darkMat)
  slice('volta_collar_glow', (u) => dome(u, 0.915, 1, 0.016, 3.0), 0.70, 0.722, 6, glowMat)
  const cu = 0.84
  const cx = X(cu)
  const cy = st(cu) + (h(cu) - BOWL(cu)) + 0.03
  const ankleRing = MeshBuilder.CreateSphere('volta_ankle_ring', { diameter: 0.24, segments: 16 }, scene)
  ankleRing.scaling = new Vector3(0.95, 0.17, 1.25)
  ankleRing.position = new Vector3(cx, cy, 0)
  ankleRing.material = glowMat
  ankleRing.parent = root
  const ankleRim = MeshBuilder.CreateTorus('volta_ankle_rim', { diameter: 0.25, thickness: 0.032, tessellation: 40 }, scene)
  ankleRim.rotation.x = -Math.PI / 2
  ankleRim.scaling = new Vector3(0.95, 1.25, 1)
  ankleRim.position = new Vector3(cx, cy, 0)
  ankleRim.material = chromeMat
  ankleRim.parent = root

  // module technique sous la voûte (chrome + vitre)
  const pod = MeshBuilder.CreateSphere('volta_pod', { diameter: 0.42, segments: 20 }, scene)
  pod.scaling = new Vector3(1.9, 0.42, 0.95)
  pod.position = new Vector3(X(0.60), sb(0.60) - 0.03, 0)
  pod.material = chromeMat
  pod.parent = root
  const podGlass = MeshBuilder.CreateSphere('volta_pod_glass', { diameter: 0.37, segments: 18 }, scene)
  podGlass.scaling = new Vector3(1.75, 0.34, 0.80)
  podGlass.position = new Vector3(X(0.60), sb(0.60) - 0.042, 0)
  podGlass.material = glassMat
  podGlass.parent = root

  // hydrofoils déployés (état AQUA du concept)
  for (const side of [-1, 1] as const) {
    const pivot = new TransformNode(`volta_foil_${side}`, scene)
    pivot.position = new Vector3(X(0.48), sb(0.48) + 0.015, side * w(0.48) * 1.02)
    pivot.rotation.x = side * 0.28
    pivot.parent = root

    const strut = MeshBuilder.CreateCylinder(`volta_strut_${side}`, {
      diameterTop: 0.056, diameterBottom: 0.068, height: 0.30, tessellation: 16,
    }, scene)
    strut.rotation.x = Math.PI / 2
    strut.position = new Vector3(0, -0.02, side * 0.14)
    strut.material = chromeMat
    strut.parent = pivot

    const blade = bladeMesh(`volta_blade_${side}`, scene, upperMat)
    blade.rotation.x = Math.PI / 2
    blade.position = new Vector3(0.02, -0.05, side * 0.42)
    blade.parent = pivot

    const edge = MeshBuilder.CreateBox(`volta_foil_edge_${side}`, { width: 1.24, height: 0.016, depth: 0.045 }, scene)
    edge.position = new Vector3(0.26, -0.05, side * 0.42)
    edge.material = glowMat
    edge.parent = pivot
  }

  // 4 rotors sous la semelle
  for (const [ux, uz] of [[0.22, 1], [0.22, -1], [0.86, 1], [0.86, -1]] as const) {
    const px = X(ux)
    const pz = uz * w(ux) * 0.62
    const py = sb(ux) - 0.02

    const housing = MeshBuilder.CreateCylinder(`volta_rotor_${ux}_${uz}`, {
      diameterTop: 0.23, diameterBottom: 0.19, height: 0.11, tessellation: 24,
    }, scene)
    housing.position = new Vector3(px, py, pz)
    housing.material = darkMat
    housing.parent = root

    const lip = MeshBuilder.CreateTorus(`volta_rotor_lip_${ux}_${uz}`, { diameter: 0.2, thickness: 0.024, tessellation: 28 }, scene)
    lip.rotation.x = Math.PI / 2
    lip.position = new Vector3(px, py - 0.05, pz)
    lip.material = chromeMat
    lip.parent = root

    const core = MeshBuilder.CreateDisc(`volta_rotor_core_${ux}_${uz}`, { radius: 0.085, tessellation: 28 }, scene)
    core.rotation.x = Math.PI / 2
    core.position = new Vector3(px, py - 0.056, pz)
    core.material = hotMat
    core.parent = root
  }

  // lévitation : oscillation douce + rotation lente de présentoir
  let t = 0
  scene.onBeforeRenderObservable.add(() => {
    t += scene.getEngine().getDeltaTime() / 1000
    root.position.y = base.y + Math.sin(t * 1.25) * 0.035
    root.rotation.y = t * 0.4
  })
}
