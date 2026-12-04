import { isKeyboardEnabled, setKeyboardEnabled } from '../player/helpers/keyboard'
import { t } from '../i18n'

/**
 * Boîte de confirmation accessible, à la place du confirm() natif qui fige le
 * rendu et ne se met pas en forme.
 *
 * Clavier : Entrée valide le bouton actif, Échap répond non, O / Y répondent
 * oui, N répond non, Tab circule entre les deux boutons sans sortir de la
 * boîte. Le pointeur est libéré pour que la souris puisse cliquer.
 */

export interface ConfirmOptions {
  title: string
  message?: string
  yes: string
  no: string
}

const STYLE = `
.confirm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: grid;
  place-items: center;
  background: rgba(4, 6, 10, 0.55);
  backdrop-filter: blur(2px);
}
.confirm-box {
  min-width: min(360px, 88vw);
  max-width: 88vw;
  padding: 1.4rem 1.5rem 1.2rem;
  border-radius: 16px;
  background: #101820;
  border: 1px solid #2b3f52;
  color: #e8f1f8;
  font-family: "Segoe UI", system-ui, sans-serif;
  box-shadow: 0 18px 60px rgba(0, 0, 0, 0.5);
  text-align: center;
}
.confirm-box h2 {
  margin: 0 0 0.4rem;
  font-size: 1.25rem;
  color: #ffd98a;
}
.confirm-box p {
  margin: 0 0 1.1rem;
  color: #b9c9d6;
  font-size: 0.95rem;
}
.confirm-actions {
  display: flex;
  gap: 0.8rem;
  justify-content: center;
}
.confirm-actions button {
  min-width: 7.5rem;
  padding: 0.65rem 1.1rem;
  border-radius: 999px;
  font: 700 1rem/1 "Segoe UI", system-ui, sans-serif;
  cursor: pointer;
  border: 2px solid #2b3f52;
  background: #182431;
  color: #e8f1f8;
}
.confirm-actions button.is-primary {
  background: #ffd98a;
  border-color: #ffd98a;
  color: #1a1206;
}
.confirm-actions button:focus-visible {
  outline: 3px solid #7fd0ff;
  outline-offset: 3px;
}
.confirm-keys {
  margin-top: 0.8rem;
  font-size: 0.78rem;
  color: #7d8f9e;
}
`

function injectStyle(): void {
  if (document.getElementById('confirm-dialog-style') !== null) return
  const style = document.createElement('style')
  style.id = 'confirm-dialog-style'
  style.textContent = STYLE
  document.head.appendChild(style)
}

let openDialog: Promise<boolean> | null = null

export function askConfirm(options: ConfirmOptions): Promise<boolean> {
  // Une seule boîte à la fois : un second appel attend la réponse en cours.
  if (openDialog !== null) return openDialog

  injectStyle()
  document.exitPointerLock?.()
  const keyboardWasEnabled = isKeyboardEnabled()
  setKeyboardEnabled(false)

  openDialog = new Promise<boolean>((resolve) => {
    const previousFocus = document.activeElement as HTMLElement | null

    const backdrop = document.createElement('div')
    backdrop.className = 'confirm-backdrop'

    const box = document.createElement('div')
    box.className = 'confirm-box'
    box.setAttribute('role', 'alertdialog')
    box.setAttribute('aria-modal', 'true')
    box.setAttribute('aria-labelledby', 'confirm-title')

    const title = document.createElement('h2')
    title.id = 'confirm-title'
    title.textContent = options.title
    box.appendChild(title)

    if (options.message !== undefined && options.message !== '') {
      const message = document.createElement('p')
      message.id = 'confirm-message'
      message.textContent = options.message
      box.setAttribute('aria-describedby', 'confirm-message')
      box.appendChild(message)
    }

    const actions = document.createElement('div')
    actions.className = 'confirm-actions'

    const yes = document.createElement('button')
    yes.type = 'button'
    yes.className = 'is-primary'
    yes.textContent = options.yes

    const no = document.createElement('button')
    no.type = 'button'
    no.textContent = options.no

    actions.append(yes, no)
    box.appendChild(actions)

    const keys = document.createElement('p')
    keys.className = 'confirm-keys'
    keys.textContent = t('Entrée pour valider · Échap pour rester')
    box.appendChild(keys)

    backdrop.appendChild(box)
    document.body.appendChild(backdrop)

    const finish = (answer: boolean): void => {
      window.removeEventListener('keydown', onKey, true)
      backdrop.remove()
      setKeyboardEnabled(keyboardWasEnabled)
      openDialog = null
      previousFocus?.focus?.()
      resolve(answer)
    }

    const onKey = (event: KeyboardEvent): void => {
      const key = event.key.toLowerCase()
      if (key === 'escape' || key === 'n') {
        event.preventDefault()
        event.stopPropagation()
        finish(false)
      } else if (key === 'o' || key === 'y') {
        event.preventDefault()
        event.stopPropagation()
        finish(true)
      } else if (key === 'tab') {
        // Le focus reste piégé dans la boîte.
        event.preventDefault()
        ;(document.activeElement === yes ? no : yes).focus()
      }
    }

    yes.addEventListener('click', () => finish(true))
    no.addEventListener('click', () => finish(false))
    // Capture : la boîte répond avant les contrôles du jeu et du téléphone.
    window.addEventListener('keydown', onKey, true)

    yes.focus()
  })

  return openDialog
}
