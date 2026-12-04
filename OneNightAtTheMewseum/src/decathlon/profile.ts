import type { Benefit, Product, Spec } from './model'
import { groupSpecs } from './model'
import { IS_EN, toEnglish } from '../i18n'
import { EXPLAIN_EN, LABELS_EN } from './profile.en'

/**
 * Niveau 4 — moteur contextuel.
 *
 * Le contenu est réécrit selon le niveau déclaré par la personne, sans appel
 * réseau : un débutant lit le bénéfice concret, un expert lit la donnée brute.
 * Le moteur filtre aussi le bruit (« non concerné » hérité du référentiel vélo
 * électrique) et reclasse les arguments selon ce qui compte pour chaque profil.
 */

export type Level = 'debutant' | 'intermediaire' | 'expert'

export const LEVELS: { id: Level; label: string; hint: string }[] = [
  { id: 'debutant', label: 'Je débute', hint: 'Bénéfices concrets, vocabulaire simple' },
  { id: 'intermediaire', label: 'Je pratique', hint: 'Équilibre entre usage et technique' },
  { id: 'expert', label: 'Je connais', hint: 'Données brutes, rien de masqué' },
]

interface Translation {
  /** Reformulation du nom de la caractéristique. */
  label: string
  /** Explication en clair, utilisée pour les profils non experts. */
  explain: (value: string) => string
  /** Priorité d'affichage : plus c'est haut, plus c'est utile au débutant. */
  weight: number
}

const DICTIONARY: Record<string, Translation> = {
  'nombre de rotors': {
    label: 'Rotors',
    explain: (value) => `${value} : la poussée est répartie, la panne d'un rotor ne fait pas tomber l'engin.`,
    weight: 10,
  },
  'autonomie de vol': {
    label: 'Autonomie de vol',
    explain: (value) => `${value} en l'air. C'est un franchissement, pas un trajet : on vole pour passer, puis on roule.`,
    weight: 10,
  },
  'altitude de vol maximale': {
    label: 'Altitude maximale',
    explain: (value) => `Plafond de ${value}, bridé par le calculateur : impossible de monter plus haut.`,
    weight: 9,
  },
  'vitesse maximale': {
    label: 'Vitesse maximale',
    explain: (value) => `${value} en pointe, à réserver au dégagé.`,
    weight: 8,
  },
  'vitesse maximale en vol': {
    label: 'Vitesse en vol',
    explain: (value) => `${value} en vol stabilisé.`,
    weight: 8,
  },
  'vitesse maximale au sol': {
    label: 'Vitesse au sol',
    explain: (value) => `${value} en configuration route, comme un vélo rapide.`,
    weight: 6,
  },
  hydrofoils: {
    label: 'Hydrofoils',
    explain: (value) => `${value} : elles se déplient au contact de l'eau et portent la chaussure dès qu'on prend de la vitesse.`,
    weight: 9,
  },
  'temps de bascule': {
    label: 'Passage route / vol',
    explain: (value) => `${value} pour passer du roulage au vol. Le temps d'un feu rouge.`,
    weight: 9,
  },
  'recharge complète': {
    label: 'Recharge',
    explain: (value) => `${value} sur une prise domestique.`,
    weight: 7,
  },
  'capacité de la batterie (en kWh)': {
    label: 'Batterie',
    explain: (value) => `${value}. Bloc amovible : on le change comme un bidon.`,
    weight: 8,
  },
  pilotage: {
    label: 'Pilotage',
    explain: (value) => `Commande par ${value} : les mains restent libres.`,
    weight: 9,
  },
  homologation: {
    label: 'Cadre réglementaire',
    explain: (value) => `${value}. À vérifier avant l'achat, pas après.`,
    weight: 10,
  },
  'temps de déploiement': {
    label: 'Déploiement',
    explain: (value) => `${value} du cube à la maison, par une seule personne.`,
    weight: 10,
  },
  'surface déployée': {
    label: 'Surface habitable',
    explain: (value) => `${value} de plancher isolé, soit une petite chambre.`,
    weight: 10,
  },
  'hauteur sous toiture': {
    label: 'Hauteur',
    explain: (value) => `${value} sous toiture : on tient debout, on ne rampe pas.`,
    weight: 9,
  },
  'dimensions repliées': {
    label: 'Replié',
    explain: (value) => `${value}, un cube qui roule sur ses galets et passe une porte.`,
    weight: 9,
  },
  couchage: {
    label: 'Couchage',
    explain: (value) => `Prévu pour ${value}.`,
    weight: 10,
  },
  'puissance photovoltaïque': {
    label: 'Toile solaire',
    explain: (value) => `${value} sur les deux pans de toiture : l'abri produit son électricité.`,
    weight: 8,
  },
  'autonomie sans soleil': {
    label: 'Autonomie sans soleil',
    explain: (value) => `${value} sans recharge solaire, le plus dur étant la ventilation.`,
    weight: 8,
  },
  'résistance au vent': {
    label: 'Tenue au vent',
    explain: (value) => `Annoncé jusqu'à ${value}, ancres vissées et toile tendue.`,
    weight: 9,
  },
  'plage de température': {
    label: 'Températures',
    explain: (value) => `Utilisable de ${value}.`,
    weight: 7,
  },
  "colonne d'eau": {
    label: 'Étanchéité',
    explain: (value) => `${value} de colonne d'eau : au-delà de 2000 mm, on parle de vraie pluie.`,
    weight: 7,
  },
  empattement: {
    label: 'Empattement',
    explain: (value) => `${value} entre les axes : long, donc stable en rafale.`,
    weight: 5,
  },
  'diamètre des rotors': {
    label: 'Diamètre des rotors',
    explain: (value) => `Rotors de ${value}, carénés sur toute leur circonférence.`,
    weight: 6,
  },
  'nombre de pales': {
    label: 'Pales',
    explain: (value) => `${value}, remplaçables à l'unité.`,
    weight: 5,
  },
  'indice de protection': {
    label: 'Étanchéité',
    explain: (value) => `${value} : résiste aux projections et à la pluie battante.`,
    weight: 6,
  },
  'masse la paire': {
    label: 'Masse',
    explain: (value) => `${value} la paire, l'essentiel étant sous la semelle.`,
    weight: 7,
  },
  structure: {
    label: 'Structure',
    explain: (value) => `${value}.`,
    weight: 5,
  },
  'matière du cadre': {
    label: 'Cadre',
    explain: (value) => `${value} : solide, réparable, et moins cher que le tout carbone.`,
    weight: 8,
  },
  'matière du cadre de vélo': {
    label: 'Cadre',
    explain: (value) =>
      `${value} : solide et facile à réparer, un peu plus lourd que le carbone mais nettement moins cher.`,
    weight: 9,
  },
  'type de freins': {
    label: 'Freinage',
    explain: (value) =>
      `${value} : vous freinez fort avec un doigt, et ça marche aussi sous la pluie et dans la boue.`,
    weight: 9,
  },
  'nombre de vitesse': {
    label: 'Vitesses',
    explain: (value) => `${value} : assez d'étagement pour grimper sans s'épuiser et rouler vite à plat.`,
    weight: 8,
  },
  'taille de roue': {
    label: 'Roues',
    explain: (value) => `Roues de ${value}, la taille route standard : pneus faciles à trouver partout.`,
    weight: 6,
  },
  'poids (en kg)': {
    label: 'Poids',
    // Le commentaire dépend du poids réel : 10 kg se portent, 68 kg se roulent.
    explain: (value) =>
      kilos(value) <= 15
        ? `${value} : se porte à l'épaule pour monter un escalier, sans être une plume.`
        : `${value} : trop lourd pour se porter longtemps, il se déplace en roulant.`,
    weight: 7,
  },
  'charge maximale': {
    label: 'Charge maximale',
    explain: (value) => `${value} cycliste et équipement compris. À vérifier si vous partez chargé.`,
    weight: 8,
  },
  suspension: {
    label: 'Suspension',
    explain: (value) =>
      `${value} : pas d'amortisseur, c'est le pneu large qui absorbe. Plus simple, plus léger, rien à entretenir.`,
    weight: 5,
  },
  'niveau de pratique': {
    label: 'Niveau visé',
    explain: (value) => `Pensé pour un niveau ${value}.`,
    weight: 10,
  },
  intensité: {
    label: 'Intensité d’usage',
    explain: (value) => `Prévu pour une ${value}.`,
    weight: 6,
  },
  'matière principale': {
    label: 'Matière',
    // « Doux au pied » ne vaut que pour une matière textile portée.
    explain: (value) =>
      /coton|laine|mérinos/i.test(value)
        ? `Surtout du ${value} : doux au pied et respirant.`
        : `Matière principale : ${value}.`,
    weight: 9,
  },
  conditionnement: {
    label: 'Conditionnement',
    explain: (value) => `Vendu en ${value.trim()}.`,
    weight: 10,
  },
  'hauteur de la chaussette': {
    label: 'Hauteur',
    explain: (value) => `Hauteur ${value} : la tige couvre la cheville.`,
    weight: 7,
  },
  'épaisseur de la chaussette': {
    label: 'Épaisseur',
    explain: (value) => `Maille ${value} : se glisse dans une chaussure ajustée sans serrer.`,
    weight: 7,
  },
  'zones renforcées': {
    label: 'Renforts',
    explain: (value) => `${value} : les zones qui s'usent en premier sont doublées.`,
    weight: 8,
  },
  'limitation des irritations': {
    label: 'Confort',
    explain: (value) => `${value} aux points de frottement.`,
    weight: 8,
  },
  options: {
    label: 'Construction',
    explain: (value) => `${value} : une boucle de fil en plus pour amortir sous le pied.`,
    weight: 6,
  },
  'type de tige': {
    label: 'Tige',
    explain: (value) => `${value}.`,
    weight: 4,
  },
  style: { label: 'Style', explain: (value) => `Coloris ${value}.`, weight: 2 },
  'taille des disques avants (en mm)': {
    label: 'Disque avant',
    explain: (value) => `Disque avant de ${value}.`,
    weight: 3,
  },
  'taille des disques arrières (en mm)': {
    label: 'Disque arrière',
    explain: (value) => `Disque arrière de ${value}.`,
    weight: 3,
  },
  'assistance électrique': {
    label: 'Assistance',
    explain: (value) => `${value} : c'est un vélo musculaire.`,
    weight: 4,
  },
}

/** « 10,5 kg » → 10.5 ; renvoie l'infini si la valeur n'est pas un poids. */
export function kilos(value: string): number {
  const match = value.replace(',', '.').match(/([\d.]+)\s*kg/i)
  return match === null ? Number.POSITIVE_INFINITY : Number.parseFloat(match[1] ?? '')
}

/** Valeurs héritées d'un référentiel plus large, sans intérêt pour ce produit. */
function isNoise(spec: Spec): boolean {
  return /non concern|sans objet/i.test(spec.value)
}

export interface ReadableSpec {
  label: string
  value: string
  explanation: string
  weight: number
}

/**
 * Transforme les caractéristiques brutes en fonction du niveau :
 * un débutant voit une phrase utile, un expert voit la donnée telle quelle.
 */
export function readableSpecs(product: Product, level: Level): ReadableSpec[] {
  const specs = groupSpecs(product.specs).filter((spec) => level === 'expert' || !isNoise(spec))

  const mapped = specs.map((spec) => {
    const key = spec.label.toLowerCase()
    const translation = DICTIONARY[key]
    const label = translation ? translation.label : spec.label
    if (IS_EN) {
      // En anglais : libellé et valeur traduits, explication écrite en anglais.
      const value = toEnglish(spec.value)
      const explainEn = EXPLAIN_EN[key]
      return {
        label: LABELS_EN[label] ?? toEnglish(label),
        value,
        explanation: explainEn !== undefined && level !== 'expert' ? explainEn(value) : '',
        weight: translation ? translation.weight : 1,
      }
    }
    return {
      label,
      value: spec.value,
      explanation: translation && level !== 'expert' ? translation.explain(spec.value) : '',
      weight: translation ? translation.weight : 1,
    }
  })

  if (level === 'expert') {
    return mapped.sort((left, right) => left.label.localeCompare(right.label, IS_EN ? 'en' : 'fr'))
  }

  const sorted = mapped.sort((left, right) => right.weight - left.weight)
  return level === 'debutant' ? sorted.slice(0, 6) : sorted
}

/** Les arguments les plus parlants d'abord, selon le profil. */
export function rankBenefits(benefits: Benefit[], level: Level): Benefit[] {
  if (level === 'expert') return benefits

  const scored = benefits.map((benefit) => {
    const text = `${benefit.label} ${benefit.value}`.toLowerCase()
    let score = 0
    if (/confort|irritation|douceur|chaleur/.test(text)) score += 3
    if (/résistance|solidit|durab|renfort/.test(text)) score += 2
    if (/sécurit|frein|stabil/.test(text)) score += 3
    if (/poids|léger/.test(text)) score += 1
    return { benefit, score }
  })

  return scored.sort((left, right) => right.score - left.score).map((entry) => entry.benefit)
}

/** Longueur de discours adaptée : on ne noie pas un débutant sous 14 blocs. */
export function contentBudget(level: Level): number {
  if (level === 'debutant') return 3
  if (level === 'intermediaire') return 6
  return Number.POSITIVE_INFINITY
}

export function levelIntro(product: Product, level: Level): string {
  const nature = product.nature || 'produit'
  if (IS_EN && level === 'debutant') {
    return `The essentials on this ${toEnglish(nature)}, without jargon: what it is for, and how to choose.`
  }
  if (level === 'debutant') {
    return `L'essentiel sur ${nature === 'chaussettes' ? 'ces' : 'ce'} ${nature}, sans jargon : à quoi ça sert, et comment choisir.`
  }
  if (level === 'intermediaire') {
    return `Les caractéristiques qui comptent à l'usage, avec l'explication derrière chaque chiffre.`
  }
  return `Toutes les données du référentiel, valeurs brutes comprises, rien n'est filtré.`
}
