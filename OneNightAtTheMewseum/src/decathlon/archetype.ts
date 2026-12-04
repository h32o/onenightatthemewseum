import type { Product } from './model'
import { tr } from '../i18n'

/**
 * Moteur d'archétype : c'est lui qui rend la fiche « caméléon ».
 *
 * Rien n'est codé en dur par produit. On lit dans les données une série de
 * signaux (prix, densité technique, présence d'une notice, d'une restriction
 * d'usage, de pièces détachées, vente par lot…), on en tire un score de
 * technicité, et ce score décide de la mise en page, du ton et des sections
 * affichées. Ajouter une tente ou une paire de chaussures de moto au dossier
 * `public/decathlon/` suffit : la page se réorganise toute seule.
 */

export type ArchetypeId = 'essentiel' | 'technique'

/**
 * Famille d'usage : un objet porté, piloté ou habité ne se choisit pas de la
 * même façon. Elle est déduite des données, pas du nom du produit.
 */
export type Family = 'porte' | 'pilote' | 'habite' | 'standard'

export interface Signal {
  label: string
  detail: string
  weight: number
  /** Contribution réellement retenue, entre 0 et weight. */
  score: number
}

export interface SectionPlan {
  id: string
  title: string
  /** Plus la valeur est basse, plus la section est haute dans la page. */
  order: number
}

export interface Archetype {
  id: ArchetypeId
  family: Family
  familyLabel: string
  label: string
  tagline: string
  /** Score de technicité, de 0 (produit du quotidien) à 1 (équipement engageant). */
  technicity: number
  signals: Signal[]
  sections: SectionPlan[]
  /** Vocabulaire employé dans l'interface. */
  words: {
    cta: string
    sizeTitle: string
    sizeHelp: string
    specTitle: string
    highlightTitle: string
  }
}

/** Les tailles et les caractéristiques trahissent l'usage réel du produit. */
export function detectFamily(product: Product): Family {
  const sizes = product.offers.map((offer) => offer.size).join(' ')
  const labels = product.specs.map((spec) => spec.label).join(' ').toLowerCase()

  if (/personnes?/i.test(sizes) || /couchage|surface déployée|hauteur sous toiture/.test(labels)) {
    return 'habite'
  }
  if (/^\s*\d{2}\s*$/.test(product.offers[0]?.size ?? '') || /pointure/.test(labels)) {
    return 'porte'
  }
  if (/altitude de vol|vitesse maximale|nombre de rotors|empattement/.test(labels)) {
    return 'pilote'
  }
  return 'standard'
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

/** Prix le plus représentatif du produit. */
export function basePrice(product: Product): number {
  const prices = product.offers.map((offer) => offer.price).filter((price) => price > 0)
  if (prices.length === 0) return 0
  return Math.min(...prices)
}

export function lotSize(product: Product): number {
  const quantities = product.offers.map((offer) => offer.itemQuantity)
  return quantities.length > 0 ? Math.max(...quantities) : 1
}

export function hasLifetimeGuarantee(product: Product): boolean {
  return /à vie/i.test(product.guarantee)
}

function collectSignals(product: Product): Signal[] {
  const price = basePrice(product)
  const specCount = product.specs.length
  const functionalityCount = product.functionalities.length
  const repairable = product.variants.some((variant) => variant.sparePartsUrl !== '')

  return [
    {
      label: 'Prix',
      detail: price > 0 ? `${price.toFixed(2)} €` : 'non communiqué',
      weight: 0.3,
      score: clamp01(Math.log10(Math.max(1, price)) / 3) * 0.3,
    },
    {
      label: 'Densité technique',
      detail: tr(
        `${specCount} caractéristique${specCount > 1 ? 's' : ''}`,
        `${specCount} feature${specCount > 1 ? 's' : ''}`,
      ),
      weight: 0.18,
      score: clamp01(specCount / 20) * 0.18,
    },
    {
      label: 'Discours produit',
      detail: tr(
        `${functionalityCount} bloc${functionalityCount > 1 ? 's' : ''} de contenu`,
        `${functionalityCount} content block${functionalityCount > 1 ? 's' : ''}`,
      ),
      weight: 0.18,
      score: clamp01(functionalityCount / 10) * 0.18,
    },
    {
      label: 'Notice d’utilisation',
      detail: product.noticeUrl !== '' ? 'fournie' : 'aucune',
      weight: 0.12,
      score: product.noticeUrl !== '' ? 0.12 : 0,
    },
    {
      label: 'Restriction d’usage',
      detail: product.usageRestriction !== '' ? 'déclarée' : 'aucune',
      weight: 0.1,
      score: product.usageRestriction !== '' ? 0.1 : 0,
    },
    {
      label: 'Pièces détachées',
      detail: repairable ? 'référencées' : 'non référencées',
      weight: 0.07,
      score: repairable ? 0.07 : 0,
    },
    {
      label: 'Garantie',
      detail: hasLifetimeGuarantee(product)
        ? 'garantie à vie sur une partie'
        : tr(
            `${(product.guarantee.split('\n')[0] ?? '').trim() || '—'} an(s)`,
            `${(product.guarantee.split('\n')[0] ?? '').trim() || '—'} year(s)`,
          ),
      weight: 0.05,
      score: hasLifetimeGuarantee(product) ? 0.05 : 0,
    },
  ]
}

const FAMILY_SECTIONS: Record<Family, [string, string][]> = {
  porte: [
    ['atouts', 'Ce que ça change au pied'],
    ['tailles', 'Votre pointure'],
    ['specs', 'Fiche technique'],
    ['composants', 'Conception'],
    ['securite', 'Sécurité et usage'],
    ['entretien', 'Entretien'],
    ['atelier', 'Garantie et seconde vie'],
    ['impact', 'Impact climat'],
    ['accessoires', 'Compléter l’équipement'],
  ],
  pilote: [
    ['specs', 'Fiche technique'],
    ['atouts', 'Points clés'],
    ['tailles', 'Géométrie et taille'],
    ['composants', 'Conception et composants'],
    ['atelier', 'Atelier, garantie et seconde vie'],
    ['securite', 'Sécurité et usage'],
    ['accessoires', 'Compléter l’équipement'],
  ],
  habite: [
    ['atouts', 'Ce que l’abri vous donne'],
    ['composants', 'Du cube à la maison'],
    ['tailles', 'Combien de couchages'],
    ['specs', 'Fiche technique'],
    ['securite', 'Implantation et limites'],
    ['entretien', 'Entretien de la toile'],
    ['atelier', 'Garantie et seconde vie'],
    ['impact', 'Impact climat'],
    ['accessoires', 'Compléter le bivouac'],
  ],
  standard: [],
}

function sectionsFor(id: ArchetypeId, product: Product, family: Family): SectionPlan[] {
  const planned = FAMILY_SECTIONS[family]
  if (planned.length > 0) {
    return planned
      .map(([sectionId, title], index) => ({ id: sectionId, title, order: index }))
      .filter((section) => hasContent(product, section.id))
  }

  const sections: SectionPlan[] = []
  const add = (sectionId: string, title: string, order: number, show = true): void => {
    if (show) sections.push({ id: sectionId, title, order })
  }

  if (id === 'essentiel') {
    add('lot', 'Le bon lot', 10, product.offers.length > 0)
    add('atouts', 'Ce qui change vraiment', 20, product.benefits.length > 0)
    add('tailles', 'Votre taille', 30, product.offers.length > 0)
    add('entretien', 'Entretien', 40, product.careSymbols.length + product.careInstructions.length > 0)
    add('impact', 'Impact climat', 50, product.co2 !== null)
    add('accessoires', 'Pour aller avec', 60, product.sports.length > 0)
    add('caracteristiques', 'En deux mots', 70, product.specs.length > 0)
  } else {
    add('specs', 'Fiche technique', 10, product.specs.length > 0)
    add('atouts', 'Points clés', 20, product.benefits.length > 0)
    add('tailles', 'Géométrie et taille', 30, product.offers.length > 0)
    add('composants', 'Conception et composants', 40, product.functionalities.length > 0)
    add('atelier', 'Atelier, garantie et seconde vie', 50)
    add('securite', 'Sécurité et usage', 60, product.usageRestriction !== '' || product.storage !== '')
    add('accessoires', 'Compléter l’équipement', 70, product.sports.length > 0)
  }

  return sections.sort((left, right) => left.order - right.order)
}

/** Une section vide n'a pas de raison d'apparaître. */
function hasContent(product: Product, sectionId: string): boolean {
  switch (sectionId) {
    case 'atouts':
      return product.benefits.length > 0
    case 'tailles':
      return product.offers.length > 0
    case 'specs':
    case 'caracteristiques':
      return product.specs.length > 0
    case 'composants':
      return product.functionalities.length > 0
    case 'entretien':
      return product.careInstructions.length + product.careSymbols.length > 0
    case 'impact':
      return product.co2 !== null
    case 'securite':
      return product.usageRestriction !== '' || product.storage !== '' || product.maintenance !== ''
    case 'accessoires':
      return product.sports.length > 0
    case 'lot':
      return product.offers.length > 0
    default:
      return true
  }
}

const FAMILY_LABELS: Record<Family, string> = {
  porte: 'Équipement porté',
  pilote: 'Engin piloté',
  habite: 'Abri habité',
  standard: '',
}

export function detectArchetype(product: Product): Archetype {
  const signals = collectSignals(product)
  const technicity = clamp01(signals.reduce((total, signal) => total + signal.score, 0))
  const id: ArchetypeId = technicity >= 0.45 ? 'technique' : 'essentiel'
  const family = detectFamily(product)

  const words =
    family === 'habite'
      ? {
          cta: 'Réserver un KUBIK ONE',
          sizeTitle: 'Combien de couchages ?',
          sizeHelp: 'La taille se choisit au nombre de dormeurs, pas à la surface.',
          specTitle: 'Fiche technique',
          highlightTitle: 'Ce que l’abri vous donne',
        }
      : family === 'porte' && id === 'technique'
      ? {
          cta: 'Choisir ma pointure',
          sizeTitle: 'Votre pointure',
          sizeHelp: 'Pointure habituelle : la coque ne se détend pas à l’usage.',
          specTitle: 'Fiche technique',
          highlightTitle: 'Ce que ça change au pied',
        }
      : id === 'technique'
      ? {
          cta: 'Configurer et ajouter au panier',
          sizeTitle: 'Trouver sa taille de cadre',
          sizeHelp: 'La taille se choisit à la stature, pas à la pointure.',
          specTitle: 'Fiche technique',
          highlightTitle: 'Ce que vaut cette machine',
        }
      : {
          cta: 'Ajouter au panier',
          sizeTitle: 'Choisir sa taille',
          sizeHelp: 'On part de votre pointure habituelle.',
          specTitle: 'En deux mots',
          highlightTitle: 'Ce qui change vraiment',
        }

  return {
    id,
    family,
    familyLabel: FAMILY_LABELS[family],
    label:
      FAMILY_LABELS[family] !== ''
        ? FAMILY_LABELS[family]
        : id === 'technique'
          ? 'Équipement technique'
          : 'Essentiel du quotidien',
    tagline:
      family === 'habite'
        ? 'Dépliage, surface habitable, autonomie : la fiche suit l’ordre d’un emménagement.'
        : family === 'porte' && id === 'technique'
          ? 'Un équipement qui se porte : le confort et la pointure passent avant les chiffres.'
          : id === 'technique'
            ? 'Fiche détaillée, données d’ingénierie et services atelier.'
            : 'Lecture rapide, choix du lot et de la taille en quelques secondes.',
    technicity,
    signals,
    sections: sectionsFor(id, product, family),
    words,
  }
}
