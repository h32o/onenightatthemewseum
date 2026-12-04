import {
  Engine,
  Scene,
  Vector3,
  HemisphericLight,
  ImportMeshAsync,
  TransformNode,
  MeshBuilder,
  StandardMaterial,
  Color3,
  DynamicTexture,
} from '@babylonjs/core'
import { registerBuiltInLoaders } from '@babylonjs/loaders/dynamic'
import { createPlayer } from '../player'
import { createMuseumDecor } from '../Decor'
import { arrivingByTrain, setupTrainRide, triggerBlackShake } from '../Decor/trainRide'
import { getMetroPortals } from '../Decor/metroRoom'
import { applyRoomSurfaces } from '../Decor/surfaces'
import { ROOMS, ROOM_BY_ID, roomAt, type RoomConfig, type RoomId } from './museumLayout'
import { createPhoneRig } from '../phone/phoneRig'
import { createProductHotspots } from './productHotspots'
import { createSkybox } from './helpers/skybox'
import { createWelcome } from '../ui/welcome'
import { createMewsy } from '../ui/mewsy'
import { createVisitorBadge } from '../ui/visitorBadge'
import { createTutorial } from '../ui/tutorial'
import { getPresence } from '../net/presence'

registerBuiltInLoaders()

/**
 * Passages bidirectionnels correspondant exactement aux ouvertures de plan.png.
 * - 'north-south' : `from` est au sud de `to`, `coord` est la position X du passage
 * - 'east-west'   : `from` est à l'ouest de `to`, `coord` est la position Z du passage
 */
interface PassageConfig {
  from: RoomId
  to: RoomId
  axis: 'north-south' | 'east-west'
  coord: number
}

const PASSAGES: PassageConfig[] = [
  { from: 'entree', to: 'art-ia', axis: 'north-south', coord: 10 },
  { from: 'entree', to: 'nouvel-techno', axis: 'east-west', coord: 10 },
  { from: 'art-ia', to: 'medecine', axis: 'north-south', coord: 10 },
  { from: 'medecine', to: 'aquatiques', axis: 'east-west', coord: 71.5 },
  { from: 'spatiaux', to: 'aquatiques', axis: 'north-south', coord: 51.0 },
  { from: 'decathlon', to: 'art-ia', axis: 'north-south', coord: 30.5 },
  { from: 'nouvel-techno', to: 'decathlon', axis: 'north-south', coord: 30.5 },
  { from: 'nouvel-techno', to: 'spatiaux', axis: 'north-south', coord: 51.0 },
]

interface TeleportPortal {
  position: Vector3
  target: Vector3
  axis: 'north-south' | 'east-west'
  halfWidth: number
  triggerDepth: number
  destinationName: string
  /** Orientation du regard à l'arrivée (radians) */
  arriveYaw?: number
}

const PORTAL_WIDTH = 3.4
const PORTAL_HEIGHT = 3.2
const PORTAL_THICKNESS = 0.12
const PORTAL_WALL_OFFSET = 0.18
const ARRIVAL_OFFSET = 2.6
const TRIGGER_DEPTH = 0.85
const FLOOR_TOP_Y = 0.1
const PLAYER_SPAWN_Y = 1.0
const TELEPORT_COOLDOWN_MS = 700

function createPortalMesh(
  scene: Scene,
  name: string,
  position: Vector3,
  rotationY: number,
  destRoom: RoomConfig,
): void {
  const root = new TransformNode(name, scene)
  root.position = position.clone()
  root.rotation.y = rotationY

  const accent = Color3.FromHexString(destRoom.color)

  // Rectangle lumineux de téléportation
  const rect = MeshBuilder.CreateBox(
    `${name}_rect`,
    { width: PORTAL_WIDTH, height: PORTAL_HEIGHT, depth: PORTAL_THICKNESS },
    scene,
  )
  rect.parent = root
  rect.checkCollisions = false

  const rectMat = new StandardMaterial(`${name}_mat`, scene)
  rectMat.diffuseColor = accent
  rectMat.emissiveColor = accent.scale(0.55)
  rectMat.alpha = 0.82
  rect.material = rectMat

  // Panneau texte orienté vers l'intérieur de la pièce (face -Z locale)
  const labelPlane = MeshBuilder.CreatePlane(
    `${name}_label`,
    { width: PORTAL_WIDTH - 0.2, height: PORTAL_HEIGHT - 0.2 },
    scene,
  )
  labelPlane.parent = root
  labelPlane.position.z = -(PORTAL_THICKNESS / 2 + 0.02)
  labelPlane.checkCollisions = false

  const tex = new DynamicTexture(`${name}_tex`, { width: 512, height: 512 }, scene, true)
  tex.hasAlpha = true
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D
  ctx.clearRect(0, 0, 512, 512)

  // Cadre blanc discret
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
  ctx.lineWidth = 10
  ctx.strokeRect(20, 20, 472, 472)

  // Titre de la pièce de destination
  ctx.fillStyle = '#111111'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 42px sans-serif'
  ctx.fillText('TP →', 256, 170)

  ctx.font = 'bold 46px sans-serif'
  const lines = destRoom.labelLines
  const startY = lines.length === 1 ? 280 : 255
  lines.forEach((line, idx) => {
    ctx.fillText(line, 256, startY + idx * 58)
  })
  tex.update()

  const labelMat = new StandardMaterial(`${name}_labelMat`, scene)
  labelMat.diffuseTexture = tex
  labelMat.emissiveTexture = tex
  labelMat.useAlphaFromDiffuseTexture = true
  labelMat.backFaceCulling = true
  labelPlane.material = labelMat
}

function createPortals(scene: Scene): TeleportPortal[] {
  const portals: TeleportPortal[] = []
  const portalY = FLOOR_TOP_Y + PORTAL_HEIGHT / 2

  for (const passage of PASSAGES) {
    const roomA = ROOM_BY_ID.get(passage.from)!
    const roomB = ROOM_BY_ID.get(passage.to)!

    if (passage.axis === 'north-south') {
      // roomA est au sud, roomB est au nord
      const aInnerNorth = roomA.center.z + roomA.depth / 2 - roomA.wallHalfZ
      const bInnerSouth = roomB.center.z - roomB.depth / 2 + roomB.wallHalfZ

      const posA = new Vector3(passage.coord, portalY, aInnerNorth - PORTAL_WALL_OFFSET)
      const targetInB = new Vector3(passage.coord, PLAYER_SPAWN_Y, bInnerSouth + ARRIVAL_OFFSET)
      createPortalMesh(scene, `tp_${roomA.id}_to_${roomB.id}`, posA, 0, roomB)
      portals.push({
        position: posA,
        target: targetInB,
        axis: 'north-south',
        halfWidth: PORTAL_WIDTH / 2 + 0.15,
        triggerDepth: TRIGGER_DEPTH,
        destinationName: roomB.name,
      })

      const posB = new Vector3(passage.coord, portalY, bInnerSouth + PORTAL_WALL_OFFSET)
      const targetInA = new Vector3(passage.coord, PLAYER_SPAWN_Y, aInnerNorth - ARRIVAL_OFFSET)
      createPortalMesh(scene, `tp_${roomB.id}_to_${roomA.id}`, posB, Math.PI, roomA)
      portals.push({
        position: posB,
        target: targetInA,
        axis: 'north-south',
        halfWidth: PORTAL_WIDTH / 2 + 0.15,
        triggerDepth: TRIGGER_DEPTH,
        destinationName: roomA.name,
      })
    } else {
      // roomA est à l'ouest, roomB est à l'est
      const aInnerEast = roomA.center.x + roomA.width / 2 - roomA.wallHalfX
      const bInnerWest = roomB.center.x - roomB.width / 2 + roomB.wallHalfX

      const posA = new Vector3(aInnerEast - PORTAL_WALL_OFFSET, portalY, passage.coord)
      const targetInB = new Vector3(bInnerWest + ARRIVAL_OFFSET, PLAYER_SPAWN_Y, passage.coord)
      createPortalMesh(scene, `tp_${roomA.id}_to_${roomB.id}`, posA, Math.PI / 2, roomB)
      portals.push({
        position: posA,
        target: targetInB,
        axis: 'east-west',
        halfWidth: PORTAL_WIDTH / 2 + 0.15,
        triggerDepth: TRIGGER_DEPTH,
        destinationName: roomB.name,
      })

      const posB = new Vector3(bInnerWest + PORTAL_WALL_OFFSET, portalY, passage.coord)
      const targetInA = new Vector3(aInnerEast - ARRIVAL_OFFSET, PLAYER_SPAWN_Y, passage.coord)
      createPortalMesh(scene, `tp_${roomB.id}_to_${roomA.id}`, posB, -Math.PI / 2, roomA)
      portals.push({
        position: posB,
        target: targetInA,
        axis: 'east-west',
        halfWidth: PORTAL_WIDTH / 2 + 0.15,
        triggerDepth: TRIGGER_DEPTH,
        destinationName: roomA.name,
      })
    }
  }

  return portals
}

export function createMuseumScene(canvas: HTMLCanvasElement): Scene {
  const engine = new Engine(canvas, true)
  const scene = new Scene(engine)

  const light = new HemisphericLight('hemiLight', new Vector3(0, 0.7, 0), scene)
  // Base globale douce ; chaque salle ajoute sa propre lumière ponctuelle chaude (Decor/lighting.ts)
  light.intensity = 0.5
  light.diffuse = new Color3(1, 0.97, 0.9)
  light.groundColor = new Color3(0.13, 0.15, 0.17)
  // Les GLB des salles n'ont pas de matériau : le matériau par défaut doit
  // pouvoir recevoir toutes les lumières de la scène (hémisphérique + 8 points)
  ;(scene.defaultMaterial as StandardMaterial).maxSimultaneousLights = 8

  createSkybox(scene)

  // Chargement de toutes les salles alignées comme sur plan.png
  const loaded = ROOMS.map((room) =>
    ImportMeshAsync(room.url, scene)
      .then((result) => {
        const roomRoot = new TransformNode(`room_${room.id}`, scene)
        roomRoot.position = room.center.clone()
        if (room.rotationY) {
          roomRoot.rotation.y = room.rotationY
        }
        if (room.scaling) {
          roomRoot.scaling = room.scaling.clone()
        }
        // On parente __root__ au TransformNode pour préserver la conversion glTF
        result.meshes[0].parent = roomRoot

        for (const mesh of result.meshes) {
          mesh.checkCollisions = true
        }
        // Habillage de la coque : sans cela les GLB sortent en blanc par défaut
        applyRoomSurfaces(scene, room.id, result.meshes)
        console.log(`${room.name} chargée :`, result.meshes.map((m) => m.name))
      })
      .catch((error) => console.error(`Erreur ${room.name} :`, error))
  )

  const portals = createPortals(scene)
  // Portails Entrée ↔ Station de Métro (salle dédiée à l'ouest)
  portals.push(...getMetroPortals())
  createMuseumDecor(scene)

  // Un seul joueur pour tout le musée, créé une fois les salles en place :
  // sinon il tombe dans le vide pendant le chargement des GLB.
  Promise.all(loaded).then(() => {
    const entree = ROOM_BY_ID.get('entree')!
    const spawnPos = new Vector3(entree.center.x, PLAYER_SPAWN_Y, entree.center.z)
    const player = createPlayer(scene, canvas, spawnPos)
    // Descendre du train n'est pas une arrivée au musée : pas d'écran-titre.
    if (!arrivingByTrain()) createWelcome(scene, player.camera)
    const mewsy = createMewsy()
    createVisitorBadge()
    createTutorial()
    const presence = getPresence()
    createPhoneRig(scene, player.camera)
    // Séquence de départ : monter dans le wagon de l'Entrée = quitter le musée (trajet 35 min)
    setupTrainRide(scene, player)
    createProductHotspots(scene, player)

    let lastTeleportAt = 0

    scene.onBeforeRenderObservable.add(() => {
      const p = player.body.position
      const room = roomAt(p)
      mewsy?.setRoom(room)
      presence.setRoom(room)

      // Filet de sécurité : ramène à l'Entrée en cas de chute hors des sols
      if (p.y < -5) {
        player.teleport(spawnPos)
        return
      }

      const now = performance.now()
      if (now - lastTeleportAt < TELEPORT_COOLDOWN_MS) return

      for (const portal of portals) {
        const dx = Math.abs(p.x - portal.position.x)
        const dz = Math.abs(p.z - portal.position.z)
        const inside =
          portal.axis === 'north-south'
            ? dx < portal.halfWidth && dz < portal.triggerDepth
            : dz < portal.halfWidth && dx < portal.triggerDepth

        if (inside) {
          lastTeleportAt = now
          if (portal.destinationName === 'Station Métro') {
            triggerBlackShake(900)
          }
          player.teleport(portal.target, portal.arriveYaw)
          console.log(`Téléportation vers : ${portal.destinationName}`)
          break
        }
      }
    })

    engine.runRenderLoop(() => scene.render())
  })

  window.addEventListener('resize', () => engine.resize())

  return scene
}
