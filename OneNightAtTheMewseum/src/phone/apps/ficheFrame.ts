import { W, H, STATUS_H, HOME_H } from '../phoneGui/constants'

/**
 * Affiche une fiche produit à l'intérieur de l'écran du téléphone.
 *
 * La fiche est une page HTML : on la monte dans l'overlay du téléphone, à
 * l'emplacement exact de l'écran. Le canvas Pixi est dessiné en
 * `object-fit: contain`, donc l'image du téléphone est centrée et bordée :
 * on refait le même calcul pour poser l'iframe pile dessus.
 */

const BAR_H = 34

export class FicheFrame {
  private host: HTMLElement | null = null
  private wrap: HTMLDivElement | null = null
  private frame: HTMLIFrameElement | null = null
  private onClose: () => void
  private resize = (): void => this.layout()

  constructor(onClose: () => void) {
    this.onClose = onClose
  }

  get open(): boolean {
    return this.wrap !== null
  }

  show(host: HTMLElement, url: string, title: string): void {
    this.close()
    this.host = host

    const wrap = document.createElement('div')
    wrap.className = 'fiche-frame'

    const bar = document.createElement('div')
    bar.className = 'fiche-frame__bar'

    const back = document.createElement('button')
    back.type = 'button'
    back.className = 'fiche-frame__back'
    back.textContent = '‹ Retour'
    back.addEventListener('click', () => {
      this.close()
      this.onClose()
    })

    const label = document.createElement('span')
    label.className = 'fiche-frame__title'
    label.textContent = title

    bar.append(back, label)

    const frame = document.createElement('iframe')
    frame.className = 'fiche-frame__page'
    frame.title = title
    frame.src = url

    wrap.append(bar, frame)
    host.appendChild(wrap)

    this.wrap = wrap
    this.frame = frame
    this.layout()
    window.addEventListener('resize', this.resize)
  }

  close(): void {
    window.removeEventListener('resize', this.resize)
    this.wrap?.remove()
    this.wrap = null
    this.frame = null
    this.host = null
  }

  /** Appelée à chaque image : l'overlay bouge pendant l'animation d'ouverture. */
  layout(): void {
    if (this.wrap === null || this.host === null) return

    const width = this.host.clientWidth
    const height = this.host.clientHeight
    if (width === 0 || height === 0) return

    const scale = Math.min(width / W, height / H)
    const drawnW = W * scale
    const drawnH = H * scale
    const left = (width - drawnW) / 2
    const top = (height - drawnH) / 2

    const style = this.wrap.style
    style.left = `${left}px`
    style.top = `${top + STATUS_H * scale}px`
    style.width = `${drawnW}px`
    style.height = `${drawnH - (STATUS_H + HOME_H) * scale}px`

    if (this.frame !== null) {
      this.frame.style.height = `${Math.max(0, drawnH - (STATUS_H + HOME_H) * scale - BAR_H)}px`
    }
  }
}

export const FICHE_FRAME_STYLE = `
.fiche-frame {
  position: absolute;
  display: flex;
  flex-direction: column;
  background: #0e1116;
  overflow: hidden;
  z-index: 5;
}
.fiche-frame__bar {
  flex: 0 0 ${BAR_H}px;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0 0.6rem;
  background: #161b22;
  border-bottom: 1px solid #27303b;
}
.fiche-frame__back {
  border: 1px solid #39434f;
  background: #1d2733;
  color: #f2f5f8;
  border-radius: 7px;
  padding: 0.22rem 0.6rem;
  font: 600 12px/1 "Segoe UI", system-ui, sans-serif;
  cursor: pointer;
}
.fiche-frame__back:focus-visible {
  outline: 2px solid #2ef0ff;
  outline-offset: 2px;
}
.fiche-frame__title {
  color: #8d99a6;
  font: 600 12px/1 "Segoe UI", system-ui, sans-serif;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.fiche-frame__page {
  flex: 1 1 auto;
  width: 100%;
  border: 0;
  display: block;
  background: #0e1116;
}
`
