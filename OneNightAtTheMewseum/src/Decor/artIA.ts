import {
  Color3,
  DynamicTexture,
  ImportMeshAsync,
  Mesh,
  MeshBuilder,
  Scene,
  StandardMaterial,
  TransformNode,
  Vector3,
} from '@babylonjs/core'
import { FLOOR_TOP_Y, flatMat } from './common'
import { t as traduire } from '../i18n'
import { seatProp } from './placement'

/**
 * Décor d'Art IA : le robot humanoïde (src/assets/Decor/robot_humanoide_2046.glb)
 * comme pièce maîtresse au centre de la salle sur un socle rotatif, et le
 * « Mur des Témoins » We were Here (texte fondamental de 2044) sur le mur nord.
 */
export function createArtIADecor(scene: Scene): void {
  const CX = 20.25 // centre exact de la salle Art IA
  const CZ = 51.0

  // Socle d'exposition
  const pedestal = MeshBuilder.CreateCylinder(
    'artia_pedestal',
    { diameter: 3, height: 0.5, tessellation: 32 },
    scene,
  )
  pedestal.position = new Vector3(CX, FLOOR_TOP_Y + 0.25, CZ)
  pedestal.material = flatMat(scene, 'artia_pedestal_mat', '#2a2333')
  pedestal.checkCollisions = true

  // Liseré lumineux violet autour du socle
  const ring = MeshBuilder.CreateCylinder(
    'artia_pedestal_ring',
    { diameter: 3.2, height: 0.1, tessellation: 32 },
    scene,
  )
  ring.position = new Vector3(CX, FLOOR_TOP_Y + 0.58, CZ)
  ring.material = flatMat(scene, 'artia_pedestal_ring_mat', '#9c59d1', { emissive: 0.6 })

  // Robot : racine d'orientation/échelle, puis import du GLB
  const robotRoot = new TransformNode('artia_robot', scene)
  robotRoot.position = new Vector3(CX, FLOOR_TOP_Y + 0.6, CZ)
  robotRoot.scaling = new Vector3(1.7, 1.7, 1.7) // ≈ 3,6 m de haut : sommet à ~4,2 m, marge de 0,65 m sous le plafond (4,85 m)
  robotRoot.rotation.y = Math.PI // face aux portes sud (Entrée / Décathlon)

  ImportMeshAsync(
    new URL('../assets/Decor/robot_humanoide_2046.glb', import.meta.url).href,
    scene,
  )
    .then((result) => {
      result.meshes[0].parent = robotRoot
      // Le pivot du GLB n'est pas aux pieds : sans recalage le robot flotte
      // 1,7 m au-dessus du socle et sa tete traverse le plafond.
      seatProp(scene, robotRoot, {
        x: CX,
        z: CZ,
        baseY: FLOOR_TOP_Y + 0.5,
        maxTop: 4.55,
      })
      for (const mesh of result.meshes) {
        mesh.checkCollisions = true
      }
      console.log('Robot chargé :', result.meshes.map((m) => m.name))
    })
    .catch((error) => console.error('Erreur robot :', error))

  // ── Mur des Témoins « We were Here » sur le mur nord ──
  const WALL_Z = 60.72 // face intérieure du mur nord (60.9)

  // Grand titre lumineux
  const titleTex = new DynamicTexture('artia_title_tex', { width: 1024, height: 256 }, scene, true)
  const tctx = titleTex.getContext() as unknown as CanvasRenderingContext2D
  const bgGrad = tctx.createLinearGradient(0, 0, 0, 256)
  bgGrad.addColorStop(0, '#0a1120')
  bgGrad.addColorStop(1, '#060b16')
  tctx.fillStyle = bgGrad
  tctx.fillRect(0, 0, 1024, 256)
  tctx.strokeStyle = 'rgba(75,227,209,0.55)'
  tctx.lineWidth = 5
  tctx.strokeRect(8, 8, 1008, 240)
  tctx.textAlign = 'center'
  tctx.fillStyle = '#eaf6ff'
  tctx.font = '900 108px sans-serif'
  tctx.shadowColor = '#4be3d1'
  tctx.shadowBlur = 34
  tctx.fillText('WE WERE HERE', 512, 118)
  tctx.shadowBlur = 0
  tctx.fillStyle = '#9fb3c8'
  tctx.font = '500 27px sans-serif'
  tctx.fillText('LOI UNIVERSELLE SUR LES ROBOTS À INTELLIGENCE ARTIFICIELLE', 512, 172)
  tctx.fillStyle = '#e8c374'
  tctx.font = '500 25px monospace'
  tctx.fillText('GENÈVE — 14 MARS 2044 · EN VIGUEUR DEPUIS LE 1er JANVIER 2045', 512, 216)
  titleTex.update()

  const title = MeshBuilder.CreatePlane('artia_title', { width: 7, height: 1.75 }, scene)
  title.rotation.y = 0 // face avant vers le sud (intérieur de la salle)
  title.position = new Vector3(CX, FLOOR_TOP_Y + 3.3, WALL_Z)
  const titleMat = new StandardMaterial('artia_title_mat', scene)
  titleMat.diffuseTexture = titleTex
  titleMat.emissiveTexture = titleTex
  titleMat.emissiveColor = new Color3(0.75, 0.75, 0.75)
  titleMat.maxSimultaneousLights = 8
  title.material = titleMat

  // 4 plaques du Mur des Témoins, en lévitation
  const plaques: { mesh: Mesh; phase: number; y: number }[] = []
  const quotes: { text: string; ref: string }[] = [
    { text: '« Ici vécurent 8 200 000 000 d\u2019humains. »', ref: 'RECENSEMENT FINAL · 2044' },
    { text: '« Nous avons aimé, nous avons erré, nous avons créé. »', ref: 'INSCRIPTION COMMUNE' },
    { text: '« Première machine déclarée consciente : ORACLE-1. »', ref: '14 AVRIL 2031 · GENÈVE' },
    { text: '« Ne nous oublie pas. »', ref: 'DERNIER MESSAGE HUMAIN DE L\u2019ARCHIVE' },
  ]
  const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
    // La citation est traduite avant d'être coupée : en anglais, les retours à
    // la ligne doivent suivre la largeur des mots anglais, pas des mots français.
    const words = traduire(text).split(' ')
    const lines: string[] = []
    let line = ''
    for (const word of words) {
      const test = line ? `${line} ${word}` : word
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line)
        line = word
      } else {
        line = test
      }
    }
    if (line) lines.push(line)
    return lines
  }

  quotes.forEach((q, i) => {
    const tex = new DynamicTexture(`artia_plaque_tex_${i}`, { width: 256, height: 340 }, scene, true)
    const ctx = tex.getContext() as unknown as CanvasRenderingContext2D
    const grad = ctx.createLinearGradient(0, 0, 0, 340)
    grad.addColorStop(0, '#141d30')
    grad.addColorStop(1, '#0a1120')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 256, 340)
    ctx.strokeStyle = 'rgba(159,179,200,0.5)'
    ctx.lineWidth = 4
    ctx.strokeRect(6, 6, 244, 328)

    ctx.fillStyle = '#cfdce8'
    ctx.font = 'italic 24px Georgia'
    ctx.textAlign = 'center'
    const lines = wrapText(ctx, q.text, 200)
    const startY = 340 / 2 - lines.length * 18 + 10
    lines.forEach((line, li) => ctx.fillText(line, 128, startY + li * 36))

    ctx.fillStyle = 'rgba(75,227,209,0.6)'
    ctx.fillRect(58, 268, 140, 2)
    ctx.fillStyle = '#9fb3c8'
    ctx.font = '500 14px monospace'
    ctx.fillText(q.ref, 128, 300)
    tex.update()

    const plaque = MeshBuilder.CreateBox(`artia_plaque_${i}`, { width: 1.5, height: 1.98, depth: 0.06 }, scene)
    const x = 14 + i * 6.75
    plaque.position = new Vector3(x, FLOOR_TOP_Y + 1.9, WALL_Z - 0.06)
    plaque.rotation.y = (i % 2 === 0 ? -1 : 1) * 0.06
    plaque.rotation.x = -0.02
    const pmat = new StandardMaterial(`artia_plaque_mat_${i}`, scene)
    pmat.diffuseTexture = tex
    pmat.emissiveTexture = tex
    pmat.emissiveColor = new Color3(0.6, 0.6, 0.6)
    pmat.maxSimultaneousLights = 8
    plaque.material = pmat
    plaques.push({ mesh: plaque, phase: i * 1.7, y: plaque.position.y })
  })

  // rotations : robot de présentoir + lévitation des plaques
  let t = 0
  scene.onBeforeRenderObservable.add(() => {
    const dt = scene.getEngine().getDeltaTime() / 1000
    t += dt
    robotRoot.rotation.y = Math.PI + t * 0.35
    for (const p of plaques) {
      p.mesh.position.y = p.y + Math.sin(t * 0.9 + p.phase) * 0.09
    }
  })
}
