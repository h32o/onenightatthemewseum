import {
  Color3,
  DynamicTexture,
  Mesh,
  MeshBuilder,
  Scene,
  StandardMaterial,
  TransformNode,
  Vector3,
} from '@babylonjs/core'
import type { Player } from '../player'
import { FLOOR_TOP_Y } from './common'
import { createNightStation } from './nightStation'
import { IS_EN, otherLang, t as traduire, tr, withLang } from '../i18n'
import { askConfirm } from '../ui/confirmDialog'

/**
 * Le train fait office d'Eurotunnel : il relie le musée français au musée
 * anglais. Arriver au terminus recharge le site dans l'autre langue, et le
 * voyageur apparaît sur le quai de la gare d'arrivée.
 */
const ARRIVAL_PARAM = 'arrivee'
const DESTINATION = IS_EN ? 'Calais' : 'Folkestone'

/** Vrai quand on vient de descendre du train dans ce pays-ci. */
export function arrivingByTrain(): boolean {
  try {
    return new URLSearchParams(window.location.search).get(ARRIVAL_PARAM) === 'gare'
  } catch {
    return false
  }
}

/**
 * Séquence de départ : quand le joueur monte dans le wagon (portes est),
 * la porte du musée se referme derrière lui et le trajet commence.
 * Durée totale : 35 minutes, avec 4 arrêts en stations, tremblement du
 * wagon, lumières de tunnel qui défilent et compte à rebours à l'écran.
 */

const RIDE_DURATION = 35 * 60 // 35 minutes, en secondes
const STOP_DURATION = 20 // arrêt en station
const TERMINUS_DISPLAY = 8 // secondes d'affichage « TERMINUS »

const STATIONS: { at: number; name: string }[] = [
  { at: 7 * 60, name: 'Périquemuse' },
  { at: 14 * 60, name: 'Palais des Mammouths' },
  { at: 21 * 60, name: 'Jardin des Statues' },
  { at: 28 * 60, name: 'Porte Obsidienne' },
]

const WAGON_BASE_Y = FLOOR_TOP_Y
const SPAWN = new Vector3(10, 1, 20.25)
// Allée centrale du wagon (x = -19.5) pour ne pas apparaître dans les sièges
const SEAT_POSITION = new Vector3(-19.5, 1.05, 20.25)

// zones de déclenchement sur le quai devant les deux portes est du wagon (salle Métro)
const TRIGGER_ZONES = [
  { x0: -18.2, x1: -16.8, z0: 16.5, z1: 18.5 },
  { x0: -18.2, x1: -16.8, z0: 22.0, z1: 24.0 },
]
// porte de devant du wagon (extrémité nord, intérieur) : sauter le trajet
const SKIP_ZONE = { x0: -20.8, x1: -18.2, z0: 24.2, z1: 26.0 }

let trainRoot: TransformNode | null = null
let triggerBlackEffect: ((shakeMs?: number) => void) | null = null

/** Enregistre le nœud racine du wagon (appelé par entree.ts). */
export function setTrainRoot(node: TransformNode): void {
  trainRoot = node
}

/** Déclenche l'effet de choc noir + secousse caméra (ex. entrée dans le métro). */
export function triggerBlackShake(shakeMs = 900): void {
  triggerBlackEffect?.(shakeMs)
}

function fmt(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function setupTrainRide(scene: Scene, player: Player): void {
  // La gare d'arrivée (autre endroit, loin du musée) + son portail de retour
  const arrivalSpawn = createNightStation(scene)
  const RETURN_PORTAL_ZONE = { x0: 118.2, x1: 121.8, z0: 33.7, z1: 35.3 }

  // Panneau « SKIP » à la porte de devant (intérieur du wagon)
  const skipTex = new DynamicTexture('train_skip_tex', { width: 512, height: 160 }, scene, true)
  skipTex.hasAlpha = true
  const kctx = skipTex.getContext() as unknown as CanvasRenderingContext2D
  kctx.clearRect(0, 0, 512, 160)
  kctx.fillStyle = 'rgba(10, 18, 30, 0.9)'
  kctx.fillRect(0, 0, 512, 160)
  kctx.strokeStyle = '#ffd98a'
  kctx.lineWidth = 6
  kctx.strokeRect(8, 8, 496, 144)
  kctx.textAlign = 'center'
  kctx.fillStyle = '#ffd98a'
  kctx.font = 'bold 44px sans-serif'
  kctx.fillText('SORTIE ▸ QUITTER LE TRAIN', 256, 70)
  kctx.fillStyle = '#cfeaff'
  kctx.font = 'bold 30px sans-serif'
  kctx.fillText('approchez-vous pour descendre', 256, 124)
  skipTex.update()

  const skipSign = MeshBuilder.CreatePlane('train_skip_sign', { width: 2.6, height: 0.8 }, scene)
  skipSign.rotation.y = 0 // face avant vers le sud (intérieur du wagon)
  skipSign.position = new Vector3(-19.5, FLOOR_TOP_Y + 2.05, 25.55)
  const skipMat = new StandardMaterial('train_skip_mat', scene)
  skipMat.diffuseTexture = skipTex
  skipMat.emissiveTexture = skipTex
  skipMat.useAlphaFromDiffuseTexture = true
  skipMat.maxSimultaneousLights = 8
  skipSign.material = skipMat

  // ── Panneau « SORTIE » sur la face est du wagon ──
  const signTex = new DynamicTexture('train_sign_tex', { width: 512, height: 192 }, scene, true)
  const ctx = signTex.getContext() as unknown as CanvasRenderingContext2D
  ctx.fillStyle = '#101c2c'
  ctx.fillRect(0, 0, 512, 192)
  ctx.strokeStyle = '#7fd0ff'
  ctx.lineWidth = 6
  ctx.strokeRect(8, 8, 496, 176)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#cfeaff'
  ctx.font = 'bold 52px sans-serif'
  ctx.fillText('MÉTRO · SORTIE', 256, 78)
  ctx.fillStyle = '#ffd98a'
  ctx.font = 'bold 40px sans-serif'
  ctx.fillText(tr(`DIRECTION ${DESTINATION.toUpperCase()} · 35 MIN`, `TO ${DESTINATION.toUpperCase()} · 35 MIN`), 256, 148)
  signTex.update()

  const sign = MeshBuilder.CreatePlane('train_sign', { width: 2.4, height: 0.9 }, scene)
  sign.rotation.y = -Math.PI / 2 // face visible depuis le quai (est)
  sign.position = new Vector3(-17.9, FLOOR_TOP_Y + 2.1, 20.25)
  const signMat = new StandardMaterial('train_sign_mat', scene)
  signMat.diffuseTexture = signTex
  signMat.emissiveTexture = signTex
  signMat.emissiveColor = Color3.FromHexString('#ffffff').scale(0.8)
  signMat.maxSimultaneousLights = 8
  sign.material = signMat

  // ── Lumières de tunnel le long du wagon côté tunnel (défilent) ──
  const tunnelLights: Mesh[] = []
  for (let z = 12; z <= 27; z += 3) {
    const panel = MeshBuilder.CreateBox(`train_tunnel_light_${z}`, { width: 0.15, height: 0.3, depth: 0.8 }, scene)
    panel.position.set(-21.4, 3.1, z)
    panel.material = flatGlow(scene, `train_tunnel_mat_${z}`, '#ffd98a')
    tunnelLights.push(panel)
  }

  // ── HUD du trajet (DOM) ──
  const hud = document.createElement('div')
  hud.style.cssText =
    'position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:50;display:none;' +
    'font-family:ui-monospace,Consolas,monospace;background:rgba(8,12,18,.82);color:#cfeaff;' +
    'border:1px solid #2b3f52;border-radius:12px;padding:12px 22px;text-align:center;' +
    'font-size:14px;letter-spacing:.1em;line-height:1.7;pointer-events:none'
  document.body.appendChild(hud)

  // Effet de choc noir + secousse caméra à l'entrée / embarquement / arrivée
  const blackout = document.createElement('div')
  blackout.style.cssText =
    'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .7s;z-index:60'
  document.body.appendChild(blackout)
  let shakeUntil = 0
  let shakeDuration = 900
  const flashBlack = (shakeMs = 900): void => {
    blackout.style.transition = 'none'
    blackout.style.opacity = '1'
    requestAnimationFrame(() => {
      blackout.style.transition = 'opacity .7s'
      blackout.style.opacity = '0'
    })
    shakeDuration = shakeMs
    shakeUntil = performance.now() + shakeMs
  }
  triggerBlackEffect = flashBlack

  // ── état de la séquence ──
  let t = 0
  let active = false
  let elapsed = 0
  let stationIdx = 0
  let stopUntil: number | null = null
  let hudHideAt: number | null = null
  let hudMessage = ''
  let reArmAt = 0
  let returnCooldownUntil = 0
  let askingToLeave = false
  let crossing = false

  // Arrivée par le tunnel : on descend du train sur le quai d'arrivée.
  if (arrivingByTrain()) {
    player.teleport(arrivalSpawn.clone(), Math.PI)
    returnCooldownUntil = performance.now() + 4000
    window.setTimeout(() => {
      flashHud(
        `<div style="font-size:20px;color:#ffd98a;letter-spacing:.2em">${tr('BIENVENUE EN FRANCE', 'WELCOME TO ENGLAND')}</div>` +
          `<div style="color:#cfeaff">${tr('Le musée vous attend derrière le portail', 'The museum awaits beyond the portal')}</div>`,
        5000,
      )
    }, 400)
    // Un rafraîchissement ne doit pas refaire descendre du train.
    const clean = new URL(window.location.href)
    clean.searchParams.delete(ARRIVAL_PARAM)
    window.history.replaceState(null, '', clean.pathname + clean.search + clean.hash)
  }

  /** Descendre en cours de route : on reste dans le pays de départ. */
  const leaveTrain = (): void => {
    active = false
    if (trainRoot) trainRoot.position.y = WAGON_BASE_Y
    flashBlack(800)
    player.teleport(SPAWN.clone(), 0)
    flashHud(`<div style="color:#ffd98a">${traduire('Vous êtes descendu du train — retour au musée ✓')}</div>`, 3000)
    reArmAt = performance.now() + 5000
  }

  /** Le train est arrivé de l'autre côté : on change de pays, donc de langue. */
  const crossTheChannel = (): void => {
    if (crossing) return
    crossing = true
    blackout.style.transition = 'opacity .4s'
    blackout.style.opacity = '1'
    const target = new URL(withLang(window.location.pathname, otherLang()), window.location.href)
    target.searchParams.set(ARRIVAL_PARAM, 'gare')
    window.setTimeout(() => window.location.assign(target.pathname + target.search), 450)
  }

  const flashHud = (html: string, durationMs: number): void => {
    hud.innerHTML = html
    hud.style.display = 'block'
    hudHideAt = performance.now() + durationMs
  }

  scene.onBeforeRenderObservable.add(() => {
    const dt = Math.min(scene.getEngine().getDeltaTime() / 1000, 0.1)
    const now = performance.now()
    t += dt
    const p = player.body.position

    // 0) portail de retour de la Gare de Nuit → musée
    if (
      !active &&
      hudHideAt === null &&
      now >= returnCooldownUntil &&
      p.x > RETURN_PORTAL_ZONE.x0 && p.x < RETURN_PORTAL_ZONE.x1 &&
      p.z > RETURN_PORTAL_ZONE.z0 && p.z < RETURN_PORTAL_ZONE.z1
    ) {
      returnCooldownUntil = now + 3000
      player.teleport(SPAWN.clone())
      flashHud('<div style="color:#56a8d8">Retour au musée ✓</div>', 2500)
      return
    }

    // 1) détection du départ (joueur devant les portes du wagon)
    if (!active && hudHideAt === null && now >= reArmAt) {
      for (const z0 of TRIGGER_ZONES) {
        if (p.x > z0.x0 && p.x < z0.x1 && p.z > z0.z0 && p.z < z0.z1) {
          // départ ! choc noir + secousse, joueur téléporté à l'intérieur
          flashBlack(1200)
          player.teleport(SEAT_POSITION.clone(), 0)
          active = true
          elapsed = 0
          stationIdx = 0
          stopUntil = null
          hud.style.display = 'block'
          break
        }
      }
    }

    // 2) porte de devant du wagon : on demande avant de laisser descendre
    if (
      active &&
      !askingToLeave &&
      p.z > SKIP_ZONE.z0 && p.z < SKIP_ZONE.z1 && p.x > SKIP_ZONE.x0 && p.x < SKIP_ZONE.x1
    ) {
      askingToLeave = true
      void askConfirm({
        title: traduire('Voulez-vous quitter le train ?'),
        message: traduire('Le trajet s’arrêtera ici et vous reviendrez au musée.'),
        yes: traduire('Oui, descendre'),
        no: traduire('Non, rester'),
      }).then((leave) => {
        askingToLeave = false
        if (!active) return
        if (leave) {
          leaveTrain()
        } else {
          // On reste : retour dans l'allée, hors de la zone de la porte.
          player.teleport(SEAT_POSITION.clone(), 0)
        }
      })
    }

    // 3) fin d'affichage du HUD (TERMINUS ou message éphémère)
    if (hudHideAt !== null && now >= hudHideAt) {
      hudHideAt = null
      hud.style.display = 'none'
      if (hudMessage === 'terminus') {
        if (trainRoot) trainRoot.position.y = WAGON_BASE_Y
        // le train a traversé le tunnel : on arrive dans l'autre pays
        crossTheChannel()
      }
      hudMessage = ''
    }

    if (!active) {
      // Applique la secousse même hors trajet (ex. entrée dans la Station Métro)
      if (now < shakeUntil) {
        const amp = 0.12 * ((shakeUntil - now) / shakeDuration)
        player.camera.position.y += (Math.random() - 0.5) * amp
        player.camera.position.x += (Math.random() - 0.5) * amp * 0.7
      }
      return
    }

    // 4) avancement du trajet (le chrono tourne en continu, arrêts compris)
    elapsed += dt

    let running = true
    if (stopUntil !== null) {
      if (elapsed >= stopUntil) {
        stopUntil = null
        stationIdx++
      } else {
        running = false
      }
    } else if (stationIdx < STATIONS.length && elapsed >= STATIONS[stationIdx].at) {
      stopUntil = elapsed + STOP_DURATION
      running = false
    }

    // 4) tremblement du wagon (suspension) + secousse caméra
    if (trainRoot) {
      trainRoot.position.y = WAGON_BASE_Y + (running ? (Math.random() - 0.5) * 0.008 : (Math.random() - 0.5) * 0.002)
    }
    let shakeAmp = running ? 0.012 : 0.003
    if (now < shakeUntil) {
      shakeAmp = 0.12 * ((shakeUntil - now) / shakeDuration)
    }
    player.camera.position.y += (Math.random() - 0.5) * shakeAmp
    player.camera.position.x += (Math.random() - 0.5) * shakeAmp * 0.7

    // 5) lumières de tunnel qui défilent côté tunnel
    if (running) {
      for (const [i, mesh] of tunnelLights.entries()) {
        let z = mesh.position.z + dt * 14
        if (z > 27) z -= 15
        mesh.position.z = z
        mesh.position.x = -21.4 + Math.sin(t * 3 + i) * 0.02
      }
    }

    const remaining = RIDE_DURATION - elapsed
    if (remaining <= 0) {
      // 6) terminus ! le train sort du tunnel à la Gare de Nuit
      active = false
      hudMessage = 'terminus'
      hudHideAt = now + TERMINUS_DISPLAY * 1000
      hud.innerHTML =
        '<div style="font-size:22px;color:#ffd98a;letter-spacing:.3em">TERMINUS</div>'
      return
    }

    // HUD : juste le chrono, rien d'autre
    hud.innerHTML =
      `<div style="font-size:40px;font-weight:700;color:#ffffff">${fmt(remaining)}</div>` +
      `<div style="font-size:12px;color:#7fd0ff">${tr('→ ' + DESTINATION, '→ ' + DESTINATION)}</div>`
  })
}

function flatGlow(scene: Scene, name: string, hex: string): StandardMaterial {
  const m = new StandardMaterial(name, scene)
  const c = Color3.FromHexString(hex)
  m.diffuseColor = c
  m.emissiveColor = c.scale(0.9)
  m.maxSimultaneousLights = 8
  return m
}
