// Doivent rester les premiers imports : le dictionnaire de la page, puis la
// couche de traduction, avant tout rendu.
import './i18n-setup'
import '../i18n/install'
import './style.css'
import {
  announce,
  applyPreferences,
  loadPreferences,
  savePreferences,
  Speaker,
  type Preferences,
  type ReadingMode,
  type TextSize,
} from './a11y'
import { detectArchetype, type Archetype } from './archetype'
import { normalize, type Product } from './model'
import { LEVELS, type Level } from './profile'
import { buildGuide } from './sizing'
import { renderProduct, speechText, type ViewState } from './render'
import { IS_EN, t, tr } from '../i18n'

interface CatalogEntry {
  key: string
  label: string
  file: string
}

/** Pour ajouter un produit : déposer son JSON et ajouter une ligne ici. */
const FULL_CATALOG: (CatalogEntry & { frenchOnly?: boolean })[] = [
  { key: 'volta', label: 'VOLTA V1', file: 'volta.json' },
  { key: 'aether', label: 'AETHER R2', file: 'aether.json' },
  { key: 'kubik', label: 'KUBIK ONE', file: 'kubik.json' },
  // Données d'origine de Decathlon France, pas encore traduites : elles ne
  // s'affichent que dans le musée français.
  { key: 'chaussettes', label: 'Chaussettes RS 100', file: 'chaussettes.json', frenchOnly: true },
  { key: 'velo', label: 'Gravel GRVL AF', file: 'velo.json', frenchOnly: true },
]

const CATALOG: CatalogEntry[] = FULL_CATALOG.filter((entry) => !(IS_EN && entry.frenchOnly === true))

const cache = new Map<string, Product>()

let preferences: Preferences = loadPreferences()
let level: Level = 'intermediaire'
/** ?produit=volta : la salle Décathlon ouvre directement la bonne fiche. */
function keyFromUrl(): string {
  const asked = new URLSearchParams(window.location.search).get('produit')
  if (asked === null) return ''
  return CATALOG.some((entry) => entry.key === asked) ? asked : ''
}

let currentKey: string = keyFromUrl() || (CATALOG[0]?.key ?? '')
let sizingValue = 0
const speaker = new Speaker()

function must<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector)
  if (element === null) throw new Error(`Élément introuvable : ${selector}`)
  return element
}

async function loadProduct(entry: CatalogEntry): Promise<Product> {
  const cached = cache.get(entry.key)
  if (cached !== undefined) return cached

  const response = await fetch(`${import.meta.env.BASE_URL}decathlon/${entry.file}`)
  if (!response.ok) {
    throw new Error(`Chargement impossible (${response.status}) pour ${entry.label}`)
  }

  const product = normalize(await response.json())
  cache.set(entry.key, product)
  return product
}

function buildState(product: Product): ViewState {
  const archetype: Archetype = detectArchetype(product)
  return { product, archetype, level, sizingValue }
}

function renderSwitcher(): void {
  const nav = must<HTMLElement>('[data-role="switcher"]')
  nav.innerHTML = CATALOG.map(
    (entry) => `<button type="button"
      aria-pressed="${entry.key === currentKey}"
      data-product="${entry.key}">${entry.label}</button>`,
  ).join('')
}

function renderLevels(): void {
  const group = must<HTMLElement>('[data-role="levels"]')
  group.innerHTML = LEVELS.map(
    (item) => `<button type="button" data-level="${item.id}"
      aria-pressed="${item.id === level}"
      title="${item.hint}">${item.label}</button>`,
  ).join('')
}

function paint(product: Product): void {
  const state = buildState(product)
  const main = must<HTMLElement>('#fiche')
  main.dataset.archetype = state.archetype.id
  document.documentElement.dataset.archetype = state.archetype.id
  document.documentElement.dataset.family = state.archetype.family
  main.innerHTML = renderProduct(state)
  must<HTMLElement>('[data-role="archetype"]').textContent = state.archetype.label
  must<HTMLElement>('[data-role="archetype-note"]').textContent = state.archetype.tagline
  document.title = `${t(product.name)} — Smart description`
}

async function show(key: string, options: { focus?: boolean } = {}): Promise<void> {
  const entry = CATALOG.find((item) => item.key === key)
  if (entry === undefined) return

  currentKey = key
  renderSwitcher()

  const status = must<HTMLElement>('[data-role="status"]')
  status.textContent = 'Chargement…'

  try {
    const product = await loadProduct(entry)
    sizingValue = buildGuide(product).start
    paint(product)
    status.textContent = ''
    announce(tr(`Fiche ${product.name} affichée.`, `${t(product.name)} page shown.`))
    if (options.focus === true) {
      must<HTMLElement>('#titre-produit').focus()
    }
  } catch (error) {
    status.textContent =
      error instanceof Error ? error.message : 'Une erreur est survenue au chargement.'
  }
}

function repaint(): void {
  const product = cache.get(currentKey)
  if (product !== undefined) paint(product)
}

function setPreference<K extends keyof Preferences>(key: K, value: Preferences[K]): void {
  preferences = { ...preferences, [key]: value }
  applyPreferences(preferences)
  savePreferences(preferences)
  syncToolbar()
}

function syncToolbar(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-reading]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.reading === preferences.reading))
  })
  document.querySelectorAll<HTMLButtonElement>('[data-text-size]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.textSize === preferences.textSize))
  })
  const spacing = document.querySelector<HTMLButtonElement>('[data-action="spacing"]')
  spacing?.setAttribute('aria-pressed', String(preferences.spacing))
}

function stopSpeech(): void {
  speaker.stop()
  const button = document.querySelector<HTMLButtonElement>('[data-action="audio"]')
  if (button !== null) {
    button.setAttribute('aria-pressed', 'false')
    button.textContent = '▶ Écouter la fiche'
  }
}

function toggleSpeech(): void {
  const button = must<HTMLButtonElement>('[data-action="audio"]')
  if (speaker.speaking) {
    stopSpeech()
    return
  }

  const product = cache.get(currentKey)
  if (product === undefined) return

  const started = speaker.speak(speechText(buildState(product)), stopSpeech)
  if (started) {
    button.setAttribute('aria-pressed', 'true')
    button.textContent = '■ Arrêter la lecture'
  }
}

function wireEvents(): void {
  document.addEventListener('click', (event) => {
    const target = event.target
    if (!(target instanceof HTMLElement)) return

    const productButton = target.closest<HTMLElement>('[data-product]')
    if (productButton?.dataset.product !== undefined) {
      void show(productButton.dataset.product, { focus: true })
      return
    }

    const levelButton = target.closest<HTMLElement>('[data-level]')
    if (levelButton?.dataset.level !== undefined) {
      level = levelButton.dataset.level as Level
      renderLevels()
      repaint()
      announce(tr(`Niveau de lecture : ${levelButton.textContent ?? ''}.`, `Reading level: ${levelButton.textContent ?? ''}.`))
      return
    }

    const reading = target.closest<HTMLElement>('[data-reading]')
    if (reading?.dataset.reading !== undefined) {
      setPreference('reading', reading.dataset.reading as ReadingMode)
      return
    }

    const textSize = target.closest<HTMLElement>('[data-text-size]')
    if (textSize?.dataset.textSize !== undefined) {
      setPreference('textSize', textSize.dataset.textSize as TextSize)
      return
    }

    const action = target.closest<HTMLElement>('[data-action]')?.dataset.action
    if (action === 'spacing') {
      setPreference('spacing', !preferences.spacing)
    } else if (action === 'audio') {
      toggleSpeech()
    } else if (action === 'panier') {
      announce(t('Démonstration : le panier n’est pas connecté.'))
      must<HTMLElement>('[data-role="status"]').textContent =
        'Démonstration : le panier n’est pas connecté.'
    }
  })

  document.addEventListener('input', (event) => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || target.dataset.action !== 'sizing') return
    sizingValue = Number.parseInt(target.value, 10)
    repaint()
    document.getElementById('sizing-input')?.focus()
  })

  // Navigation clavier entre les produits, comme un vrai jeu d'onglets.
  document.addEventListener('keydown', (event) => {
    const target = event.target
    if (!(target instanceof HTMLElement) || target.dataset.product === undefined) return
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return

    event.preventDefault()
    const index = CATALOG.findIndex((entry) => entry.key === currentKey)
    const delta = event.key === 'ArrowRight' ? 1 : -1
    const next = CATALOG[(index + delta + CATALOG.length) % CATALOG.length]
    if (next !== undefined) {
      void show(next.key).then(() => {
        document.querySelector<HTMLButtonElement>(`[data-product="${next.key}"]`)?.focus()
      })
    }
  })

  window.addEventListener('beforeunload', () => speaker.stop())
}

function start(): void {
  // Mode encastré : la fiche est affichée dans l'écran du téléphone, la place
  // est comptée, on resserre la mise en page et on retire le pied de page.
  if (new URLSearchParams(window.location.search).get('embed') === '1') {
    document.documentElement.dataset.embed = '1'
    // Produit déjà choisi dans l'app : le sélecteur ferait doublon avec elle.
    if (keyFromUrl() !== '') document.documentElement.dataset.embedSingle = '1'
  }

  applyPreferences(preferences)
  renderLevels()
  syncToolbar()
  wireEvents()

  if (!speaker.available) {
    const button = document.querySelector<HTMLButtonElement>('[data-action="audio"]')
    if (button !== null) {
      button.disabled = true
      button.title = 'Synthèse vocale indisponible dans ce navigateur'
    }
  }

  void show(currentKey)
}

start()
