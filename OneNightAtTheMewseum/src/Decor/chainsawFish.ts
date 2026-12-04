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
 * « Poisson-Tronçonneuse » (transposé du rendu three.js vers Babylon.js) :
 * poisson orange au museau-tronçonneuse, chaîne de maillons animée le long
 * de la barre, nageoires extrudées, nage houle + coups d'accélérateur.
 */

type P2 = [number, number]

function mat(scene: Scene, name: string, hex: string, opts: { alpha?: number; spec?: number } = {}): StandardMaterial {
  const m = new StandardMaterial(name, scene)
  m.diffuseColor = Color3.FromHexString(hex)
  const s = opts.spec ?? 0.4
  m.specularColor = new Color3(s, s, s)
  if (opts.alpha !== undefined) m.alpha = opts.alpha
  m.backFaceCulling = false
  m.twoSidedLighting = true
  m.maxSimultaneousLights = 8
  return m
}

function quadPts(p0: P2, c: P2, p1: P2, n: number): P2[] {
  const out: P2[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t
    out.push([s * s * p0[0] + 2 * s * t * c[0] + t * t * p1[0], s * s * p0[1] + 2 * s * t * c[1] + t * t * p1[1]])
  }
  return out
}

function shapeMesh(name: string, scene: Scene, outline: P2[], depth: number, material: StandardMaterial): Mesh {
  const shape = outline.map((p) => new Vector3(p[0], p[1], 0))
  const m = MeshBuilder.ExtrudeShape(name, {
    shape,
    path: [new Vector3(0, 0, -depth / 2), new Vector3(0, 0, depth / 2)],
    closeShape: true,
    cap: Mesh.CAP_ALL,
    sideOrientation: Mesh.DOUBLESIDE,
  }, scene)
  m.material = material
  return m
}

export function createChainsawFish(scene: Scene, base: Vector3, swimMin: number, swimMax: number): void {
  const SCALE = 0.42
  const fish = new TransformNode('chainsaw_fish', scene)
  fish.position = base.clone()
  fish.scaling = new Vector3(SCALE, SCALE, SCALE)

  const orange = mat(scene, 'csf_orange', '#ff7a1c', { spec: 0.5 })
  const orangeDark = mat(scene, 'csf_orange_dark', '#e05a05', { spec: 0.45 })
  const fin = mat(scene, 'csf_fin', '#ffa14d', { alpha: 0.92, spec: 0.3 })
  const metal = mat(scene, 'csf_metal', '#565c66', { spec: 0.9 })
  const dark = mat(scene, 'csf_dark', '#2e3338', { spec: 0.7 })
  const linkMat = mat(scene, 'csf_link', '#3a4046', { spec: 0.8 })
  const cutter = mat(scene, 'csf_cutter', '#c9d2da', { spec: 0.9 })
  const white = mat(scene, 'csf_white', '#f4f7fa', { spec: 0.6 })
  const black = mat(scene, 'csf_black', '#14181c', { spec: 0.7 })

  // corps du poisson (orange)
  const body = MeshBuilder.CreateSphere('csf_body', { diameter: 2, segments: 32 }, scene)
  body.scaling = new Vector3(1.45, 0.95, 0.6)
  body.material = orange
  body.parent = fish
  body.checkCollisions = true
  const belly = MeshBuilder.CreateSphere('csf_belly', { diameter: 2, segments: 24 }, scene)
  belly.scaling = new Vector3(1.15, 0.62, 0.5)
  belly.position.set(0.1, -0.42, 0)
  belly.material = orangeDark
  belly.parent = fish

  // ouïes : trois anneaux plaqués sur chaque flanc
  for (const s of [1, -1] as const) {
    for (let i = 0; i < 3; i++) {
      const g = MeshBuilder.CreateTorus(`csf_gill_${s}_${i}`, { diameter: 2 * (0.3 - i * 0.07), thickness: 0.036, tessellation: 24 }, scene)
      g.position.set(0.55 - i * 0.09, 0.1, s * 0.43)
      g.rotation.set(0, s * (Math.PI / 2 - 0.35), Math.PI * 0.6)
      g.scaling = new Vector3(1, 1, 0.4)
      g.material = orangeDark
      g.parent = fish
    }
  }

  // yeux
  for (const s of [1, -1] as const) {
    const eye = MeshBuilder.CreateSphere(`csf_eye_${s}`, { diameter: 0.34, segments: 18 }, scene)
    eye.position.set(0.88, 0.3, s * 0.42)
    eye.material = white
    eye.parent = fish
    const pupil = MeshBuilder.CreateSphere(`csf_pupil_${s}`, { diameter: 0.17, segments: 12 }, scene)
    pupil.position.set(0.92, 0.3, s * 0.52)
    pupil.material = black
    pupil.parent = fish
  }

  // ── la tronçonneuse (museau) ──
  const saw = new TransformNode('csf_saw', scene)
  saw.position.set(1.42, 0.05, 0)
  saw.rotation.z = -0.06
  saw.parent = fish

  const cheek = MeshBuilder.CreateSphere('csf_cheek', { diameter: 1.24, segments: 24 }, scene)
  cheek.scaling = new Vector3(0.85, 0.72, 0.68)
  cheek.position.set(-0.15, 0, 0)
  cheek.material = orange
  cheek.parent = saw

  // barre (guide) de la chaîne + poulie de nez
  const BAR_B = 2.3
  const BAR_H = 0.155
  const bar = MeshBuilder.CreateBox('csf_bar', { width: BAR_B, height: BAR_H * 2, depth: 0.055 }, scene)
  bar.position.x = BAR_B / 2 + 0.18
  bar.material = metal
  bar.parent = saw
  const nose = MeshBuilder.CreateCylinder('csf_bar_nose', { diameter: BAR_H * 2, height: 0.055, tessellation: 24 }, scene)
  nose.rotation.x = Math.PI / 2
  nose.position.set(BAR_B + 0.18, 0, 0)
  nose.material = metal
  nose.parent = saw

  // chaîne animée : 56 maillons suivant le pourtour « stade » de la barre
  const H = 0.21
  const S = BAR_B + 0.18 - H
  const PER = 4 * S + 2 * Math.PI * H
  const N_LINKS = 56
  const pathPoint = (sIn: number): [number, number] => {
    let s = ((sIn % PER) + PER) % PER
    if (s < 2 * S) return [-S + s, H]
    s -= 2 * S
    if (s < Math.PI * H) {
      const th = Math.PI / 2 - s / H
      return [S + H * Math.cos(th), H * Math.sin(th)]
    }
    s -= Math.PI * H
    if (s < 2 * S) return [S - s, -H]
    s -= 2 * S
    const th = -Math.PI / 2 - s / H
    return [-S + H * Math.cos(th), H * Math.sin(th)]
  }
  const links: { mesh: Mesh; off: number }[] = []
  for (let i = 0; i < N_LINKS; i++) {
    const isCutter = i % 3 === 0
    const l = MeshBuilder.CreateBox(`csf_link_${i}`, isCutter ? { width: 0.13, height: 0.2, depth: 0.075 } : { width: 0.12, height: 0.16, depth: 0.07 }, scene)
    l.material = isCutter ? cutter : linkMat
    l.parent = saw
    links.push({ mesh: l, off: i * (PER / N_LINKS) })
  }

  // dents acérées le long de la barre
  for (let i = 0; i < 6; i++) {
    const th = MeshBuilder.CreateCylinder(`csf_tooth_${i}`, { diameterTop: 0, diameterBottom: 0.1, height: 0.22, tessellation: 8 }, scene)
    th.position.set(0.5 + i * 0.4, i % 2 ? 0.12 : -0.12, 0)
    th.rotation.z = -Math.PI / 2
    th.material = cutter
    th.parent = saw
  }

  // ── nageoires (silhouettes Bézier quadratiques extrudées) ──
  const tailOutline = [
    ...quadPts([0, 0], [0.55, 0.18], [0.85, 0.62], 12),
    ...quadPts([0.85, 0.62], [0.5, 0.22], [0.5, 0], 12).slice(1),
    ...quadPts([0.5, 0], [0.5, -0.22], [0.85, -0.62], 12).slice(1),
    ...quadPts([0.85, -0.62], [0.55, -0.18], [0, 0], 12).slice(1),
  ]
  const tail = shapeMesh('csf_tail', scene, tailOutline, 0.045, fin)
  tail.position.set(-1.35, 0, -0.02)
  tail.rotation.y = Math.PI
  tail.parent = fish

  const dorsalOutline = [
    ...quadPts([0, 0], [0.35, 0.55], [0.95, 0.5], 14),
    [0.85, 0] as P2,
    [0, 0] as P2,
  ]
  const dorsal = shapeMesh('csf_dorsal', scene, dorsalOutline, 0.05, fin)
  dorsal.position.set(-0.35, 0.8, -0.025)
  dorsal.parent = fish

  const pectOutline = [
    ...quadPts([0, 0], [0.35, -0.3], [0.7, -0.15], 12),
    ...quadPts([0.7, -0.15], [0.4, 0.05], [0, 0], 12).slice(1),
  ]
  const pects: Mesh[] = []
  for (const s of [1, -1] as const) {
    const p = shapeMesh(`csf_pect_${s}`, scene, pectOutline, 0.04, fin)
    p.position.set(0.55, -0.28, s * 0.5)
    p.rotation.y = s * 0.9
    p.rotation.z = -0.3
    p.parent = fish
    pects.push(p)
  }

  // ── nage : houle, battement de queue, chaîne en rotation (vroum périodique) ──
  let t = 0
  scene.onBeforeRenderObservable.add(() => {
    const dt = scene.getEngine().getDeltaTime() / 1000
    t += dt

    // va-et-vient lent dans le bassin + cap changement de cap
    const phase = t * 0.1
    const u = phase % 2
    const tri = u < 1 ? u : 2 - u
    fish.position.x = swimMin + (swimMax - swimMin) * tri
    fish.rotation.y = u < 1 ? 0 : Math.PI
    fish.rotation.z = Math.sin(t * 1.1 + 1) * 0.04
    fish.position.y = base.y + Math.sin(t * 1.1) * 0.12 * SCALE

    // queue qui bat + nageoires latérales
    tail.rotation.y = Math.PI + Math.sin(t * 3.2) * 0.38
    pects[0].rotation.x = Math.sin(t * 2.6) * 0.3
    pects[1].rotation.x = -Math.sin(t * 2.6) * 0.3

    // tronçonneuse : la chaîne tourne, coups d'accélérateur périodiques
    const vroum = t % 8 < 2.5
    const speed = vroum ? 9 : 2.2
    for (const l of links) {
      const s = l.off + speed * t
      const [x, y] = pathPoint(s)
      const [x2, y2] = pathPoint(s + 0.01)
      l.mesh.position.set(x, y, 0)
      l.mesh.rotation.z = Math.atan2(y2 - y, x2 - x)
      l.mesh.rotation.x = Math.sin(s * 9) * 0.25
    }
    saw.rotation.x = vroum ? Math.sin(t * 60) * 0.012 : 0
  })
}
