/**
 * Normalisation des fiches produit Decathlon.
 *
 * Les deux JSON fournis partagent le même schéma mais pas les mêmes champs
 * remplis : une chaussette n'a ni notice ni restriction d'usage, un vélo n'a
 * pas d'impact climatique renseigné. On en extrait un modèle commun, tolérant
 * aux champs absents, pour que n'importe quel autre produit Decathlon puisse
 * être ajouté sans toucher au reste du code.
 */

export interface Benefit {
  label: string
  value: string
}

export interface Functionality {
  title: string
  value: string
}

export interface Spec {
  label: string
  value: string
}

export interface Variant {
  id: string
  label: string
  colorLabel: string
  colorHexa: string
  images: string[]
  composition: string
  sparePartsUrl: string
  url: string
}

export interface Offer {
  size: string
  price: number
  available: boolean
  itemQuantity: number
  pricePerUnit: number
}

export interface Co2 {
  total: number
  use: number
  transport: number
  endOfLife: number
}

export interface Product {
  id: string
  name: string
  brand: string
  nature: string
  catchline: string
  descriptionHtml: string
  designedFor: string
  benefits: Benefit[]
  functionalities: Functionality[]
  specs: Spec[]
  variants: Variant[]
  offers: Offer[]
  rating: { score: number; count: number } | null
  guarantee: string
  careSymbols: string[]
  careInstructions: string[]
  maintenance: string
  storage: string
  usageRestriction: string
  noticeUrl: string
  productUrl: string
  sports: string[]
  disciplines: string[]
  co2: Co2 | null
  labTests: string
  /** Mention d'exposition pour les concepts présentés au musée. */
  exhibit: string
}

const SHOP = 'https://www.decathlon.fr/'

function str(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function num(value: unknown): number {
  const parsed = typeof value === 'number' ? value : Number.parseFloat(str(value))
  return Number.isFinite(parsed) ? parsed : 0
}

function arr(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function obj(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

function absolute(path: string): string {
  if (path === '') return ''
  return path.startsWith('http') ? path : SHOP + path
}

function imagesOf(model: Record<string, unknown>): string[] {
  const product = arr(obj(obj(obj(model.medias).images).product ?? []))
  return product.map((entry) => str(obj(entry).url)).filter((url) => url !== '')
}

function variantsOf(raw: Record<string, unknown>): Variant[] {
  return arr(raw.models).map((item, index) => {
    const model = obj(item)
    const color = obj(arr(model.colors)[0])
    return {
      id: str(model.modelId) || `model-${index}`,
      label: str(model.webLabel),
      colorLabel: str(color.colorLabel),
      colorHexa: str(color.colorHexa) || '#cccccc',
      images: imagesOf(model),
      composition: str(model.composition),
      sparePartsUrl: absolute(str(model.sparePartsUrl)),
      url: absolute(str(model.url)),
    }
  })
}

/** Offres du premier modèle réellement proposé : tailles, prix, disponibilité. */
function offersOf(raw: Record<string, unknown>): Offer[] {
  const models = arr(raw.models).map(obj)
  const withSkus = models.find((model) => arr(model.skus).length > 0) ?? {}

  return arr(withSkus.skus).map((item) => {
    const sku = obj(item)
    const quantity = Math.max(1, num(sku.itemQuantity))
    const price = num(sku.price)
    return {
      size: str(sku.size) || str(sku.sizeValueLabel),
      price,
      available: sku.availability === true || sku.onlineAvailability === true,
      itemQuantity: quantity,
      pricePerUnit: num(sku.pricePerUnit) || price / quantity,
    }
  })
}

function specsOf(raw: Record<string, unknown>): Spec[] {
  const seen = new Set<string>()
  const specs: Spec[] = []

  for (const item of arr(raw.structurationValues)) {
    const entry = obj(item)
    const label = str(entry.structurationTypeLabel)
    const value = str(entry.structurationValueLabel)
    if (label === '' || value === '') continue

    const key = `${label}|${value}`
    if (seen.has(key)) continue
    seen.add(key)
    specs.push({ label, value })
  }

  return specs
}

/** Plusieurs valeurs pour une même caractéristique sont regroupées. */
export function groupSpecs(specs: Spec[]): Spec[] {
  const grouped = new Map<string, string[]>()
  for (const spec of specs) {
    const values = grouped.get(spec.label) ?? []
    values.push(spec.value)
    grouped.set(spec.label, values)
  }
  return [...grouped].map(([label, values]) => ({ label, value: values.join(', ') }))
}

function co2Of(raw: Record<string, unknown>): Co2 | null {
  const source = obj(raw.climateImpactKgCO2e)
  const total = num(source.total)
  if (total <= 0) return null
  return {
    total,
    use: num(source.use),
    transport: num(source.transport),
    endOfLife: num(source.endOfLife),
  }
}

export function normalize(input: unknown): Product {
  const raw = obj(input)
  const reviews = obj(raw.reviews)
  const score = num(reviews.notation)
  const count = num(reviews.count)

  return {
    id: str(raw.supermodelId),
    name: str(raw.webLabel),
    brand: str(raw.brandLabel),
    nature: str(raw.natureLabel),
    catchline: str(raw.catchline),
    descriptionHtml: str(raw.description),
    designedFor: str(raw.designedFor),
    benefits: arr(raw.productBenefits)
      .map(obj)
      .map((entry) => ({
        label: str(entry.productBenefitLabel),
        value: str(entry.productBenefitValue),
      }))
      .filter((benefit) => benefit.label !== ''),
    functionalities: arr(raw.functionalities)
      .map(obj)
      .map((entry) => ({
        title: str(entry.functionalityTitle),
        value: str(entry.functionalityValue),
      }))
      .filter((functionality) => functionality.title !== ''),
    specs: specsOf(raw),
    variants: variantsOf(raw),
    offers: offersOf(raw),
    rating: score > 0 ? { score, count } : null,
    guarantee: str(raw.guarantee),
    careSymbols: arr(raw.careSymbols)
      .map((item) => str(obj(item).careSymbolLabel))
      .filter((label) => label !== ''),
    careInstructions: arr(raw.careInstructions)
      .map((item) => str(obj(item).name))
      .filter((name) => name !== ''),
    maintenance: str(raw.maintenanceAdv),
    storage: str(raw.storageAdv),
    usageRestriction: str(raw.usageRestriction),
    noticeUrl: str(raw.notice),
    productUrl: absolute(str(raw.url)),
    sports: arr(raw.sports)
      .map((item) => str(obj(item).sportLabel))
      .filter((label) => label !== ''),
    disciplines: arr(raw.sportDisciplines)
      .map((item) => str(obj(item).name))
      .filter((name) => name !== ''),
    co2: co2Of(raw),
    labTests: str(raw.labTests),
    exhibit: str(raw.museumExhibit),
  }
}
