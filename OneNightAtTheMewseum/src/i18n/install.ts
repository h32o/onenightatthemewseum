import { IS_EN, LANG, toEnglish } from './index'

/**
 * Couche de traduction transparente, active seulement en Angleterre.
 *
 * Le musée est écrit à plusieurs mains et continue de bouger : plutôt que de
 * réécrire chaque fichier, on traduit au moment où le texte s'affiche.
 *
 * - Canvas : tous les panneaux 3D (DynamicTexture de Babylon) et les textes du
 *   téléphone (Pixi) passent par fillText / measureText. On traduit à cet
 *   endroit, mesure comprise, pour que le centrage suive le texte anglais.
 * - DOM : HUD, Mewsy, écrans d'accueil, overlays. Un MutationObserver traduit
 *   les nœuds texte et les attributs lisibles (title, aria-label…).
 *
 * Ce module doit être importé en tout premier, avant le moindre dessin.
 */

document.documentElement.lang = LANG

type TextContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

function patchContext(proto: TextContext | undefined): void {
  if (proto === undefined) return
  const target = proto as unknown as {
    fillText: (text: string, x: number, y: number, maxWidth?: number) => void
    strokeText: (text: string, x: number, y: number, maxWidth?: number) => void
    measureText: (text: string) => TextMetrics
  }

  const fill = target.fillText
  const stroke = target.strokeText
  const measure = target.measureText

  target.fillText = function (text, x, y, maxWidth) {
    const value = toEnglish(String(text))
    return maxWidth === undefined
      ? fill.call(this, value, x, y)
      : fill.call(this, value, x, y, maxWidth)
  }
  target.strokeText = function (text, x, y, maxWidth) {
    const value = toEnglish(String(text))
    return maxWidth === undefined
      ? stroke.call(this, value, x, y)
      : stroke.call(this, value, x, y, maxWidth)
  }
  target.measureText = function (text) {
    return measure.call(this, toEnglish(String(text)))
  }
}

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE', 'PRE'])
const ATTRIBUTES = ['title', 'aria-label', 'placeholder', 'alt']

function skipped(element: Element | null): boolean {
  for (let node = element; node !== null; node = node.parentElement) {
    if (SKIP_TAGS.has(node.tagName)) return true
    if (node.hasAttribute('data-i18n-skip')) return true
  }
  return false
}

function translateText(node: Text): void {
  if (skipped(node.parentElement)) return
  const before = node.data
  if (before.trim() === '') return
  const after = toEnglish(before)
  if (after !== before) node.data = after
}

function translateAttributes(element: Element): void {
  if (skipped(element)) return
  for (const name of ATTRIBUTES) {
    const value = element.getAttribute(name)
    if (value === null || value.trim() === '') continue
    const after = toEnglish(value)
    if (after !== value) element.setAttribute(name, after)
  }
}

function translateTree(root: Node): void {
  if (root.nodeType === Node.TEXT_NODE) {
    translateText(root as Text)
    return
  }
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return

  if (root.nodeType === Node.ELEMENT_NODE) translateAttributes(root as Element)

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    if (node.nodeType === Node.TEXT_NODE) translateText(node as Text)
    else translateAttributes(node as Element)
  }
}

function watchDom(): void {
  translateTree(document)

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'characterData') {
        translateText(mutation.target as Text)
      } else if (mutation.type === 'attributes') {
        translateAttributes(mutation.target as Element)
      } else {
        mutation.addedNodes.forEach((node) => translateTree(node))
      }
    }
  })

  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATTRIBUTES,
  })
}

if (IS_EN) {
  patchContext(typeof CanvasRenderingContext2D === 'undefined' ? undefined : CanvasRenderingContext2D.prototype)
  patchContext(
    typeof OffscreenCanvasRenderingContext2D === 'undefined'
      ? undefined
      : OffscreenCanvasRenderingContext2D.prototype,
  )

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', watchDom, { once: true })
  } else {
    watchDom()
  }
}
