import {
  Color3,
  DynamicTexture,
  MeshBuilder,
  Scene,
  StandardMaterial,
  TransformNode,
  Vector3,
} from '@babylonjs/core'
import { flatMat } from './common'

/**
 * « Gare de Nuit » — l'autre endroit où amène le métro après les 35 min de
 * trajet. Petite plateforme isolée du musée (x ≈ 120), avec quiescence,
 * bandeau de quai, enseigne et un portail de retour vers le musée.
 * Renvoie la position d'apparition du joueur à l'arrivée.
 */
export function createNightStation(scene: Scene): Vector3 {
  const CX = 120
  const CZ = 40

  const stone = flatMat(scene, 'station_stone_mat', '#3a3f47', { emissive: 0.35 })
  const dark = flatMat(scene, 'station_dark_mat', '#14181f', { emissive: 0.25 })
  const yellow = flatMat(scene, 'station_yellow_mat', '#e8c34a', { emissive: 0.5 })

  // quai (sol solide) + bandeau de sécurité
  const floor = MeshBuilder.CreateBox('station_floor', { width: 22, height: 0.3, depth: 14 }, scene)
  floor.position.set(CX, 0.15, CZ)
  floor.material = stone
  floor.checkCollisions = true

  const edge = MeshBuilder.CreateBox('station_edge', { width: 22, height: 0.05, depth: 0.5 }, scene)
  edge.position.set(CX, 0.33, CZ - 5.6)
  edge.material = yellow

  // parois de tunnel (fond + côtés) + toit
  const backWall = MeshBuilder.CreateBox('station_back', { width: 22, height: 5, depth: 0.5 }, scene)
  backWall.position.set(CX, 2.5, CZ + 7)
  backWall.material = dark
  backWall.checkCollisions = true
  for (const s of [-1, 1] as const) {
    const side = MeshBuilder.CreateBox(`station_side_${s}`, { width: 0.5, height: 5, depth: 14 }, scene)
    side.position.set(CX + s * 10.9, 2.5, CZ)
    side.material = dark
    side.checkCollisions = true
  }
  const roof = MeshBuilder.CreateBox('station_roof', { width: 22.4, height: 0.4, depth: 14.4 }, scene)
  roof.position.set(CX, 5.2, CZ)
  roof.material = dark

  // enseigne « GARE DE NUIT »
  const signTex = new DynamicTexture('station_sign_tex', { width: 1024, height: 192 }, scene, true)
  const ctx = signTex.getContext() as unknown as CanvasRenderingContext2D
  ctx.fillStyle = '#101c2c'
  ctx.fillRect(0, 0, 1024, 192)
  ctx.strokeStyle = '#7fd0ff'
  ctx.lineWidth = 6
  ctx.strokeRect(8, 8, 1008, 176)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#cfeaff'
  ctx.font = 'bold 62px sans-serif'
  ctx.fillText('GARE DE NUIT', 512, 84)
  ctx.fillStyle = '#ffd98a'
  ctx.font = 'bold 36px sans-serif'
  ctx.fillText('DÉPÔT — TERMINUS DE LA LIGNE MUSÉE', 512, 152)
  signTex.update()

  const sign = MeshBuilder.CreatePlane('station_sign', { width: 7, height: 1.3 }, scene)
  sign.rotation.y = 0 // face avant vers le sud (quai)
  sign.position.set(CX, 3.7, CZ + 6.7)
  const signMat = new StandardMaterial('station_sign_mat', scene)
  signMat.diffuseTexture = signTex
  signMat.emissiveTexture = signTex
  signMat.emissiveColor = Color3.FromHexString('#ffffff').scale(0.8)
  signMat.maxSimultaneousLights = 8
  sign.material = signMat

  // deux lampadaires de quai
  for (const s of [-1, 1] as const) {
    const pole = MeshBuilder.CreateCylinder(`station_pole_${s}`, { diameter: 0.12, height: 3.6, tessellation: 10 }, scene)
    pole.position.set(CX + s * 6, 1.8, CZ + 5)
    pole.material = dark
    pole.checkCollisions = true
    const lamp = MeshBuilder.CreateSphere(`station_lamp_${s}`, { diameter: 0.45, segments: 12 }, scene)
    lamp.position.set(CX + s * 6, 3.7, CZ + 5)
    lamp.material = flatMat(scene, `station_lamp_mat_${s}`, '#ffe9c4', { emissive: 1.4 })
  }

  // banc d'attente
  const benchSeat = MeshBuilder.CreateBox('station_bench', { width: 3.2, height: 0.14, depth: 1 }, scene)
  benchSeat.position.set(CX - 5, 0.62, CZ + 4)
  benchSeat.material = woodMat(scene)
  benchSeat.checkCollisions = true
  for (const s of [-1, 1] as const) {
    const leg = MeshBuilder.CreateBox(`station_bench_leg_${s}`, { width: 0.14, height: 0.45, depth: 0.85 }, scene)
    leg.position.set(CX - 5 + s * 1.35, 0.33, CZ + 4)
    leg.material = dark
  }

  // garde-corps côté sud pour empêcher de tomber hors du quai
  const southRail = MeshBuilder.CreateBox('station_south_rail', { width: 22, height: 1.2, depth: 0.25 }, scene)
  southRail.position.set(CX, 0.9, CZ - 6.8)
  southRail.material = dark
  southRail.checkCollisions = true

  // ── Portail de retour vers le musée (face visible depuis le nord / quai) ──
  const portalRoot = new TransformNode('station_return_portal', scene)
  portalRoot.position.set(CX, 1.7, CZ - 5.2)
  portalRoot.rotation.y = Math.PI

  const rect = MeshBuilder.CreateBox('station_portal_rect', { width: 3.4, height: 3.2, depth: 0.12 }, scene)
  rect.parent = portalRoot
  rect.material = flatMat(scene, 'station_portal_mat', '#56a8d8', { emissive: 0.6 })

  const labelTex = new DynamicTexture('station_portal_tex', { width: 512, height: 512 }, scene, true)
  texHasAlpha(labelTex)
  const pctx = labelTex.getContext() as unknown as CanvasRenderingContext2D
  pctx.clearRect(0, 0, 512, 512)
  pctx.strokeStyle = 'rgba(255,255,255,0.9)'
  pctx.lineWidth = 10
  pctx.strokeRect(20, 20, 472, 472)
  pctx.textAlign = 'center'
  pctx.fillStyle = '#111111'
  pctx.font = 'bold 42px sans-serif'
  pctx.fillText('TP →', 256, 170)
  pctx.font = 'bold 46px sans-serif'
  pctx.fillText('Musée', 256, 300)
  labelTex.update()

  const label = MeshBuilder.CreatePlane('station_portal_label', { width: 3.2, height: 3.2 }, scene)
  label.parent = portalRoot
  label.position.z = -0.08
  const labelMat = new StandardMaterial('station_portal_label_mat', scene)
  labelMat.diffuseTexture = labelTex
  labelMat.emissiveTexture = labelTex
  labelMat.useAlphaFromDiffuseTexture = true
  labelMat.backFaceCulling = true
  labelMat.maxSimultaneousLights = 8
  label.material = labelMat

  // apparition du joueur à l'arrivée, face au portail de retour
  return new Vector3(CX, 1, CZ - 2.6)
}

function woodMat(scene: Scene): StandardMaterial {
  return flatMat(scene, 'station_wood_mat', '#6f5233')
}

function texHasAlpha(tex: DynamicTexture): void {
  tex.hasAlpha = true
}
