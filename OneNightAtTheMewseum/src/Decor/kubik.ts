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
 * Tente-cube « KUBIK ONE » (transposée du rendu three.js cube-habitat),
 * présentée déployée (état MAISON) : noyau technique, plancher, parois en
 * toile, façade vitrée, toiture sur vérins avec toile photovoltaïque,
 * auvent, ancres et mobilier intérieur.
 */
export function createKubikTent(scene: Scene, base: Vector3, rotationY = 0): void {
  const root = new TransformNode('kubik_tent', scene)
  root.position = base.clone()
  root.rotation.y = rotationY

  const mk = (name: string, hex: string, opts: { emissive?: string; scale?: number; alpha?: number; spec?: number } = {}): StandardMaterial => {
    const m = new StandardMaterial(name, scene)
    m.diffuseColor = Color3.FromHexString(hex)
    m.emissiveColor = opts.emissive ? Color3.FromHexString(opts.emissive).scale(opts.scale ?? 1) : Color3.Black()
    if (opts.alpha !== undefined) m.alpha = opts.alpha
    const s = opts.spec ?? 0.4
    m.specularColor = new Color3(s, s, s)
    m.maxSimultaneousLights = 8
    return m
  }

  const shell = mk('kubik_shell', '#d9d2c4')
  const dark = mk('kubik_dark', '#151a1d', { spec: 0.5 })
  const fabric = mk('kubik_fabric', '#2f4f46', { spec: 0.15 })
  const wood = mk('kubik_wood', '#b08456', { spec: 0.2 })
  const chrome = mk('kubik_chrome', '#cdd9d8', { spec: 1 })
  const solar = mk('kubik_solar', '#0a1220', { spec: 0.9, emissive: '#1c3a6e', scale: 0.35 })
  const glow = mk('kubik_glow', '#031108', { emissive: '#7ce8b0', scale: 1.5 })
  const warm = mk('kubik_warm', '#180d03', { emissive: '#ffb563', scale: 2.2 })
  const glass = mk('kubik_glass', '#bfe6ff', { alpha: 0.4, emissive: '#bfe6ff', scale: 0.15 })

  const box = (name: string, w: number, h: number, d: number, x: number, y: number, z: number, material: StandardMaterial, solid = false): Mesh => {
    const b = MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene)
    b.position.set(x, y, z)
    b.material = material
    b.parent = root
    if (solid) b.checkCollisions = true
    return b
  }

  // noyau technique central
  box('kubik_core', 0.95, 0.24, 0.95, 0, 0.12, 0, dark, true)
  const coreRing = MeshBuilder.CreateTorus('kubik_core_ring', { diameter: 0.98, thickness: 0.026, tessellation: 40 }, scene)
  // CreateTorus est deja a plat dans le plan XZ : le redresser enfoncait
  // l'anneau de 0,11 m sous le sol.
  coreRing.position.y = 0.235
  coreRing.material = glow
  coreRing.parent = root

  // plancher déployé + lames bois
  box('kubik_floor', 2.55, 0.09, 2.19, 0, 0.265, 0, shell, true)
  for (let i = -5; i <= 5; i++) {
    box(`kubik_plank_${i}`, 2.42, 0.016, 0.14, 0, 0.32, i * 0.18, wood)
  }

  // parois (toile tendue) + liserés lumineux en tête
  box('kubik_wall_front', 0.07, 1.45, 2.19, 1.275, 0.96, 0, dark)
  box('kubik_wall_back', 0.07, 1.45, 2.19, -1.275, 0.96, 0, fabric)
  box('kubik_wall_left', 2.55, 1.45, 0.07, 0, 0.96, 1.095, fabric)
  box('kubik_wall_right', 2.55, 1.45, 0.07, 0, 0.96, -1.095, fabric)
  box('kubik_glow_front', 0.09, 0.05, 2.19, 1.275, 1.66, 0, glow)
  box('kubik_glow_back', 0.09, 0.05, 2.19, -1.275, 1.66, 0, glow)
  box('kubik_glow_left', 2.55, 0.05, 0.09, 0, 1.66, 1.095, glow)
  box('kubik_glow_right', 2.55, 0.05, 0.09, 0, 1.66, -1.095, glow)

  // façade : montants, linteau, vantail vitré entrouvert
  box('kubik_post_1', 0.10, 1.45, 0.52, 1.275, 0.96, 0.835, shell)
  box('kubik_post_2', 0.10, 1.45, 0.52, 1.275, 0.96, -0.835, shell)
  box('kubik_head', 0.10, 0.30, 1.15, 1.275, 1.535, 0, shell)
  const doorPivot = new TransformNode('kubik_door_pivot', scene)
  doorPivot.position.set(1.275, 0.235, 0.555)
  doorPivot.rotation.y = -1.2 // porte entrouverte
  doorPivot.parent = root
  const door = MeshBuilder.CreateBox('kubik_door', { width: 0.05, height: 1.14, depth: 1.08 }, scene)
  door.position.set(0, 0.57, -0.545)
  door.material = glass
  door.parent = doorPivot
  const doorFrame = MeshBuilder.CreateBox('kubik_door_frame', { width: 0.065, height: 1.17, depth: 0.07 }, scene)
  doorFrame.position.set(0, 0.57, -1.07)
  doorFrame.material = dark
  doorFrame.parent = doorPivot

  // bandeau vitré sur la paroi gauche (z +1.095)
  const pane = MeshBuilder.CreateBox('kubik_pane', { width: 1.86, height: 0.44, depth: 0.05 }, scene)
  pane.position.set(0, 1.02, 1.13)
  pane.material = glass
  pane.parent = root
  box('kubik_pane_frame_top', 1.94, 0.035, 0.02, 0, 1.25, 1.145, dark)
  box('kubik_pane_frame_bot', 1.94, 0.035, 0.02, 0, 0.79, 1.145, dark)

  // toiture sur vérins (hauteur déployée : 1.98)
  const ROOF_Y = 1.98
  box('kubik_roof_hub', 1.0, 0.2, 1.0, 0, ROOF_Y, 0, dark)
  box('kubik_ridge', 2.40, 0.05, 0.10, 0, ROOF_Y - 0.07, 0, warm)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const strut = MeshBuilder.CreateCylinder(`kubik_strut_${sx}_${sz}`, { diameterTop: 0.064, diameterBottom: 0.08, height: 1.74, tessellation: 12 }, scene)
      strut.position.set(sx * 0.4, 0.24 + 0.87, sz * 0.4)
      strut.material = chrome
      strut.parent = root
    }
  }
  // 2 panneaux de toit inclinés ±0.30 rad avec toile photovoltaïque
  for (const s of [-1, 1] as const) {
    const panel = MeshBuilder.CreateBox(`kubik_roof_${s}`, { width: 1.0, height: 0.07, depth: 2.3 }, scene)
    panel.position.set(s * 0.978, ROOF_Y - 0.148, 0)
    panel.rotation.z = s * 0.3
    panel.material = shell
    panel.parent = root
    const pv = MeshBuilder.CreateBox(`kubik_pv_${s}`, { width: 0.92, height: 0.03, depth: 2.12 }, scene)
    pv.position.set(s * 0.995, ROOF_Y - 0.09, 0)
    pv.rotation.z = s * 0.3
    pv.material = solar
    pv.parent = root
    for (let i = -3; i <= 3; i++) {
      const line = MeshBuilder.CreateBox(`kubik_pv_line_${s}_${i}`, { width: 0.9, height: 0.008, depth: 0.014 }, scene)
      // position le long du panneau incliné
      const along = i * 0.3
      line.position.set(s * (0.995 - along * Math.sin(s * 0.3)), ROOF_Y - 0.07 + along * Math.cos(s * 0.3) - 0.02, along)
      line.material = glow
      line.parent = root
    }
  }
  // auvent incliné côté façade + mâts
  const awning = MeshBuilder.CreateBox('kubik_awning', { width: 0.95, height: 0.05, depth: 2.0 }, scene)
  awning.position.set(1.90, 1.70, 0)
  awning.rotation.z = -0.58
  awning.material = fabric
  awning.parent = root
  for (const s of [-1, 1] as const) {
    const pole = MeshBuilder.CreateCylinder(`kubik_pole_${s}`, { diameterTop: 0.044, diameterBottom: 0.052, height: 1.18, tessellation: 10 }, scene)
    pole.position.set(2.22, 0.59, s * 0.92)
    pole.material = chrome
    pole.parent = root
  }

  // ancres rétractées (anneaux lumineux au sol)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const ring = MeshBuilder.CreateTorus(`kubik_anchor_${sx}_${sz}`, { diameter: 0.17, thickness: 0.024, tessellation: 24 }, scene)
      ring.rotation.x = Math.PI / 2
      ring.position.set(sx * 1.135, 0.15, sz * 0.955)
      ring.material = glow
      ring.parent = root
    }
  }

  // mobilier intérieur : couchette, table, caisse, réservoir
  box('kubik_bed_frame', 1.76, 0.14, 0.76, -0.30, 0.37, -0.60, wood)
  box('kubik_bed_mattress', 1.70, 0.14, 0.70, -0.30, 0.50, -0.60, fabric)
  box('kubik_pillow', 0.40, 0.11, 0.56, -1.00, 0.615, -0.60, shell)
  box('kubik_table', 0.56, 0.05, 0.50, 0.72, 0.64, 0.50, wood)
  const tableLeg = MeshBuilder.CreateCylinder('kubik_table_leg', { diameterTop: 0.07, diameterBottom: 0.11, height: 0.38, tessellation: 12 }, scene)
  tableLeg.position.set(0.72, 0.43, 0.50)
  tableLeg.material = chrome
  tableLeg.parent = root
  box('kubik_crate', 0.46, 0.56, 0.60, -0.98, 0.56, 0.62, dark)
  box('kubik_tray', 0.44, 0.04, 0.56, -0.98, 0.86, 0.62, chrome)
  box('kubik_lamp', 0.28, 0.035, 0.28, -0.98, 0.885, 0.62, warm)
  const tank = MeshBuilder.CreateCylinder('kubik_tank', { diameter: 0.32, height: 0.66, tessellation: 20 }, scene)
  tank.rotation.z = Math.PI / 2
  tank.position.set(-0.20, 0.44, 0.80)
  tank.material = chrome
  tank.parent = root
  box('kubik_ceiling_light', 1.90, 0.035, 0.05, 0, 1.58, 0, warm)

  // collision globale : un bloc invisible englobe la tente (on ne la traverse pas)
  const collider = MeshBuilder.CreateBox('kubik_collider', { width: 2.6, height: 2.2, depth: 2.25 }, scene)
  collider.position.set(0.35, 1.1, 0)
  collider.isVisible = false
  collider.checkCollisions = true
  collider.parent = root
}
