import { Container, Graphics, Text } from 'pixi.js'
import { W, H, STATUS_H, HOME_H } from '../phoneGui/constants'
import type { AppDef, NavKey, PhoneScreen } from '../phoneGui/types'
import { FicheFrame, FICHE_FRAME_STYLE } from './ficheFrame'
import { withLang } from '../../i18n'

/**
 * App « Decathlon » du téléphone : les fiches produit caméléon des pièces
 * exposées dans la salle Décathlon, affichées dans l'écran du téléphone.
 * Rien ne s'ouvre dans un autre onglet : la fiche est montée dans l'overlay
 * HTML du téléphone, pile sur la zone d'écran.
 */

interface Entry {
  key: string
  title: string
  subtitle: string
  color: number
}

const ENTRIES: Entry[] = [
  { key: 'volta', title: 'VOLTA V1', subtitle: 'Chaussure volante', color: 0x2ef0ff },
  { key: 'aether', title: 'AETHER R2', subtitle: 'Vélo volant', color: 0x45f5c8 },
  { key: 'kubik', title: 'KUBIK ONE', subtitle: 'Abri transformable', color: 0xffc27a },
  { key: '', title: 'Toutes les fiches', subtitle: 'Dont les produits 2026', color: 0x9aa7b4 },
]

const TOP = STATUS_H + 44
const ROW_H = 62
const ROW_GAP = 8
const MARGIN = 14

function ficheUrl(key: string): string {
  const base = `${import.meta.env.BASE_URL}decathlon.html?embed=1`
  const url = key === '' ? base : `${base}&produit=${encodeURIComponent(key)}`
  // La fiche suit le pays où l'on se trouve.
  return withLang(url)
}

function injectStyle(): void {
  if (document.getElementById('fiche-frame-style') !== null) return
  const style = document.createElement('style')
  style.id = 'fiche-frame-style'
  style.textContent = FICHE_FRAME_STYLE
  document.head.appendChild(style)
}

/** Produit à ouvrir dès l'arrivée, posé par la salle Décathlon (touche E). */
let pending = ''

export function setPendingProduct(key: string): void {
  pending = key
}

class DecathlonScreen implements PhoneScreen {
  view = new Container()

  private rows: Graphics[] = []
  private selected = 0
  private overlay: HTMLElement | null = null
  private fiche = new FicheFrame(() => this.onFicheClosed())

  constructor() {
    injectStyle()
    const bg = new Graphics()
      .rect(0, 0, W, H)
      .fill(0x0e1116)
    this.view.addChild(bg)

    const title = new Text({
      text: 'Decathlon 2046',
      style: { fill: '#f2f5f8', fontSize: 19, fontWeight: '700' },
    })
    title.position.set(MARGIN, STATUS_H + 10)
    this.view.addChild(title)

    const hint = new Text({
      text: 'Les pièces exposées dans la salle',
      style: { fill: '#8d99a6', fontSize: 11 },
    })
    hint.position.set(MARGIN, STATUS_H + 32)
    this.view.addChild(hint)

    ENTRIES.forEach((entry, index) => {
      const y = TOP + 18 + index * (ROW_H + ROW_GAP)
      const row = new Graphics()
      this.drawRow(row, index === this.selected, entry.color)
      row.position.set(MARGIN, y)
      row.eventMode = 'static'
      row.cursor = 'pointer'
      row.on('pointerover', () => this.select(index))
      row.on('pointertap', () => {
        this.select(index)
        this.openFiche(entry)
      })

      const dot = new Graphics().circle(18, ROW_H / 2, 7).fill(entry.color)
      row.addChild(dot)

      const name = new Text({
        text: entry.title,
        style: { fill: '#f2f5f8', fontSize: 15, fontWeight: '700' },
      })
      name.position.set(38, 14)
      row.addChild(name)

      const sub = new Text({
        text: entry.subtitle,
        style: { fill: '#8d99a6', fontSize: 11 },
      })
      sub.position.set(38, 34)
      row.addChild(sub)

      const arrow = new Text({
        text: '›',
        style: { fill: '#8d99a6', fontSize: 22, fontWeight: '700' },
      })
      arrow.position.set(W - MARGIN * 2 - 22, ROW_H / 2 - 16)
      row.addChild(arrow)

      this.rows.push(row)
      this.view.addChild(row)
    })

    const footer = new Text({
      text: 'La fiche s’ouvre dans le téléphone',
      style: { fill: '#6c7884', fontSize: 10 },
    })
    footer.anchor.set(0.5, 1)
    footer.position.set(W / 2, H - HOME_H - 8)
    this.view.addChild(footer)
  }

  private drawRow(row: Graphics, active: boolean, color: number): void {
    row.clear()
    row
      .roundRect(0, 0, W - MARGIN * 2, ROW_H, 12)
      .fill(active ? 0x1d2733 : 0x161b22)
    // Liseré gauche à la couleur de l'objet, plus franc sur la ligne active.
    row
      .roundRect(0, 10, 3, ROW_H - 20, 2)
      .fill({ color, alpha: active ? 1 : 0.45 })
  }

  private select(index: number): void {
    this.selected = index
    this.rows.forEach((row, position) => {
      const entry = ENTRIES[position]
      if (entry === undefined) return
      this.drawRow(row, position === this.selected, entry.color)
    })
  }

  onEnter(overlay: HTMLElement): void {
    this.overlay = overlay

    if (pending === '') return
    const index = ENTRIES.findIndex((entry) => entry.key === pending)
    pending = ''
    if (index < 0) return

    this.select(index)
    const entry = ENTRIES[index]
    if (entry !== undefined) this.openFiche(entry)
  }

  onExit(): void {
    this.fiche.close()
    this.overlay = null
  }

  update(): void {
    // L'overlay se met à l'échelle pendant l'animation d'ouverture.
    if (this.fiche.open) this.fiche.layout()
  }

  private openFiche(entry: Entry): void {
    if (this.overlay === null) return
    const title = entry.key === '' ? 'Toutes les fiches' : entry.title
    this.fiche.show(this.overlay, ficheUrl(entry.key), title)
  }

  private onFicheClosed(): void {
    // rien à restaurer : la liste est restée dessous
  }

  onNav(key: NavKey): boolean | void {
    if (this.fiche.open) {
      if (key === 'back') {
        this.fiche.close()
        return true
      }
      return true
    }

    if (key === 'down') {
      this.select((this.selected + 1) % ENTRIES.length)
      return true
    }
    if (key === 'up') {
      this.select((this.selected - 1 + ENTRIES.length) % ENTRIES.length)
      return true
    }
    if (key === 'confirm') {
      const entry = ENTRIES[this.selected]
      if (entry !== undefined) this.openFiche(entry)
      return true
    }
  }
}

export const decathlonApp: AppDef = {
  id: 'decathlon',
  title: 'Decathlon',
  color: 0x2ef0ff,
  image: '/icons/decathlon.png',
  create: () => new DecathlonScreen(),
}
