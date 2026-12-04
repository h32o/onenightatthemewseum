import {
  Color3,
  DynamicTexture,
  MeshBuilder,
  PointLight,
  Scene,
  StandardMaterial,
  Vector3,
} from '@babylonjs/core'
import { FLOOR_TOP_Y, flatMat } from './common'

/**
 * Décor « parfait » de l'Entrée : enseigne au-dessus des portes fermées,
 * plan du musée affiché, tapis, banque d'accueil, bancs d'attente,
 * poteaux de guidage, plantes et plinthes. (Le métro est dans sa propre
 * salle : Decor/metroRoom.ts, accessible via le TP du mur ouest.)
 */
export function createEntreeDecor(scene: Scene): void {
  const wood = flatMat(scene, 'entree_wood', '#6f5233')
  const gold = flatMat(scene, 'entree_gold', '#c9a227', { emissive: 0.3 })
  const velvet = flatMat(scene, 'entree_velvet', '#7d1f2e')
  const darkWood = flatMat(scene, 'entree_dark_wood', '#3a2a1c')

  // Lumière d'ambiance chaude au centre du hall
  const hallLight = new PointLight('entree_light', new Vector3(10, 4.2, 20.25), scene)
  hallLight.intensity = 0.4
  hallLight.diffuse = new Color3(1, 0.85, 0.65)

  // ── Plinthes sur les 4 murs (murs finis) ──
  const skirtingMat = flatMat(scene, 'entree_skirting_mat', '#5a544a')
  const skirtings = [
    { size: { width: 0.06, height: 0.45, depth: 39.8 }, pos: new Vector3(0.35, FLOOR_TOP_Y + 0.225, 20.25) },
    { size: { width: 0.06, height: 0.45, depth: 39.8 }, pos: new Vector3(19.77, FLOOR_TOP_Y + 0.225, 20.25) },
    { size: { width: 19.6, height: 0.45, depth: 0.06 }, pos: new Vector3(10, FLOOR_TOP_Y + 0.225, 0.5) },
    { size: { width: 19.6, height: 0.45, depth: 0.06 }, pos: new Vector3(10, FLOOR_TOP_Y + 0.225, 40.12) },
  ]
  skirtings.forEach((s, i) => {
    const skirting = MeshBuilder.CreateBox(`entree_skirting_${i}`, s.size, scene)
    skirting.position = s.pos
    skirting.material = skirtingMat
  })

  // ── Tapis d'entrée double épaisseur devant les portes ouest ──
  const doormatBorder = MeshBuilder.CreateBox(
    'entree_doormat_border',
    { width: 5.2, height: 0.05, depth: 3.9 },
    scene,
  )
  doormatBorder.position = new Vector3(3, FLOOR_TOP_Y + 0.025, 20.25)
  doormatBorder.material = flatMat(scene, 'entree_doormat_border_mat', '#5a1f1c')

  const doormatInner = MeshBuilder.CreateBox(
    'entree_doormat_inner',
    { width: 4.4, height: 0.05, depth: 3.1 },
    scene,
  )
  doormatInner.position = new Vector3(3, FLOOR_TOP_Y + 0.04, 20.25)
  doormatInner.material = flatMat(scene, 'entree_doormat_inner_mat', '#8a2622')

  // ── Portes d'entrée fermées (double battant) sur le mur ouest ──
  const doorMat = flatMat(scene, 'entree_door_mat', '#4a3524')
  const doorZs = [19.03, 21.47]
  doorZs.forEach((z, i) => {
    const door = MeshBuilder.CreateBox(
      `entree_door_${i}`,
      { width: 0.1, height: 3.3, depth: 2.35 },
      scene,
    )
    door.position = new Vector3(0.4, FLOOR_TOP_Y + 1.65, z)
    door.material = doorMat
    door.checkCollisions = true

    // Poignée dorée côté passage central
    const handle = MeshBuilder.CreateCylinder(
      `entree_handle_${i}`,
      { diameter: 0.06, height: 0.4, tessellation: 12 },
      scene,
    )
    handle.rotation.x = Math.PI / 2
    handle.position = new Vector3(0.48, FLOOR_TOP_Y + 1.4, i === 0 ? 20.02 : 20.48)
    handle.material = gold
  })

  // ── Enseigne « ENTRÉE » au-dessus des portes ──
  const signTex = new DynamicTexture('entree_sign_tex', { width: 512, height: 128 }, scene, true)
  signTex.hasAlpha = true
  const sctx = signTex.getContext() as unknown as CanvasRenderingContext2D
  sctx.fillStyle = '#2a2320'
  sctx.fillRect(0, 0, 512, 128)
  sctx.strokeStyle = '#c9a227'
  sctx.lineWidth = 6
  sctx.strokeRect(10, 10, 492, 108)
  sctx.fillStyle = '#e8c15a'
  sctx.font = 'bold 72px Georgia'
  sctx.textAlign = 'center'
  sctx.textBaseline = 'middle'
  sctx.fillText('ENTRÉE', 256, 68)
  signTex.update()

  const sign = MeshBuilder.CreatePlane('entree_sign', { width: 2.8, height: 0.7 }, scene)
  sign.rotation.y = -Math.PI / 2 // face visible depuis l'intérieur du hall
  sign.position = new Vector3(0.45, FLOOR_TOP_Y + 3.8, 20.25)
  sign.material = texturedMat(scene, 'entree_sign_mat', signTex)

  // ── Plan du musée encadré sur le mur est ──
  const posterFrame = MeshBuilder.CreateBox(
    'entree_poster_frame',
    { width: 0.08, height: 2.7, depth: 2.2 },
    scene,
  )
  posterFrame.position = new Vector3(19.72, FLOOR_TOP_Y + 2.3, 30.5)
  posterFrame.material = darkWood

  const posterTex = new DynamicTexture('entree_poster_tex', { width: 256, height: 320 }, scene, true)
  const pctx = posterTex.getContext() as unknown as CanvasRenderingContext2D
  pctx.fillStyle = '#efe9dc'
  pctx.fillRect(0, 0, 256, 320)
  pctx.fillStyle = '#1d1a16'
  pctx.font = 'bold 22px Georgia'
  pctx.textAlign = 'center'
  pctx.textBaseline = 'alphabetic'
  pctx.fillText('PLAN DU MUSÉE', 128, 28)
  // Salles colorées comme plan.png (x: px = 24 + wx*3.4 ; y: py = 40 + (80 - wz)*3.3)
  const blocks: [number, number, number, number, string, string][] = [
    [24, 39, 68, 65, '#9ead63', 'Médecine'],
    [94, 39, 135, 65, '#56a8d8', 'Aquatiques'],
    [25, 102, 136, 66, '#b07cc6', 'Art IA'],
    [163, 105, 68, 131, '#76c79a', 'Spatiaux'],
    [24, 155, 68, 145, '#eeeae0', 'Entrée'],
    [94, 156, 68, 66, '#e86f61', 'Décathlon'],
    [95, 224, 135, 76, '#f2e07b', 'Techno'],
  ]
  for (const [x, y, w, h, color, label] of blocks) {
    pctx.fillStyle = color
    pctx.fillRect(x, y, w, h)
    pctx.strokeStyle = '#1d1a16'
    pctx.lineWidth = 2
    pctx.strokeRect(x, y, w, h)
    pctx.fillStyle = '#1d1a16'
    pctx.font = 'bold 11px sans-serif'
    pctx.fillText(label, x + w / 2, y + h / 2 + 4)
  }
  // « Vous êtes ici » au centre de l'Entrée
  pctx.fillStyle = '#c0392b'
  pctx.beginPath()
  pctx.arc(58, 237, 5, 0, Math.PI * 2)
  pctx.fill()
  posterTex.update()

  const poster = MeshBuilder.CreatePlane('entree_poster', { width: 2.0, height: 2.5 }, scene)
  poster.rotation.y = Math.PI / 2 // face visible depuis l'intérieur du hall
  poster.position = new Vector3(19.66, FLOOR_TOP_Y + 2.3, 30.5)
  poster.material = texturedMat(scene, 'entree_poster_mat', posterTex)

  // ── Banque d'accueil (à l'écart du spawn et des deux passages) ──
  const desk = MeshBuilder.CreateBox(
    'entree_desk',
    { width: 1.6, height: 1.15, depth: 5 },
    scene,
  )
  desk.position = new Vector3(15.5, FLOOR_TOP_Y + 0.575, 26.5)
  desk.material = wood
  desk.checkCollisions = true

  // Bandeau décoratif rouge sur la face avant de l'accueil
  const deskStrip = MeshBuilder.CreateBox(
    'entree_desk_strip',
    { width: 0.06, height: 1.15, depth: 5 },
    scene,
  )
  deskStrip.position = new Vector3(14.68, FLOOR_TOP_Y + 0.575, 26.5)
  deskStrip.material = velvet

  const deskTop = MeshBuilder.CreateBox(
    'entree_desk_top',
    { width: 1.9, height: 0.1, depth: 5.4 },
    scene,
  )
  deskTop.position = new Vector3(15.5, FLOOR_TOP_Y + 1.2, 26.5)
  deskTop.material = flatMat(scene, 'entree_desk_top_mat', '#d8d2c4')

  // Sonnette d'accueil dorée
  const bellBase = MeshBuilder.CreateCylinder(
    'entree_bell_base',
    { diameter: 0.2, height: 0.04, tessellation: 16 },
    scene,
  )
  bellBase.position = new Vector3(15.5, FLOOR_TOP_Y + 1.27, 27.3)
  bellBase.material = gold
  const bell = MeshBuilder.CreateSphere('entree_bell', { diameter: 0.24, segments: 12 }, scene)
  bell.position = new Vector3(15.5, FLOOR_TOP_Y + 1.4, 27.3)
  bell.material = gold

  // ── Bancs d'attente avec pieds, près du mur sud ──
  for (const x of [6, 14]) {
    const seat = MeshBuilder.CreateBox(
      `entree_bench_seat_${x}`,
      { width: 3.2, height: 0.14, depth: 1.0 },
      scene,
    )
    seat.position = new Vector3(x, FLOOR_TOP_Y + 0.57, 2.2)
    seat.material = wood
    seat.checkCollisions = true

    for (const side of [-1, 1]) {
      const leg = MeshBuilder.CreateBox(
        `entree_bench_leg_${x}_${side}`,
        { width: 0.14, height: 0.45, depth: 0.85 },
        scene,
      )
      leg.position = new Vector3(x + side * 1.35, FLOOR_TOP_Y + 0.225, 2.2)
      leg.material = darkWood
    }
  }

  // ── Poteaux de guidage avec cordons rouges devant les portes ──
  const postZs = [16.2, 18.6, 21.9, 24.3]
  const POST_X = 2.6
  postZs.forEach((z, i) => {
    const post = MeshBuilder.CreateCylinder(
      `entree_post_${i}`,
      { diameter: 0.14, height: 0.95, tessellation: 12 },
      scene,
    )
    post.position = new Vector3(POST_X, FLOOR_TOP_Y + 0.475, z)
    post.material = gold
    post.checkCollisions = true

    const base = MeshBuilder.CreateCylinder(
      `entree_post_base_${i}`,
      { diameter: 0.32, height: 0.06, tessellation: 16 },
      scene,
    )
    base.position = new Vector3(POST_X, FLOOR_TOP_Y + 0.03, z)
    base.material = gold

    const cap = MeshBuilder.CreateSphere(`entree_post_cap_${i}`, { diameter: 0.2, segments: 10 }, scene)
    cap.position = new Vector3(POST_X, FLOOR_TOP_Y + 1.0, z)
    cap.material = gold
  })
  // Cordons de guidage de part et d'autre du passage central (sans bloquer l'accès au TP)
  for (const [a, b] of [[0, 1], [2, 3]] as const) {
    const z1 = postZs[a]
    const z2 = postZs[b]
    const rope = MeshBuilder.CreateCylinder(
      `entree_rope_${a}`,
      { diameter: 0.05, height: z2 - z1, tessellation: 8 },
      scene,
    )
    rope.rotation.x = Math.PI / 2
    rope.position = new Vector3(POST_X, FLOOR_TOP_Y + 0.88, (z1 + z2) / 2)
    rope.material = velvet
  }

  // ── Plantes vertes aux quatre coins du hall ──
  const potMat = flatMat(scene, 'entree_pot_mat', '#8a4a32')
  const leafMat = flatMat(scene, 'entree_leaf_mat', '#3e7d44')
  const leafDarkMat = flatMat(scene, 'entree_leaf_dark_mat', '#356b3a')
  const plantSpots: [number, number][] = [
    [2.2, 2.2],
    [17.8, 2.2],
    [2.2, 38.5],
    [17.5, 38.5],
  ]
  plantSpots.forEach(([x, z], i) => {
    const pot = MeshBuilder.CreateCylinder(
      `entree_plant_pot_${i}`,
      { diameterTop: 0.55, diameterBottom: 0.4, height: 0.6, tessellation: 16 },
      scene,
    )
    pot.position = new Vector3(x, FLOOR_TOP_Y + 0.3, z)
    pot.material = potMat
    pot.checkCollisions = true

    const foliage1 = MeshBuilder.CreateSphere(`entree_plant_f1_${i}`, { diameter: 0.95, segments: 10 }, scene)
    foliage1.position = new Vector3(x, FLOOR_TOP_Y + 0.95, z)
    foliage1.material = leafMat

    const foliage2 = MeshBuilder.CreateSphere(`entree_plant_f2_${i}`, { diameter: 0.7, segments: 10 }, scene)
    foliage2.position = new Vector3(x + 0.15, FLOOR_TOP_Y + 1.35, z - 0.1)
    foliage2.material = leafDarkMat
  })
}

/** Material texturé (diffuse + emissive) pour les panneaux/affiches. */
function texturedMat(scene: Scene, name: string, tex: DynamicTexture): StandardMaterial {
  const mat = new StandardMaterial(name, scene)
  mat.diffuseTexture = tex
  mat.emissiveTexture = tex
  mat.backFaceCulling = true
  return mat
}
