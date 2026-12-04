import { Container, Graphics, Text } from 'pixi.js'
import type { PhoneScreen } from '../phone/phoneGui/types'
import { W, H, STATUS_H, HOME_H } from '../phone/phoneGui/constants'
import { createGuestLink, createHostLink, type GuestLink, type HostLink, type Link } from './peer'

export type LobbyRole = 'host' | 'join'

export interface LobbyCallbacks {
  onMessage(message: unknown): void
  onConnected(link: Link): void
  onCancel(): void
}

const PANEL_X = 22
const PANEL_W = W - PANEL_X * 2
const INPUT_TOP = 0.55
const ACTION_Y = 412

export function createLobbyScreen(
  role: LobbyRole,
  callbacks: LobbyCallbacks,
): PhoneScreen & { cancel(): void; dispose(): void } {
  const view = new Container()
  const content = new Container()
  view.addChild(new Graphics().rect(0, 0, W, H).fill(0x0a0f1e), content)

  let overlay: HTMLElement | null = null
  let input: HTMLInputElement | null = null
  let host: HostLink | null = null
  let guest: GuestLink | null = null
  let code = ''
  let status = ''

  const handlers = {
    onMessage: (message: unknown) => callbacks.onMessage(message),
    onOpen: () => {},
    onClose: () => callbacks.onCancel(),
  }

  const text = (value: string, size: number, fill: string, bold = false) =>
    new Text({ text: value, style: { fill, fontSize: size, fontWeight: bold ? '700' : '400' } })

  const button = (label: string, y: number, onTap: () => void, ghost = false) => {
    const width = PANEL_W
    const box = new Container()
    box.addChild(
      new Graphics()
        .roundRect(PANEL_X, y, width, 46, 14)
        .fill({ color: ghost ? 0x1b2545 : 0x4f6bff, alpha: ghost ? 0.9 : 0.95 })
        .roundRect(PANEL_X, y, width, 46, 14)
        .stroke({ width: 1, color: 0xffffff, alpha: ghost ? 0.16 : 0.25 }),
    )
    const caption = text(label, 17, '#ffffff', true)
    caption.anchor.set(0.5)
    caption.position.set(PANEL_X + width / 2, y + 23)
    box.addChild(caption)
    box.eventMode = 'static'
    box.cursor = 'pointer'
    box.on('pointertap', onTap)
    content.addChild(box)
  }

  const paint = () => {
    for (const child of content.removeChildren()) child.destroy({ children: true })

    const title = text(role === 'host' ? 'Héberger' : 'Rejoindre', 28, '#ffffff', true)
    title.anchor.set(0.5)
    title.position.set(W / 2, STATUS_H + 36)
    content.addChild(title)

    const steps =
      role === 'host'
        ? ['1. Copie ton code et envoie-le', '2. Colle la réponse reçue']
        : ["1. Colle le code de l'hôte", '2. Envoie ta réponse']
    steps.forEach((line, index) => {
      const step = text(line, 12, '#9fb0e8')
      step.position.set(PANEL_X + 4, STATUS_H + 78 + index * 20)
      content.addChild(step)
    })

    if (code) {
      content.addChild(
        new Graphics()
          .roundRect(PANEL_X, STATUS_H + 128, PANEL_W, 92, 18)
          .fill({ color: 0x141d38, alpha: 0.95 })
          .roundRect(PANEL_X, STATUS_H + 128, PANEL_W, 92, 18)
          .stroke({ width: 1, color: 0xffffff, alpha: 0.12 }),
      )

      const label = text(role === 'host' ? 'TON CODE' : 'TA RÉPONSE', 10, '#8fb4ff', true)
      label.position.set(PANEL_X + 16, STATUS_H + 140)
      const preview = text(`${code.slice(0, 24)}…`, 13, '#e7ecff')
      preview.position.set(PANEL_X + 16, STATUS_H + 158)
      const hint = text(`${code.length} caractères — copie-collé`, 11, '#6f80b8')
      hint.position.set(PANEL_X + 16, STATUS_H + 182)
      content.addChild(label, preview, hint)

      button('Copier le code', STATUS_H + 232, copy)
    }

    if (role === 'host' && code) {
      button('Connecter', ACTION_Y, accept)
    } else if (role === 'join' && !code) {
      button('Générer ma réponse', ACTION_Y, join)
    }

    const state = text(status, 12, '#ffd54f')
    state.anchor.set(0.5)
    state.position.set(W / 2, H - HOME_H - 96)
    content.addChild(state)

    button('Retour', H - HOME_H - 62, cancel, true)
  }

  const setStatus = (value: string) => {
    status = value
    queueMicrotask(paint)
  }

  const copy = () => {
    if (!code) return
    navigator.clipboard
      ?.writeText(code)
      .then(() => setStatus('Code copié !'))
      .catch(() => setStatus('Copie impossible — sélectionne le code'))
  }

  const accept = () => {
    if (!host) return
    const answer = input?.value.trim()
    if (!answer) {
      setStatus('Colle la réponse de ton ami')
      return
    }
    setStatus('Connexion…')
    host
      .accept(answer)
      .then((link) => {
        hideInput()
        callbacks.onConnected(link)
      })
      .catch((error) => setStatus(`Échec : ${message(error)}`))
  }

  const join = () => {
    const hostCode = input?.value.trim()
    if (!hostCode) {
      setStatus("Colle le code de l'hôte")
      return
    }
    setStatus('Génération…')
    createGuestLink(hostCode, handlers)
      .then((created) => {
        guest = created
        code = created.code
        hideInput()
        setStatus("En attente de l'hôte…")
        return created.link
      })
      .then((link) => {
        callbacks.onConnected(link)
      })
      .catch((error) => setStatus(`Échec : ${message(error)}`))
  }

  const dispose = () => {
    input?.remove()
    input = null
  }

  const cancel = () => {
    host?.close()
    guest?.close()
    hideInput()
    callbacks.onCancel()
  }

  const hideInput = () => {
    if (input) input.style.display = 'none'
  }

  const showInput = (placeholder: string) => {
    if (!input) return
    input.style.display = 'block'
    input.placeholder = placeholder
    input.value = ''
  }

  const mountInput = () => {
    if (!overlay || input) return
    input = document.createElement('input')
    input.type = 'text'
    input.spellcheck = false
    input.style.cssText = [
      'display:none',
      'position:absolute',
      'left:50%',
      'transform:translateX(-50%)',
      `top:${INPUT_TOP * 100}%`,
      'width:min(72%, 300px)',
      'height:44px',
      'box-sizing:border-box',
      'padding:0 12px',
      'border-radius:12px',
      'border:1px solid rgba(255,255,255,0.18)',
      'background:rgba(20,29,56,0.95)',
      'color:#e7ecff',
      'font:12px ui-monospace,monospace',
      'outline:none',
    ].join(';')
    overlay.appendChild(input)
  }

  return {
    view,
    onEnter(element: HTMLElement) {
      overlay = element
      paint()

      mountInput()

      if (role === 'host') {
        setStatus('Préparation du code…')
        createHostLink(handlers)
          .then((created) => {
            host = created
            code = created.code
            showInput('Réponse de ton ami')
            setStatus('Code prêt — envoie-le')
          })
          .catch((error) => setStatus(`Échec : ${message(error)}`))
        return
      }

      showInput("Code de l'hôte")
      setStatus('Colle le code reçu')
    },
    onNav(key: string) {
      if (key === 'back') cancel()
      return true
    },
    onExit() {
      host?.close()
      guest?.close()
      dispose()
    },
    cancel,
    dispose,
  }
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : 'code invalide'
}
