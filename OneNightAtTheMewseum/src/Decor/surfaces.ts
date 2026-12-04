import {
  Color3,
  DynamicTexture,
  MeshBuilder,
  StandardMaterial,
  Texture,
  Vector3,
  type AbstractMesh,
  type Scene,
} from '@babylonjs/core'
import { FLOOR_TOP_Y } from './common'

/**
 * Habillage des coques de salles : les GLB arrivent sans matériau et sortent
 * donc en blanc par défaut. On leur pose ici une pierre claire au sol, un
 * plâtre chaud aux murs et un plafond sombre, plus plinthes et frise laiton.
 *
 * Palette volontairement sobre et chaude, sans bleu : la couleur de chaque
 * salle reste portée par le décor, les dalles lumineuses et les portails.
 */

const FLOOR_TILE_LIGHT = '#cdc6b8'
const FLOOR_TILE_DARK = '#bcb5a7'
const FLOOR_GROUT = '#827b70'
const FLOOR_VEIN = '#9a9387'

const WALL_BASE = '#d0c9bb'
const WALL_GRAIN_LIGHT = '#dad3c6'
const WALL_GRAIN_DARK = '#c0b9ab'

const CEILING_BASE = '#2b2825'
const CEILING_LINE = '#39352f'

const PLINTH_COLOR = new Color3(0.15, 0.14, 0.13)
const BRASS_COLOR = new Color3(0.56, 0.45, 0.24)

/** Taille réelle, en mètres, couverte par une tuile de texture. */
const FLOOR_MODULE = 2.4
const WALL_MODULE = 3.2
const CEILING_MODULE = 4

const PLINTH_HEIGHT = 0.16
const PLINTH_OUT = 0.04
const FRIEZE_HEIGHT = 0.05
const FRIEZE_MARGIN = 0.12
const CEILING_CLEARANCE = 0.35
/** Repli si une salle n'a aucune ouverture à contourner. */
const FRIEZE_FALLBACK_Y = 3.72

type Surface = 'floor' | 'wall' | 'ceiling'

/** Générateur pseudo-aléatoire déterministe : même rendu à chaque chargement. */
function makeRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Dalles de pierre claire avec joints et veinage léger. */
function createFloorTexture(scene: Scene): DynamicTexture {
  const size = 512
  const texture = new DynamicTexture('surfFloor', { width: size, height: size }, scene, true)
  const ctx = texture.getContext()
  const random = makeRandom(1337)

  ctx.fillStyle = FLOOR_GROUT
  ctx.fillRect(0, 0, size, size)

  const cells = 2
  const cell = size / cells
  const joint = 4

  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const x = col * cell + joint
      const y = row * cell + joint
      const w = cell - joint * 2
      const h = cell - joint * 2

      ctx.fillStyle = random() > 0.5 ? FLOOR_TILE_LIGHT : FLOOR_TILE_DARK
      ctx.fillRect(x, y, w, h)

      ctx.strokeStyle = FLOOR_VEIN
      ctx.lineWidth = 1
      for (let v = 0; v < 5; v++) {
        ctx.globalAlpha = 0.18 + random() * 0.14
        ctx.beginPath()
        let vx = x + random() * w
        let vy = y + random() * h
        ctx.moveTo(vx, vy)
        for (let step = 0; step < 7; step++) {
          vx += (random() - 0.5) * w * 0.3
          vy += (random() - 0.5) * h * 0.3
          ctx.lineTo(vx, vy)
        }
        ctx.stroke()
      }

      ctx.globalAlpha = 0.07
      for (let g = 0; g < 320; g++) {
        ctx.fillStyle = random() > 0.5 ? FLOOR_TILE_LIGHT : FLOOR_VEIN
        ctx.fillRect(x + random() * w, y + random() * h, 2, 2)
      }
      ctx.globalAlpha = 1
    }
  }

  texture.update()
  return texture
}

/** Plâtre chaud, grain fin et marbrures larges. */
function createWallTexture(scene: Scene): DynamicTexture {
  const size = 512
  const texture = new DynamicTexture('surfWall', { width: size, height: size }, scene, true)
  const ctx = texture.getContext()
  const random = makeRandom(4242)

  ctx.fillStyle = WALL_BASE
  ctx.fillRect(0, 0, size, size)

  ctx.globalAlpha = 0.05
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = random() > 0.5 ? WALL_GRAIN_LIGHT : WALL_GRAIN_DARK
    const w = 60 + random() * 180
    const h = 40 + random() * 140
    ctx.fillRect(random() * size - w / 2, random() * size - h / 2, w, h)
  }

  ctx.globalAlpha = 0.09
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = random() > 0.5 ? WALL_GRAIN_LIGHT : WALL_GRAIN_DARK
    ctx.fillRect(random() * size, random() * size, 2, 2)
  }
  ctx.globalAlpha = 1

  texture.update()
  return texture
}

/** Plafond sombre à caissons discrets. */
function createCeilingTexture(scene: Scene): DynamicTexture {
  const size = 256
  const texture = new DynamicTexture('surfCeiling', { width: size, height: size }, scene, true)
  const ctx = texture.getContext()
  const random = makeRandom(99)

  ctx.fillStyle = CEILING_BASE
  ctx.fillRect(0, 0, size, size)

  ctx.strokeStyle = CEILING_LINE
  ctx.lineWidth = 6
  ctx.strokeRect(10, 10, size - 20, size - 20)
  ctx.lineWidth = 2
  ctx.strokeRect(26, 26, size - 52, size - 52)

  ctx.globalAlpha = 0.08
  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = CEILING_LINE
    ctx.fillRect(random() * size, random() * size, 2, 2)
  }
  ctx.globalAlpha = 1

  texture.update()
  return texture
}

interface SurfaceKit {
  floor: StandardMaterial
  wall: StandardMaterial
  ceiling: StandardMaterial
  plinth: StandardMaterial
  brass: StandardMaterial
}

const KITS = new WeakMap<Scene, SurfaceKit>()

function texturedMat(
  scene: Scene,
  name: string,
  texture: DynamicTexture,
  specular: number,
): StandardMaterial {
  const mat = new StandardMaterial(name, scene)
  texture.wrapU = Texture.WRAP_ADDRESSMODE
  texture.wrapV = Texture.WRAP_ADDRESSMODE
  mat.diffuseTexture = texture
  mat.specularColor = new Color3(specular, specular, specular * 0.9)
  mat.specularPower = 48
  // même raison que flatMat : hémisphérique + une ponctuelle par salle
  mat.maxSimultaneousLights = 8
  return mat
}

function colorMat(scene: Scene, name: string, color: Color3, specular: number): StandardMaterial {
  const mat = new StandardMaterial(name, scene)
  mat.diffuseColor = color
  mat.specularColor = new Color3(specular, specular, specular * 0.8)
  mat.specularPower = 64
  mat.maxSimultaneousLights = 8
  return mat
}

/**
 * Les textures sont reprojetées en coordonnées monde : un seul jeu de
 * matériaux suffit pour tout le musée, et les dalles restent alignées
 * d'une salle à l'autre.
 */
function getKit(scene: Scene): SurfaceKit {
  const existing = KITS.get(scene)
  if (existing) return existing

  const kit: SurfaceKit = {
    floor: texturedMat(scene, 'surfFloorMat', createFloorTexture(scene), 0.16),
    wall: texturedMat(scene, 'surfWallMat', createWallTexture(scene), 0.04),
    ceiling: texturedMat(scene, 'surfCeilingMat', createCeilingTexture(scene), 0.02),
    plinth: colorMat(scene, 'surfPlinthMat', PLINTH_COLOR, 0.05),
    brass: colorMat(scene, 'surfBrassMat', BRASS_COLOR, 0.45),
  }
  KITS.set(scene, kit)
  return kit
}

/**
 * Les GLB arrivent avec un dépliage Blender en atlas : chaque face ne lit
 * qu'une petite zone de la texture, ce qui donne des surfaces plates. On
 * reprojette donc les UV à plat, en mètres, depuis les positions monde.
 */
function applyWorldUvs(mesh: AbstractMesh, thin: 'x' | 'y' | 'z', module: number): void {
  const positions = mesh.getVerticesData('position')
  if (!positions) return

  const matrix = mesh.getWorldMatrix()
  const point = new Vector3()
  const uvs = new Float32Array((positions.length / 3) * 2)

  for (let i = 0, j = 0; i < positions.length; i += 3, j += 2) {
    point.set(positions[i] ?? 0, positions[i + 1] ?? 0, positions[i + 2] ?? 0)
    const world = Vector3.TransformCoordinates(point, matrix)

    if (thin === 'y') {
      uvs[j] = world.x / module
      uvs[j + 1] = world.z / module
    } else if (thin === 'z') {
      uvs[j] = world.x / module
      uvs[j + 1] = world.y / module
    } else {
      uvs[j] = world.z / module
      uvs[j + 1] = world.y / module
    }
  }

  mesh.setVerticesData('uv', uvs, false)
}

/** Sommet le plus haut d'une ouverture (porte, passage) percée dans un mur. */
function openingTopY(mesh: AbstractMesh): number | null {
  const positions = mesh.getVerticesData('position')
  if (!positions) return null

  const box = mesh.getBoundingInfo().boundingBox
  const topY = box.maximumWorld.y
  const bottomY = box.minimumWorld.y
  const matrix = mesh.getWorldMatrix()
  const point = new Vector3()

  let highest: number | null = null
  for (let i = 0; i < positions.length; i += 3) {
    point.set(positions[i] ?? 0, positions[i + 1] ?? 0, positions[i + 2] ?? 0)
    const y = Vector3.TransformCoordinates(point, matrix).y
    // On ignore les arêtes haute et basse du mur lui-même : un mur plein n'a
    // que ces deux niveaux, et seul un linteau d'ouverture tombe entre les deux.
    if (y > topY - 0.05 || y < bottomY + 0.2) continue
    if (highest === null || y > highest) highest = y
  }
  return highest
}

function classify(mesh: AbstractMesh): Surface {
  const extend = mesh.getBoundingInfo().boundingBox.extendSizeWorld
  const thinnest = Math.min(extend.x, extend.y, extend.z)
  if (thinnest !== extend.y) return 'wall'
  return mesh.getBoundingInfo().boundingBox.centerWorld.y > FLOOR_TOP_Y + 1 ? 'ceiling' : 'floor'
}

/**
 * Habille la coque d'une salle. À appeler une fois le GLB chargé et parenté,
 * avec la liste de meshes renvoyée par ImportMeshAsync.
 */
export function applyRoomSurfaces(scene: Scene, roomId: string, meshes: AbstractMesh[]): void {
  const kit = getKit(scene)
  skinSealedWalls(scene, kit)
  const walls: AbstractMesh[] = []
  let floorTop = FLOOR_TOP_Y
  let highestOpening: number | null = null

  for (const mesh of meshes) {
    if (mesh.getTotalVertices() === 0) continue

    mesh.computeWorldMatrix(true)
    const surface = classify(mesh)
    const box = mesh.getBoundingInfo().boundingBox

    if (surface === 'floor') {
      floorTop = box.maximumWorld.y
      mesh.material = kit.floor
      applyWorldUvs(mesh, 'y', FLOOR_MODULE)
      mesh.receiveShadows = true
    } else if (surface === 'ceiling') {
      mesh.material = kit.ceiling
      applyWorldUvs(mesh, 'y', CEILING_MODULE)
    } else {
      const extend = box.extendSizeWorld
      mesh.material = kit.wall
      applyWorldUvs(mesh, extend.x <= extend.z ? 'x' : 'z', WALL_MODULE)
      mesh.receiveShadows = true
      walls.push(mesh)

      const opening = openingTopY(mesh)
      if (opening !== null && (highestOpening === null || opening > highestOpening)) {
        highestOpening = opening
      }
    }
  }

  if (walls.length === 0) return

  // La frise passe au-dessus de toutes les ouvertures de la salle, sans
  // toucher le plafond : sinon elle barre les portes et les portails.
  const ceilingY = floorTop + 4.75
  const wanted =
    highestOpening !== null
      ? highestOpening + FRIEZE_MARGIN
      : floorTop + FRIEZE_FALLBACK_Y
  const friezeY = Math.min(wanted, ceilingY - CEILING_CLEARANCE)

  for (const wall of walls) {
    addWallTrim(scene, roomId, wall, floorTop, friezeY, kit)
  }
}

const SEALED_DONE = new WeakSet<Scene>()

/**
 * Les cloisons de walls.ts bouchent les ouvertures résiduelles des GLB. Elles
 * sont posées en aplat pastel, ce qui tranchait avec le plâtre : on leur donne
 * le même revêtement. Elles existent déjà quand la première salle se charge.
 */
function skinSealedWalls(scene: Scene, kit: SurfaceKit): void {
  if (SEALED_DONE.has(scene)) return
  SEALED_DONE.add(scene)

  for (const mesh of scene.meshes) {
    if (!mesh.name.startsWith('seal_')) continue
    mesh.computeWorldMatrix(true)
    const extend = mesh.getBoundingInfo().boundingBox.extendSizeWorld
    mesh.material = kit.wall
    applyWorldUvs(mesh, extend.x <= extend.z ? 'x' : 'z', WALL_MODULE)
    mesh.receiveShadows = true
  }
}

/** Plinthe sombre au pied du mur et filet laiton en frise. */
function addWallTrim(
  scene: Scene,
  roomId: string,
  wall: AbstractMesh,
  floorTop: number,
  friezeY: number,
  kit: SurfaceKit,
): void {
  const box = wall.getBoundingInfo().boundingBox
  const sizeX = box.extendSizeWorld.x * 2
  const sizeZ = box.extendSizeWorld.z * 2
  const center = box.centerWorld
  const alongX = sizeX >= sizeZ

  const plinth = MeshBuilder.CreateBox(
    `plinth_${roomId}_${wall.name}`,
    {
      width: alongX ? sizeX : sizeX + PLINTH_OUT,
      height: PLINTH_HEIGHT,
      depth: alongX ? sizeZ + PLINTH_OUT : sizeZ,
    },
    scene,
  )
  plinth.position = new Vector3(center.x, floorTop + PLINTH_HEIGHT / 2, center.z)
  plinth.material = kit.plinth
  plinth.isPickable = false
  plinth.receiveShadows = true

  const frieze = MeshBuilder.CreateBox(
    `frieze_${roomId}_${wall.name}`,
    {
      width: alongX ? sizeX : sizeX + PLINTH_OUT * 0.6,
      height: FRIEZE_HEIGHT,
      depth: alongX ? sizeZ + PLINTH_OUT * 0.6 : sizeZ,
    },
    scene,
  )
  frieze.position = new Vector3(center.x, friezeY, center.z)
  frieze.material = kit.brass
  frieze.isPickable = false
}
