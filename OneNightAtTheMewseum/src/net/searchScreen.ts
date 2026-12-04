import { Container, Graphics, Text } from 'pixi.js'
import type { PhoneScreen } from '../phone/phoneGui/types'
import { W, H, STATUS_H, HOME_H } from '../phone/phoneGui/constants'
import { findMatch, type MatchRole } from './matchmaking'
import type { Link } from './link'

export interface SearchCallbacks {
  onMatched(role: MatchRole, link: Link): void
  onMessage(message: unknown): void
  onCancel(): void
  onPeerLeft(): void
}

const PANEL_X = 22
const PANEL_W = W - PANEL_X * 2

export function createSearchScreen(
  game: string,
  callbacks: SearchCallbacks,
): PhoneScreen & { cancel(): void; dispose(): void } {
  const view = new Container()
  const status = new Text({
    text: 'Connexion…',
    style: { fill: '#ffffff', fontSize: 16, fontWeight: '600', align: 'center' },
  })
  const detail = new Text({
    text: '',
    style: { fill: '#8fa2d8', fontSize: 12, align: 'center', wordWrap: true, wordWrapWidth: PANEL_W },
  })

  const title = new Text({ text: 'Multijoueur', style: { fill: '#ffffff', fontSize: 28, fontWeight: '700' } })
  title.anchor.set(0.5)
  title.position.set(W / 2, STATUS_H + 40)

  status.anchor.set(0.5)
  status.position.set(W / 2, H * 0.42)
  detail.anchor.set(0.5, 0)
  detail.position.set(W / 2, H * 0.42 + 26)

  const backdrop = new Graphics().rect(0, 0, W, H).fill(0x0a0f1e)
  const pulse = new Graphics()
  pulse.circle(W / 2, H * 0.42 - 54, 10).fill({ color: 0x4f6bff, alpha: 0.9 })

  view.addChild(backdrop, title, pulse, status, detail)

  const retry = new Container()
  retry.addChild(
    new Graphics()
      .roundRect(PANEL_X, H - HOME_H - 62, PANEL_W, 46, 14)
      .fill({ color: 0x1b2545, alpha: 0.9 })
      .roundRect(PANEL_X, H - HOME_H - 62, PANEL_W, 46, 14)
      .stroke({ width: 1, color: 0xffffff, alpha: 0.16 }),
  )
  const retryLabel = new Text({ text: 'Annuler', style: { fill: '#ffffff', fontSize: 17, fontWeight: '700' } })
  retryLabel.anchor.set(0.5)
  retryLabel.position.set(W / 2, H - HOME_H - 39)
  retry.addChild(retryLabel)
  retry.eventMode = 'static'
  retry.cursor = 'pointer'
  retry.on('pointertap', () => cancel())
  view.addChild(retry)

  let dots = 0
  let pulseT = 0
  let waiting = false
  let finished = false
  let linked: Link | null = null
  let peerGone = false

  const animate = window.setInterval(() => {
    dots = (dots + 1) % 4
    pulseT += 0.5
    if (waiting && !finished) {
      status.text = `Recherche d'un adversaire${'.'.repeat(dots)}`
    }
    pulse.scale.set(1 + Math.sin(pulseT) * 0.18)
  }, 420)

  const stop = () => {
    if (finished) return true
    finished = true
    window.clearInterval(animate)
    return false
  }

  const request = findMatch(game, {
    onWaiting: () => {
      waiting = true
      status.text = "Recherche d'un adversaire…"
      detail.text = 'Les joueurs qui atteignent ce serveur sont appairés automatiquement — même WiFi ou Internet.'
    },
    onMatched: (role, link) => {
      if (finished) return
      window.clearInterval(animate)
      finished = true
      linked = link
      status.text = 'Adversaire trouvé !'
      callbacks.onMatched(role, link)
    },
    onMessage: (message) => callbacks.onMessage(message),
    onPeerLeft: () => {
      if (finished) {
        if (!linked || peerGone) return
        peerGone = true
        callbacks.onPeerLeft()
        return
      }

      stop()
      callbacks.onCancel()
    },
    onError: (reason) => {
      if (finished) return
      window.clearInterval(animate)
      finished = true
      status.text = 'Matchmaking indisponible'
      status.style.fill = '#ff8a80'
      detail.text = `${reason}.\nLance le serveur du musée (bun run server) ou ouvre l'adresse d'un joueur qui l'héberge.`
    },
  })

  const teardown = () => {
    window.clearInterval(animate)
    finished = true
    if (!linked) request.cancel()
  }

  function cancel(): void {
    if (stop()) return
    teardown()
    callbacks.onCancel()
  }

  return {
    view,
    onExit: () => {
      teardown()
    },
    onNav: () => {
      cancel()
      return true
    },
    cancel,
    dispose: () => {
      teardown()
    },
  }
}
