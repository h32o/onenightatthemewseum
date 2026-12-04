import { suggestionsFor, searchUrl } from './accessories'
import { basePrice, hasLifetimeGuarantee, lotSize, type Archetype } from './archetype'
import type { Product } from './model'
import { contentBudget, levelIntro, rankBenefits, readableSpecs, type Level } from './profile'
import { buildGuide, recommend } from './sizing'
import { LANG, t, tr } from '../i18n'

const LOCALE = LANG === 'en' ? 'en-GB' : 'fr-FR'

/** Échappement systématique : les textes viennent d'un flux externe. */
export function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * La description du flux contient du HTML. On n'injecte que des balises de
 * mise en forme connues, le reste est réduit à son texte.
 */
export function safeHtml(html: string): string {
  const allowed = new Set(['P', 'BR', 'UL', 'OL', 'LI', 'STRONG', 'B', 'EM', 'I'])
  const parsed = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html')
  const container = parsed.body.firstElementChild
  if (container === null) return ''

  const walk = (node: Element): void => {
    for (const child of Array.from(node.children)) {
      walk(child)
      if (!allowed.has(child.tagName)) {
        child.replaceWith(...Array.from(child.childNodes))
      } else {
        for (const attribute of Array.from(child.attributes)) {
          child.removeAttribute(attribute.name)
        }
      }
    }
  }

  walk(container)
  return container.innerHTML
}

function euro(value: number): string {
  return value.toLocaleString(LOCALE, { style: 'currency', currency: 'EUR' })
}

function stars(score: number): string {
  const full = Math.round(score)
  return '★★★★★'.slice(0, full) + '☆☆☆☆☆'.slice(0, 5 - full)
}

export interface ViewState {
  product: Product
  archetype: Archetype
  level: Level
  sizingValue: number
}

function renderGallery(product: Product): string {
  const images = product.variants.find((variant) => variant.images.length > 0)?.images ?? []
  if (images.length === 0) {
    return '<div class="gallery gallery--empty" role="img" aria-label="Aucun visuel disponible"></div>'
  }

  const [first, ...rest] = images
  const thumbs = rest
    .slice(0, 4)
    .map(
      (url, index) =>
        `<img src="${esc(url)}" alt="${esc(t(product.name))}, ${tr('vue', 'view')} ${index + 2}" loading="lazy" decoding="async">`,
    )
    .join('')

  return `<div class="gallery">
    <img class="gallery__main" src="${esc(first ?? '')}" alt="${esc(t(product.name))}" decoding="async">
    <div class="gallery__thumbs">${thumbs}</div>
  </div>`
}

function renderHero(state: ViewState): string {
  const { product, archetype } = state
  const price = basePrice(product)
  const lot = lotSize(product)
  const unit = product.offers[0]?.pricePerUnit ?? 0

  const rating =
    product.rating === null
      ? ''
      : `<p class="rating"><span aria-hidden="true">${stars(product.rating.score)}</span>
         <strong>${product.rating.score.toFixed(2)}</strong> ${tr('sur 5', 'out of 5')}
         <span class="muted">(${product.rating.count.toLocaleString(LOCALE)} ${tr('avis', 'reviews')})</span></p>`

  const priceBlock =
    price <= 0
      ? ''
      : `<p class="price"><span class="price__value">${euro(price)}</span>
         ${lot > 1 ? `<span class="price__unit">${tr(`soit ${euro(unit)} la paire, lot de ${lot}`, `that is ${euro(unit)} per pair, pack of ${lot}`)}</span>` : ''}</p>`

  return `<section class="hero" aria-labelledby="titre-produit">
    ${renderGallery(product)}
    <div class="hero__body">
      ${product.exhibit === '' ? '' : `<p class="exhibit">${esc(product.exhibit)}</p>`}
      <p class="eyebrow">${esc(product.brand)} · ${esc(t(product.nature))}</p>
      <h1 id="titre-produit">${esc(product.name)}</h1>
      ${rating}
      <p class="catchline">${esc(product.catchline)}</p>
      ${priceBlock}
      <p class="level-intro" data-role="level-intro">${esc(levelIntro(product, state.level))}</p>
      <div class="hero__actions">
        <button type="button" class="btn btn--primary" data-action="panier">${esc(archetype.words.cta)}</button>
        <a class="btn btn--ghost" href="${esc(product.productUrl)}" rel="noopener noreferrer" target="_blank">Voir la fiche Decathlon</a>
      </div>
    </div>
  </section>`
}

/** Panneau pédagogique : pourquoi la page ne ressemble pas à la précédente. */
function renderWhy(archetype: Archetype): string {
  const rows = archetype.signals
    .map(
      (signal) => `<tr>
        <th scope="row">${esc(signal.label)}</th>
        <td>${esc(signal.detail)}</td>
        <td class="num">${Math.round((signal.score / signal.weight) * 100)} %</td>
      </tr>`,
    )
    .join('')

  const percent = Math.round(archetype.technicity * 100)

  return `<section class="why" aria-labelledby="titre-why">
    <h2 id="titre-why">Pourquoi cette page a cette tête</h2>
    <p>${tr(
      `Aucun gabarit n’est associé à un produit. La mise en page est déduite des données : ces signaux donnent un score de technicité de <strong>${percent} %</strong>, qui bascule la fiche en « ${esc(archetype.label)} ».`,
      `No template is tied to a product. The layout is derived from the data: these signals give a technicity score of <strong>${percent}%</strong>, which switches the page to “${esc(t(archetype.label))}”.`,
    )}</p>
    <div class="gauge" role="img" aria-label="${tr(`Score de technicité : ${percent} pour cent`, `Technicity score: ${percent} percent`)}">
      <div class="gauge__fill" style="width:${percent}%"></div>
    </div>
    <table class="why__table">
      <caption class="sr-only">Signaux lus dans la fiche produit</caption>
      <thead><tr><th scope="col">Signal</th><th scope="col">Valeur lue</th><th scope="col">Poids retenu</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </section>`
}

function renderBenefits(state: ViewState): string {
  const benefits = rankBenefits(state.product.benefits, state.level)
  if (benefits.length === 0) return ''

  const items = benefits
    .map(
      (benefit) => `<li>
        <h3>${esc(benefit.label)}</h3>
        <p>${esc(benefit.value)}</p>
      </li>`,
    )
    .join('')

  return `<ul class="cards">${items}</ul>`
}

function renderSpecs(state: ViewState): string {
  const specs = readableSpecs(state.product, state.level)
  if (specs.length === 0) return ''

  if (state.level === 'expert') {
    const rows = specs
      .map(
        (spec) =>
          `<tr><th scope="row">${esc(spec.label)}</th><td>${esc(spec.value)}</td></tr>`,
      )
      .join('')
    return `<table class="specs"><tbody>${rows}</tbody></table>`
  }

  const items = specs
    .map((spec) => {
      // Une explication qui ne fait que répéter la valeur n'apporte rien.
      const adds = spec.explanation.length > spec.value.length + 16
      return `<li>
        <p class="specs__label">${esc(spec.label)}</p>
        <p class="specs__value">${esc(spec.value)}</p>
        ${adds ? `<p class="specs__explain">${esc(spec.explanation)}</p>` : ''}
      </li>`
    })
    .join('')

  return `<ul class="specs specs--plain">${items}</ul>`
}

function renderLot(product: Product): string {
  const lot = lotSize(product)
  const unit = product.offers[0]?.pricePerUnit ?? 0
  const colors = product.variants
    .filter((variant) => variant.colorLabel !== '')
    .map(
      (variant) =>
        `<li><span class="swatch" style="background:${esc(variant.colorHexa)}" aria-hidden="true"></span>${esc(variant.colorLabel)}</li>`,
    )
    .join('')

  return `<div class="lot">
    <p class="lot__headline"><strong>${tr(`Lot de ${lot}`, `Pack of ${lot}`)}</strong> ${lot > 1 ? `— ${euro(unit)} ${tr('la paire', 'per pair')}` : ''}</p>
    <p>Un lot, une seule taille : inutile de vérifier paire par paire.</p>
    ${colors === '' ? '' : `<ul class="swatches">${colors}</ul>`}
  </div>`
}

function renderSizing(state: ViewState): string {
  const guide = buildGuide(state.product)
  if (guide.kind === 'aucun') return ''

  const answer = recommend(state.product, state.sizingValue)
  const options = state.product.offers
    .map(
      (offer) => `<li class="${offer.size === answer.size ? 'is-match' : ''}">
        <span class="size__name">${esc(offer.size)}</span>
        <span class="size__stock">${offer.available ? 'En stock' : 'Indisponible'}</span>
      </li>`,
    )
    .join('')

  return `<div class="sizing">
    <label class="sizing__label" for="sizing-input">${esc(guide.question)}</label>
    <div class="sizing__row">
      <input id="sizing-input" type="range" min="${guide.min}" max="${guide.max}" step="${guide.step}"
        value="${state.sizingValue}" data-action="sizing"
        aria-describedby="sizing-result">
      <output class="sizing__value" for="sizing-input">${state.sizingValue}${esc(guide.unit)}</output>
    </div>
    <p id="sizing-result" class="sizing__result" role="status">${esc(answer.message)}</p>
    <ul class="sizes">${options}</ul>
    <p class="muted">${esc(guide.note)}</p>
  </div>`
}

function renderFunctionalities(state: ViewState): string {
  const budget = contentBudget(state.level)
  const list = state.product.functionalities.slice(0, Number.isFinite(budget) ? budget : undefined)
  if (list.length === 0) return ''

  const items = list
    .map(
      (functionality) => `<details>
        <summary>${esc(functionality.title)}</summary>
        <p>${esc(functionality.value)}</p>
      </details>`,
    )
    .join('')

  const hidden = state.product.functionalities.length - list.length
  const note =
    hidden > 0
      ? `<p class="muted">${tr(`${hidden} autre(s) bloc(s) disponible(s) en profil « Je connais ».`, `${hidden} more section(s) available in the “Expert” profile.`)}</p>`
      : ''

  return `<div class="accordion">${items}${note}</div>`
}

function renderWorkshop(product: Product): string {
  const spareParts = product.variants.find((variant) => variant.sparePartsUrl !== '')?.sparePartsUrl ?? ''

  const blocks: string[] = []
  const [years, ...guaranteeRest] = product.guarantee.split('\n')
  const duration = /^\d+$/.test((years ?? '').trim())
    ? tr(
        `${(years ?? '').trim()} an${Number.parseInt(years ?? '0', 10) > 1 ? 's' : ''}`,
        `${(years ?? '').trim()} year${Number.parseInt(years ?? '0', 10) > 1 ? 's' : ''}`,
      )
    : (years ?? '')
  const guaranteeDetail = guaranteeRest.join(' ').trim()

  blocks.push(`<div class="tile">
    <h3>Garantie</h3>
    <p><strong>${esc(duration || t('Non précisée'))}</strong>${guaranteeDetail === '' ? '' : ` — ${esc(t(guaranteeDetail))}`}</p>
    ${hasLifetimeGuarantee(product) ? '<p class="badge">Garantie à vie incluse</p>' : ''}
  </div>`)

  if (spareParts !== '') {
    blocks.push(`<div class="tile">
      <h3>Pièces détachées</h3>
      <p>Le produit est référencé au catalogue pièces : on remplace la pièce usée, pas le produit.</p>
      <a class="btn btn--ghost" href="${esc(spareParts)}" rel="noopener noreferrer" target="_blank">Voir les pièces</a>
    </div>`)
  }

  if (product.noticeUrl !== '') {
    blocks.push(`<div class="tile">
      <h3>Notice</h3>
      <p>Montage, couples de serrage et entretien courant.</p>
      <a class="btn btn--ghost" href="${esc(product.noticeUrl)}" rel="noopener noreferrer" target="_blank">Ouvrir la notice (PDF)</a>
    </div>`)
  }

  if (product.labTests !== '') {
    blocks.push(`<div class="tile">
      <h3>Tests en laboratoire</h3>
      <p>${esc(t(product.labTests).slice(0, 320))}${t(product.labTests).length > 320 ? '…' : ''}</p>
    </div>`)
  }

  return `<div class="tiles">${blocks.join('')}</div>`
}

function renderSafety(product: Product): string {
  const blocks: string[] = []
  if (product.usageRestriction !== '') {
    blocks.push(`<p class="callout callout--warn"><strong>Limite d’usage.</strong> ${esc(product.usageRestriction)}</p>`)
  }
  if (product.storage !== '') {
    blocks.push(`<p class="callout"><strong>Stockage.</strong> ${esc(product.storage)}</p>`)
  }
  if (product.maintenance !== '') {
    blocks.push(`<p class="callout"><strong>Entretien.</strong> ${esc(product.maintenance)}</p>`)
  }
  return blocks.join('')
}

function renderCare(product: Product): string {
  const symbols = product.careSymbols
    .map((label) => `<li>${esc(label)}</li>`)
    .join('')
  const instructions = product.careInstructions
    .map((label) => `<li>${esc(label)}</li>`)
    .join('')

  return `<div class="care">
    ${instructions === '' ? '' : `<div><h3>À faire</h3><ul class="bullets">${instructions}</ul></div>`}
    ${symbols === '' ? '' : `<div><h3>Symboles d’entretien</h3><ul class="bullets">${symbols}</ul></div>`}
  </div>`
}

function renderImpact(product: Product): string {
  if (product.co2 === null) return ''
  const { total, use, transport, endOfLife } = product.co2
  const rows: [string, number][] = [
    ['Usage (lavages)', use],
    ['Transport', transport],
    ['Fin de vie', endOfLife],
  ]

  const bars = rows
    .map(([label, value]) => {
      const share = total > 0 ? Math.round((value / total) * 100) : 0
      return `<li>
        <p>${esc(label)} <span class="muted">${value.toFixed(2)} kg CO₂e</span></p>
        <div class="gauge gauge--thin"><div class="gauge__fill" style="width:${share}%"></div></div>
      </li>`
    })
    .join('')

  // Le commentaire suit le poste dominant, il n'est pas écrit d'avance.
  const [top] = [...rows].sort((left, right) => right[1] - left[1])
  const topLabel = top?.[0] ?? ''
  const advice =
    topLabel === 'Usage (lavages)'
      ? 'Le poste principal est l’usage : laver à basse température et sécher à l’air fait plus pour l’empreinte que le choix du modèle.'
      : topLabel === 'Transport'
        ? 'Le poste principal est le transport : un retrait en magasin pèse plus lourd dans le bilan que l’étiquette matière.'
        : topLabel === 'Fin de vie'
          ? 'Le poste principal est la fin de vie : faire réparer plutôt que remplacer change réellement le total.'
          : 'La fabrication domine le bilan : allonger la durée d’usage est le seul levier qui compte vraiment.'

  return `<div class="impact">
    <p class="impact__total"><strong>${total.toFixed(2)} kg CO₂e</strong> sur tout le cycle de vie</p>
    <ul class="impact__rows">${bars}</ul>
    <p class="muted">${esc(advice)}</p>
  </div>`
}

function renderAccessories(product: Product): string {
  const suggestions = suggestionsFor(product)
  if (suggestions.length === 0) return ''

  const items = suggestions
    .map(
      (suggestion) => `<li>
        <h3>${esc(suggestion.title)}</h3>
        <p>${esc(suggestion.why)}</p>
        <a class="btn btn--ghost" href="${esc(searchUrl(suggestion.query))}" rel="noopener noreferrer" target="_blank">Explorer</a>
      </li>`,
    )
    .join('')

  return `<ul class="cards cards--compact">${items}</ul>`
}

function renderSection(state: ViewState, id: string, title: string): string {
  let body = ''
  switch (id) {
    case 'lot':
      body = renderLot(state.product)
      break
    case 'atouts':
      body = renderBenefits(state)
      break
    case 'tailles':
      body = renderSizing(state)
      break
    case 'entretien':
      body = renderCare(state.product)
      break
    case 'impact':
      body = renderImpact(state.product)
      break
    case 'accessoires':
      body = renderAccessories(state.product)
      break
    case 'specs':
    case 'caracteristiques':
      body = renderSpecs(state)
      break
    case 'composants':
      body = renderFunctionalities(state)
      break
    case 'atelier':
      body = renderWorkshop(state.product)
      break
    case 'securite':
      body = renderSafety(state.product)
      break
    default:
      body = ''
  }

  if (body === '') return ''

  const secondary = id === 'accessoires' || id === 'impact' || id === 'composants'
  return `<section class="block${secondary ? ' block--secondary' : ''}" aria-labelledby="titre-${id}">
    <h2 id="titre-${id}">${esc(title)}</h2>
    ${body}
  </section>`
}

export function renderProduct(state: ViewState): string {
  const sections = state.archetype.sections
    .map((section) => renderSection(state, section.id, section.title))
    .join('')

  const description =
    state.level === 'debutant' || state.product.descriptionHtml === ''
      ? ''
      : `<section class="block block--prose" aria-labelledby="titre-description">
          <h2 id="titre-description">La fiche complète</h2>
          <div class="rich">${safeHtml(state.product.descriptionHtml)}</div>
        </section>`

  return `${renderHero(state)}${renderWhy(state.archetype)}${sections}${description}`
}

/** Texte lu par la synthèse vocale : l'essentiel, dans l'ordre utile. */
export function speechText(state: ViewState): string {
  const { product } = state
  const price = basePrice(product)
  const parts = [
    `${product.brand}, ${t(product.name)}.`,
    t(product.catchline),
    price > 0 ? tr(`Prix : ${price.toFixed(2)} euros.`, `Price: ${price.toFixed(2)} euros.`) : '',
    product.rating === null
      ? ''
      : tr(
          `Note moyenne ${product.rating.score.toFixed(1)} sur 5 pour ${product.rating.count} avis.`,
          `Average rating ${product.rating.score.toFixed(1)} out of 5 from ${product.rating.count} reviews.`,
        ),
    ...rankBenefits(product.benefits, state.level)
      .slice(0, 3)
      .map((benefit) => `${benefit.label} : ${benefit.value}`),
    product.usageRestriction === '' ? '' : `Limite d'usage : ${product.usageRestriction}.`,
  ]
  return parts.filter((part) => part !== '').join(' ')
}
