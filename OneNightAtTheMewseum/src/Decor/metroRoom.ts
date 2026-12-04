import {
  Color3,
  DynamicTexture,
  MeshBuilder,
  PointLight,
  Scene,
  StandardMaterial,
  TransformNode,
  Vector3,
} from '@babylonjs/core'
import { flatMat } from './common'
import { createMetroTrain } from './metroTrain'
import { setTrainRoot } from './trainRide'

/**
 * Salle « Station de Métro » : une pièce dédiée à l'ouest du musée
 * (x -24 → -10), avec le wagon garé en tunnel côté ouest, un quai avec
 * bandeau jaune, bancs, poteaux et panneaux lumineux. Accessible depuis
 * l'Entrée via un TP ; le départ en train (35 min) se déclenche ici.
 */

export interface SimplePortal {
  position: Vector3
  target: Vector3
  axis: 'north-south' | 'east-west'
  halfWidth: number
  triggerDepth: number
  destinationName: string
  arriveYaw?: number
}

function drawPortalTexture(tex: DynamicTexture, lines: string[]): void {
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D
  ctx.clearRect(0, 0, 512, 512)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
  ctx.lineWidth = 10
  ctx.strokeRect(20, 20, 472, 472)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#111111'
  ctx.font = 'bold 42px sans-serif'
  ctx.fillText('TP →', 256, 170)
  ctx.font = 'bold 46px sans-serif'
  const startY = lines.length === 1 ? 280 : 255
  lines.forEach((line, idx) => ctx.fillText(line, 256, startY + idx * 58))
  tex.update()
}

/**
 * Crée un portail visuel orienté proprement grâce à un TransformNode parent :
 * le rectangle et son étiquette tournent ensemble et restent plaqués au mur.
 */
function portalVisual(
  scene: Scene,
  name: string,
  position: Vector3,
  rotationY: number,
  lines: string[],
  color: string,
): void {
  const root = new TransformNode(name, scene)
  root.position = position.clone()
  root.rotation.y = rotationY

  const rect = MeshBuilder.CreateBox(`${name}_rect`, { width: 3.4, height: 3.2, depth: 0.12 }, scene)
  rect.parent = root
  rect.checkCollisions = false

  const rectMat = new StandardMaterial(`${name}_rect_mat`, scene)
  const accent = Color3.FromHexString(color)
  rectMat.diffuseColor = accent
  rectMat.emissiveColor = accent.scale(0.55)
  rectMat.alpha = 0.82
  rectMat.maxSimultaneousLights = 8
  rect.material = rectMat

  const label = MeshBuilder.CreatePlane(`${name}_label`, { width: 3.2, height: 3.0 }, scene)
  label.parent = root
  label.position.z = -0.08
  label.checkCollisions = false

  const tex = new DynamicTexture(`${name}_tex`, { width: 512, height: 512 }, scene, true)
  tex.hasAlpha = true
  drawPortalTexture(tex, lines)

  const labelMat = new StandardMaterial(`${name}_label_mat`, scene)
  labelMat.diffuseTexture = tex
  labelMat.emissiveTexture = tex
  labelMat.useAlphaFromDiffuseTexture = true
  labelMat.backFaceCulling = true
  labelMat.maxSimultaneousLights = 8
  label.material = labelMat
}

export function createMetroRoom(scene: Scene): void {
  const CX = -17
  const CZ = 20.25

  // ── coque fermée de la salle ──
  const floorMat = flatMat(scene, 'metro_floor_mat', '#4a4f57', { emissive: 0.15 })
  const wallMat = flatMat(scene, 'metro_wall_mat', '#2e3d4a', { emissive: 0.18 })
  const ceilingMat = flatMat(scene, 'metro_ceiling_mat', '#1a2027', { emissive: 0.1 })

  const floor = MeshBuilder.CreateBox('metro_floor', { width: 14, height: 0.3, depth: 20.5 }, scene)
  floor.position.set(CX, -0.05, CZ)
  floor.material = floorMat
  floor.checkCollisions = true

  const ceiling = MeshBuilder.CreateBox('metro_ceiling', { width: 14, height: 0.3, depth: 20.5 }, scene)
  ceiling.position.set(CX, 5.05, CZ)
  ceiling.material = ceilingMat

  const westWall = MeshBuilder.CreateBox('metro_wall_w', { width: 0.3, height: 4.8, depth: 20.5 }, scene)
  westWall.position.set(-23.85, 2.5, CZ)
  westWall.material = wallMat
  westWall.checkCollisions = true

  const eastWall = MeshBuilder.CreateBox('metro_wall_e', { width: 0.3, height: 4.8, depth: 20.5 }, scene)
  eastWall.position.set(-10.15, 2.5, CZ)
  eastWall.material = wallMat
  eastWall.checkCollisions = true

  const northWall = MeshBuilder.CreateBox('metro_wall_n', { width: 14, height: 4.8, depth: 0.3 }, scene)
  northWall.position.set(CX, 2.5, 30.35)
  northWall.material = wallMat
  northWall.checkCollisions = true

  const southWall = MeshBuilder.CreateBox('metro_wall_s', { width: 14, height: 4.8, depth: 0.3 }, scene)
  southWall.position.set(CX, 2.5, 10.15)
  southWall.material = wallMat
  southWall.checkCollisions = true

  // ── éclairage : dalles lumineuses + lumière de salle ──
  const roomLight = new PointLight('metro_room_light', new Vector3(CX, 4.3, CZ), scene)
  roomLight.intensity = 0.38
  roomLight.diffuse = Color3.FromHexString('#cfe4f2')
  roomLight.range = 26
  for (const x of [-12.5, -21.5]) {
    const strip = MeshBuilder.CreateBox(`metro_lightstrip_${x}`, { width: 0.4, height: 0.06, depth: 18 }, scene)
    strip.position.set(x, 4.85, CZ)
    strip.material = flatMat(scene, `metro_lightstrip_mat_${x}`, '#eaf6ff', { emissive: 0.9 })
  }

  // ── quai : bandeau jaune, poteaux, bancs ──
  const stripe = MeshBuilder.CreateBox('metro_quai_stripe', { width: 0.5, height: 0.02, depth: 11.4 }, scene)
  stripe.position.set(-17.55, 0.11, CZ)
  stripe.material = flatMat(scene, 'metro_quai_stripe_mat', '#e8c34a', { emissive: 0.5 })

  for (const z of [13.5, 27]) {
    const pillar = MeshBuilder.CreateCylinder(`metro_pillar_${z}`, { diameter: 0.5, height: 4.8, tessellation: 16 }, scene)
    pillar.position.set(-11.2, 2.5, z)
    pillar.material = flatMat(scene, `metro_pillar_mat_${z}`, '#22303c', { emissive: 0.12 })
    pillar.checkCollisions = true
  }

  const benchMat = flatMat(scene, 'metro_bench_mat', '#6f5233')
  for (const [i, z] of [15, 25.5].entries()) {
    const seat = MeshBuilder.CreateBox(`metro_bench_${i}`, { width: 1, height: 0.14, depth: 3.2 }, scene)
    seat.position.set(-11.8, 0.72, z)
    seat.rotation.y = Math.PI / 2
    seat.material = benchMat
    seat.checkCollisions = true
  }

  // ── bouches de tunnel noires derrière chaque extrémité du wagon ──
  const tunnelMat = flatMat(scene, 'metro_tunnel_mat', '#05070a', { emissive: 0.02 })
  for (const z of [14.4, 26.1]) {
    const mouth = MeshBuilder.CreateBox(`metro_tunnel_mouth_${z}`, { width: 4, height: 4.8, depth: 0.15 }, scene)
    mouth.position.set(-19.5, 2.5, z)
    mouth.material = tunnelMat
    mouth.checkCollisions = true
  }

  // ── enseigne de station sur le mur ouest ──
  const signTex = new DynamicTexture('metro_station_sign_tex', { width: 1024, height: 192 }, scene, true)
  const sctx = signTex.getContext() as unknown as CanvasRenderingContext2D
  sctx.fillStyle = '#101c2c'
  sctx.fillRect(0, 0, 1024, 192)
  sctx.strokeStyle = '#7fd0ff'
  sctx.lineWidth = 6
  sctx.strokeRect(8, 8, 1008, 176)
  sctx.textAlign = 'center'
  sctx.fillStyle = '#cfeaff'
  sctx.font = 'bold 58px sans-serif'
  sctx.fillText('STATION MUSÉE', 512, 84)
  sctx.fillStyle = '#ffd98a'
  sctx.font = 'bold 34px sans-serif'
  sctx.fillText('LIGNE NUIT ▸ GARE DE NUIT · 35 MIN', 512, 150)
  signTex.update()

  const stationSign = MeshBuilder.CreatePlane('metro_station_sign', { width: 6.5, height: 1.25 }, scene)
  stationSign.rotation.y = -Math.PI / 2 // face visible depuis le quai (est)
  stationSign.position.set(-23.68, 3.2, CZ)
  const signMat = new StandardMaterial('metro_station_sign_mat', scene)
  signMat.diffuseTexture = signTex
  signMat.emissiveTexture = signTex
  signMat.emissiveColor = Color3.FromHexString('#ffffff').scale(0.8)
  signMat.maxSimultaneousLights = 8
  stationSign.material = signMat

  // ── le wagon, garé en tunnel côté ouest ──
  setTrainRoot(createMetroTrain(scene, new Vector3(-19.5, 0.1, CZ), Math.PI / 2))

  // ── portails visuels plaqués aux murs (Entrée mur ouest ↔ Station mur est) ──
  portalVisual(scene, 'metro_portal_museum', new Vector3(0.58, 1.7, CZ), -Math.PI / 2, ['Station', 'Métro'], '#56a8d8')
  portalVisual(scene, 'metro_portal_room', new Vector3(-10.45, 1.7, CZ), Math.PI / 2, ['Musée'], '#56a8d8')
}

/** Portails de la salle Métro, au format du système de TP de Museum.ts. */
export function getMetroPortals(): SimplePortal[] {
  return [
    {
      // Entrée (mur ouest, devant les portes) → salle Métro face au wagon (ouest)
      position: new Vector3(0.58, 1.7, 20.25),
      target: new Vector3(-13.5, 1.0, 20.25),
      axis: 'east-west',
      halfWidth: 1.75,
      triggerDepth: 0.9,
      destinationName: 'Station Métro',
      arriveYaw: -Math.PI / 2,
    },
    {
      // Salle Métro (mur est) → Entrée du musée, loin du portail ouest
      position: new Vector3(-10.45, 1.7, 20.25),
      target: new Vector3(4.5, 1.0, 20.25),
      axis: 'east-west',
      halfWidth: 1.75,
      triggerDepth: 0.9,
      destinationName: 'Entrée du musée',
      arriveYaw: Math.PI / 2,
    },
  ]
}
