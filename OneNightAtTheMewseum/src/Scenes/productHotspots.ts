import type { Scene } from '@babylonjs/core'
import type { Player } from '../player'
import { createKeyboardState, isKeyboardEnabled } from '../player/helpers/keyboard'
import { showPhoneProduct } from '../phone/phoneRig'

/**
 * Passerelle entre la salle Décathlon et les fiches produit.
 *
 * Quand le joueur approche d'une pièce exposée, un bandeau propose la touche
 * E. Le téléphone sort de la poche et affiche la fiche du bon objet : tout
 * reste dans le jeu, aucun onglet ne s'ouvre.
 */

interface Hotspot {
  /** Clé attendue par la page produit, voir CATALOG dans src/decathlon/main.ts. */
  key: string
  label: string
  x: number
  z: number
  radius: number
}

const HOTSPOTS: Hotspot[] = [
  { key: 'volta', label: 'VOLTA V1 — chaussure volante', x: 25.2, z: 36.4, radius: 3.6 },
  { key: 'aether', label: 'AETHER R2 — vélo volant', x: 30.5, z: 30.5, radius: 4.2 },
  { key: 'kubik', label: 'KUBIK ONE — abri transformable', x: 36.2, z: 25.6, radius: 4.2 },
]

const STYLE = `
.hotspot-prompt {
  position: fixed;
  left: 50%;
  bottom: 3.2rem;
  transform: translateX(-50%) translateY(0.6rem);
  z-index: 40;
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.7rem 1.1rem;
  border-radius: 999px;
  background: rgba(14, 17, 22, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.22);
  color: #f2f5f8;
  font: 600 0.95rem/1.2 "Segoe UI", system-ui, sans-serif;
  text-decoration: none;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.hotspot-prompt.is-visible {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
  pointer-events: auto;
}
.hotspot-prompt kbd {
  display: inline-grid;
  place-items: center;
  min-width: 1.9rem;
  height: 1.9rem;
  padding: 0 0.4rem;
  border-radius: 7px;
  background: #f2f5f8;
  color: #0e1116;
  font: 800 0.95rem/1 "Segoe UI", system-ui, sans-serif;
}
@media (prefers-reduced-motion: reduce) {
  .hotspot-prompt { transition: none; }
}
`

function injectStyle(): void {
  if (document.getElementById('hotspot-style') !== null) return
  const style = document.createElement('style')
  style.id = 'hotspot-style'
  style.textContent = STYLE
  document.head.appendChild(style)
}

/**
 * À appeler une fois le joueur créé. Surveille sa position à chaque image et
 * ouvre la fiche de la pièce la plus proche quand E est pressé.
 */
export function createProductHotspots(scene: Scene, player: Player): void {
  injectStyle()

  const prompt = document.createElement('button')
  prompt.type = 'button'
  prompt.className = 'hotspot-prompt'

  const kbd = document.createElement('kbd')
  kbd.textContent = 'E'
  const text = document.createElement('span')
  prompt.append(kbd, text)
  document.body.appendChild(prompt)

  // On réutilise l'état clavier du jeu : il se vide quand le téléphone prend
  // la main, donc E ne se déclenche pas pendant un mini-jeu.
  const keys = createKeyboardState()
  let current: Hotspot | null = null

  const setCurrent = (hotspot: Hotspot | null): void => {
    if (hotspot === current) return
    current = hotspot

    if (hotspot === null) {
      prompt.classList.remove('is-visible')
      return
    }

    text.textContent = `${hotspot.label} · voir la fiche`
    prompt.classList.add('is-visible')
  }

  scene.onBeforeRenderObservable.add(() => {
    // Téléphone ouvert ou mini-jeu en cours : le bandeau n'a rien à faire
    // par-dessus, et E ne doit pas répondre.
    if (!isKeyboardEnabled()) {
      setCurrent(null)
      return
    }

    const position = player.body.position
    let nearest: Hotspot | null = null
    let best = Number.POSITIVE_INFINITY

    for (const hotspot of HOTSPOTS) {
      const dx = position.x - hotspot.x
      const dz = position.z - hotspot.z
      const distance = Math.sqrt(dx * dx + dz * dz)
      if (distance <= hotspot.radius && distance < best) {
        best = distance
        nearest = hotspot
      }
    }

    setCurrent(nearest)
  })

  const openCurrent = (): void => {
    if (current === null) return
    showPhoneProduct(current.key)
    setCurrent(null)
  }

  prompt.addEventListener('click', openCurrent)

  window.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() !== 'e') return
    if (current === null || !isKeyboardEnabled()) return
    if (document.activeElement instanceof HTMLInputElement) return

    event.preventDefault()
    keys['e'] = false
    openCurrent()
  })
}
