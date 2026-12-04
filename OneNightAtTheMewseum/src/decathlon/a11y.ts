import { LANG } from '../i18n'

/**
 * Niveau 3 — accessibilité augmentée.
 *
 * Trois réglages indépendants, mémorisés d'une visite à l'autre :
 * un mode de lecture épurée contre la surcharge cognitive, un réglage
 * typographique (corps et interlignage), et une synthèse vocale du produit.
 * Tout passe par des attributs sur <html>, donc le CSS reste maître du rendu.
 */

export type ReadingMode = 'complet' | 'epure'
export type TextSize = 'normal' | 'grand' | 'tres-grand'

export interface Preferences {
  reading: ReadingMode
  textSize: TextSize
  spacing: boolean
}

const STORAGE_KEY = 'decathlon-smart-prefs'

const DEFAULTS: Preferences = {
  reading: 'complet',
  textSize: 'normal',
  spacing: false,
}

export function loadPreferences(): Preferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === null) return { ...DEFAULTS }
    const parsed = JSON.parse(raw) as Partial<Preferences>
    return {
      reading: parsed.reading === 'epure' ? 'epure' : 'complet',
      textSize:
        parsed.textSize === 'grand' || parsed.textSize === 'tres-grand'
          ? parsed.textSize
          : 'normal',
      spacing: parsed.spacing === true,
    }
  } catch {
    // Navigation privée ou stockage refusé : on repart des valeurs par défaut.
    return { ...DEFAULTS }
  }
}

export function savePreferences(preferences: Preferences): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences))
  } catch {
    // Le confort de lecture ne doit jamais casser la page.
  }
}

export function applyPreferences(preferences: Preferences): void {
  const root = document.documentElement
  root.dataset.reading = preferences.reading
  root.dataset.textSize = preferences.textSize
  root.dataset.spacing = preferences.spacing ? 'large' : 'normal'
}

/** Synthèse vocale, si le navigateur la propose. */
export class Speaker {
  private readonly synth: SpeechSynthesis | null

  constructor() {
    this.synth = typeof window !== 'undefined' && 'speechSynthesis' in window
      ? window.speechSynthesis
      : null
  }

  get available(): boolean {
    return this.synth !== null
  }

  get speaking(): boolean {
    return this.synth !== null && this.synth.speaking
  }

  stop(): void {
    this.synth?.cancel()
  }

  /** Renvoie true si la lecture a démarré. */
  speak(text: string, onEnd: () => void): boolean {
    if (this.synth === null || text.trim() === '') return false

    this.synth.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = LANG === 'en' ? 'en-GB' : 'fr-FR'
    utterance.rate = 1
    utterance.onend = onEnd
    utterance.onerror = onEnd
    this.synth.speak(utterance)
    return true
  }
}

/** Message lu par les lecteurs d'écran quand la fiche change. */
export function announce(message: string): void {
  const live = document.getElementById('annonce')
  if (live === null) return
  live.textContent = ''
  window.setTimeout(() => {
    live.textContent = message
  }, 60)
}
