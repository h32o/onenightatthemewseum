import { EN, EN_RULES } from './en'

/**
 * Langue du site — le principe « Eurotunnel ».
 *
 * Le musée existe en deux versions : la France (par défaut) et l'Angleterre
 * (`?lang=en`). La langue n'est pas un réglage mais un lieu : on passe de l'une
 * à l'autre en prenant le train, et l'URL dit dans quel pays on se trouve.
 *
 * Les textes restent écrits en français dans le code. Le français sert de clé :
 * `t('Retour au musée')` renvoie la version anglaise en Angleterre et le texte
 * tel quel en France. Un texte absent du dictionnaire reste en français, ce qui
 * ne casse jamais rien.
 */

export type Lang = 'fr' | 'en'

function detect(): Lang {
  try {
    const asked = new URLSearchParams(window.location.search).get('lang')
    return asked === 'en' ? 'en' : 'fr'
  } catch {
    return 'fr'
  }
}

export const LANG: Lang = detect()
export const IS_EN = LANG === 'en'

export function otherLang(): Lang {
  return LANG === 'en' ? 'fr' : 'en'
}

/** Clé de dictionnaire : espaces et apostrophes typographiques normalisés. */
export function normalizeKey(text: string): string {
  return text
    .replace(/[  \s]+/g, ' ')
    .replace(/[’‘]/g, "'")
    .trim()
}

const TABLE = new Map<string, string>()
const OUTPUTS = new Set<string>()

for (const [fr, en] of Object.entries(EN)) {
  TABLE.set(normalizeKey(fr), en)
  OUTPUTS.add(normalizeKey(en))
}

/**
 * Ajoute des traductions venues d'un autre module (la page Decathlon a les
 * siennes). À appeler avant l'import de ./install pour que le premier passage
 * sur le HTML statique en profite.
 */
export function registerTranslations(entries: Record<string, string>): void {
  for (const [fr, en] of Object.entries(entries)) {
    TABLE.set(normalizeKey(fr), en)
    OUTPUTS.add(normalizeKey(en))
  }
}

/** Traduction d'un texte français vers l'anglais, sans tenir compte de la langue courante. */
export function toEnglish(text: string): string {
  if (text === '') return text
  const key = normalizeKey(text)
  if (key === '' || OUTPUTS.has(key)) return text

  const direct = TABLE.get(key)
  if (direct !== undefined) {
    // On conserve les espaces de bord : ils servent parfois de marge dans les panneaux.
    const lead = text.match(/^\s*/)?.[0] ?? ''
    const tail = text.match(/\s*$/)?.[0] ?? ''
    return lead + direct + tail
  }

  for (const [pattern, replacement] of EN_RULES) {
    if (pattern.test(key)) {
      return typeof replacement === 'string'
        ? key.replace(pattern, replacement)
        : key.replace(pattern, replacement)
    }
  }

  return text
}

/** Le texte dans la langue du lieu où l'on se trouve. */
export function t(fr: string): string {
  return IS_EN ? toEnglish(fr) : fr
}

/** Variante explicite, pour les phrases construites avec des valeurs. */
export function tr(fr: string, en: string): string {
  return IS_EN ? en : fr
}

/** Ajoute ou remplace le paramètre de langue d'une URL du site. */
export function withLang(url: string, lang: Lang = LANG): string {
  const target = new URL(url, window.location.href)
  if (lang === 'en') target.searchParams.set('lang', 'en')
  else target.searchParams.delete('lang')
  return target.pathname + target.search + target.hash
}
