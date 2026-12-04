import type { Offer, Product } from './model'
import { t, tr } from '../i18n'

/**
 * Niveau 2 — guide des tailles intelligent.
 *
 * La question posée change avec le produit, parce que la donnée change :
 * des tailles « 35/38 » se choisissent à la pointure, des tailles « XS…XXL »
 * de cadre se choisissent à la stature. Le type de guide est déduit du format
 * des tailles présentes dans le JSON, pas du nom du produit.
 */

export type SizingKind = 'pointure' | 'stature' | 'couchage' | 'aucun'

export interface SizingGuide {
  kind: SizingKind
  question: string
  unit: string
  min: number
  max: number
  step: number
  /** Valeur de départ du curseur. */
  start: number
  note: string
}

interface Range {
  size: string
  from: number
  to: number
}

/** Tailles de cadre route/gravel, en centimètres de stature. Valeurs indicatives. */
const FRAME_HEIGHTS: Record<string, [number, number]> = {
  XXS: [150, 158],
  XS: [158, 166],
  S: [166, 172],
  M: [172, 178],
  L: [178, 184],
  XL: [184, 190],
  XXL: [190, 198],
}

function parsePointure(size: string): Range | null {
  const match = size.match(/^(\d{2})\s*\/\s*(\d{2})$/)
  if (match === null) return null
  const from = Number.parseInt(match[1] ?? '', 10)
  const to = Number.parseInt(match[2] ?? '', 10)
  if (!Number.isFinite(from) || !Number.isFinite(to)) return null
  return { size, from, to }
}

function parseStature(size: string): Range | null {
  const bounds = FRAME_HEIGHTS[size.toUpperCase().trim()]
  if (bounds === undefined) return null
  return { size, from: bounds[0], to: bounds[1] }
}

/** « 4 personnes » : la taille se choisit au nombre de dormeurs. */
function parseCouchage(size: string): Range | null {
  const match = size.match(/^(\d+)\s*personnes?$/i)
  if (match === null) return null
  const count = Number.parseInt(match[1] ?? '', 10)
  if (!Number.isFinite(count)) return null
  return { size, from: count, to: count }
}

function rangesOf(offers: Offer[]): { kind: SizingKind; ranges: Range[] } {
  const couchages = offers
    .map((offer) => parseCouchage(offer.size))
    .filter((range): range is Range => range !== null)
  if (couchages.length > 0) return { kind: 'couchage', ranges: couchages }

  const pointures = offers
    .map((offer) => parsePointure(offer.size))
    .filter((range): range is Range => range !== null)
  if (pointures.length > 0) return { kind: 'pointure', ranges: pointures }

  const statures = offers
    .map((offer) => parseStature(offer.size))
    .filter((range): range is Range => range !== null)
  if (statures.length > 0) return { kind: 'stature', ranges: statures }

  return { kind: 'aucun', ranges: [] }
}

export function buildGuide(product: Product): SizingGuide {
  const { kind, ranges } = rangesOf(product.offers)

  if (kind === 'pointure') {
    const min = Math.min(...ranges.map((range) => range.from))
    const max = Math.max(...ranges.map((range) => range.to))
    return {
      kind,
      question: 'Quelle est votre pointure ?',
      unit: '',
      min,
      max,
      step: 1,
      start: Math.round((min + max) / 2),
      note: 'La taille indiquée couvre plusieurs pointures : prenez celle qui contient la vôtre.',
    }
  }

  if (kind === 'couchage') {
    const min = Math.min(...ranges.map((range) => range.from))
    const max = Math.max(...ranges.map((range) => range.to))
    return {
      kind,
      question: 'Vous dormez à combien ?',
      unit: tr(' pers.', ' ppl'),
      min: 1,
      max,
      step: 1,
      start: Math.min(2, max),
      note: 'Le couchage annoncé suppose des adultes allongés côte à côte. Pour du long séjour, comptez une place de plus que le nombre de dormeurs.',
    }
  }

  if (kind === 'stature') {
    const min = Math.min(...ranges.map((range) => range.from))
    const max = Math.max(...ranges.map((range) => range.to))
    return {
      kind,
      question: 'Combien mesurez-vous ?',
      unit: ' cm',
      min,
      max,
      step: 1,
      start: 175,
      note: 'Repère indicatif. À cheval entre deux tailles, la plus petite donne un vélo plus nerveux, la plus grande un vélo plus confortable sur la durée.',
    }
  }

  return {
    kind,
    question: '',
    unit: '',
    min: 0,
    max: 0,
    step: 1,
    start: 0,
    note: '',
  }
}

export interface SizingAnswer {
  size: string
  offer: Offer | null
  message: string
}

/** Taille conseillée pour une mesure donnée. */
export function recommend(product: Product, value: number): SizingAnswer {
  const { kind, ranges } = rangesOf(product.offers)
  if (kind === 'aucun' || ranges.length === 0) {
    return { size: '', offer: null, message: '' }
  }

  const sorted = [...ranges].sort((left, right) => left.from - right.from)
  // Pour un couchage, la bonne taille est la première qui accueille tout le monde.
  const exact =
    kind === 'couchage'
      ? sorted.find((range) => range.to >= value)
      : sorted.find((range) => value >= range.from && value <= range.to)
  const chosen = exact ?? (value < (sorted[0]?.from ?? 0) ? sorted[0] : sorted[sorted.length - 1])
  if (chosen === undefined) return { size: '', offer: null, message: '' }

  const offer = product.offers.find((item) => item.size === chosen.size) ?? null
  const unit = kind === 'stature' ? ' cm' : kind === 'couchage' ? tr(' personnes', ' people') : ''
  const size = t(chosen.size)

  let message: string
  if (exact === undefined) {
    message = tr(
      `${value}${unit} sort de la grille proposée : la taille ${size} est la plus proche.`,
      `${value}${unit} is outside the size chart: size ${size} is the closest.`,
    )
  } else if (kind === 'couchage') {
    message = tr(`À ${value}, la version ${size} est la plus juste.`, `For ${value}, the ${size} version is the best fit.`)
  } else if (kind === 'stature') {
    message = tr(
      `Pour ${value} cm, la taille ${size} (${chosen.from}–${chosen.to} cm) est la plus cohérente.`,
      `At ${value} cm, size ${size} (${chosen.from}–${chosen.to} cm) is the best match.`,
    )
  } else {
    message = tr(`La pointure ${value} entre dans la taille ${size}.`, `Shoe size ${value} fits size ${size}.`)
  }

  if (offer !== null && !offer.available) {
    message += tr(
      ' Attention, cette taille est indisponible en ligne pour le moment.',
      ' Note: this size is currently unavailable online.',
    )
  }

  return { size: chosen.size, offer, message }
}
