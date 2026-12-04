import type { Product } from './model'

/**
 * Niveau 2 — recommandation contextuelle.
 *
 * On ne fabrique aucun produit ni aucun prix : les suggestions sont des
 * familles d'équipement déduites des sports réellement déclarés dans la fiche,
 * et chaque lien renvoie vers la recherche Decathlon correspondante.
 */

export interface Suggestion {
  title: string
  why: string
  query: string
}

interface Rule {
  match: RegExp
  suggestions: Suggestion[]
}

const RULES: Rule[] = [
  {
    match: /vol individuel|mobilité aérienne|vol léger/i,
    suggestions: [
      {
        title: 'Casque intégral et protections',
        why: 'Quitter le sol change la nature de la chute : protections dorsales et coudières au minimum.',
        query: 'casque integral protections',
      },
      {
        title: 'Balise et éclairage de position',
        why: 'Être vu depuis le sol et depuis l’air, de jour comme de nuit.',
        query: 'eclairage securite',
      },
      {
        title: 'Gilet de flottaison léger',
        why: 'La configuration aquatique suppose un plan d’eau sous les pieds.',
        query: 'gilet flottaison',
      },
    ],
  },
  {
    match: /bivouac|camping|trekking|randonn/i,
    suggestions: [
      {
        title: 'Matelas et sac de couchage',
        why: 'Le plancher est isolé, pas rembourré : le confort de nuit reste à apporter.',
        query: 'matelas sac de couchage',
      },
      {
        title: 'Réchaud et popote',
        why: 'L’abri produit son électricité mais ne cuisine pas à votre place.',
        query: 'rechaud camping',
      },
      {
        title: 'Ancrage pour sol meuble',
        why: 'Sur sable ou terrain gorgé d’eau, les platines remplacent les ancres à visser.',
        query: 'ancrage tente sable',
      },
    ],
  },
  {
    match: /gravel|cyclotourisme|v[ée]lo|cyclisme/i,
    suggestions: [
      {
        title: 'Casque route et gravel',
        why: 'Premier achat à faire avec un vélo, avant même les accessoires de confort.',
        query: 'casque velo route',
      },
      {
        title: 'Sacoches de bikepacking',
        why: 'La fiche cite le voyage et les longues sorties : de quoi emporter sans sac à dos.',
        query: 'sacoche bikepacking',
      },
      {
        title: 'Kit de réparation et chambre à air',
        why: 'Pneus larges et freins à disque n’empêchent pas la crevaison loin de tout.',
        query: 'kit reparation velo',
      },
      {
        title: 'Éclairage avant et arrière',
        why: 'Obligatoire de nuit, utile dès que le chemin passe sous les arbres.',
        query: 'eclairage velo',
      },
    ],
  },
  {
    match: /tennis|padel|badminton|squash/i,
    suggestions: [
      {
        title: 'Chaussures de tennis',
        why: 'La chaussette protège peu si la chaussure n’est pas adaptée à la surface.',
        query: 'chaussures tennis',
      },
      {
        title: 'Surgrips de raquette',
        why: 'Même logique que les renforts : la pièce d’usure se remplace, pas la raquette.',
        query: 'surgrip tennis',
      },
      {
        title: 'Balles de tennis',
        why: 'Le consommable qui part le plus vite en début de pratique.',
        query: 'balles tennis',
      },
    ],
  },
  {
    match: /running|course à pied|trail/i,
    suggestions: [
      {
        title: 'Chaussures de running',
        why: 'À associer à la hauteur de tige et à l’épaisseur choisies ici.',
        query: 'chaussures running',
      },
    ],
  },
  {
    match: /fitness|musculation|cardio/i,
    suggestions: [
      {
        title: 'Serviette et gourde',
        why: 'Les deux oublis les plus fréquents en salle.',
        query: 'gourde sport',
      },
    ],
  },
]

export function suggestionsFor(product: Product): Suggestion[] {
  const haystack = [...product.disciplines, ...product.sports, product.nature].join(' ')
  const found: Suggestion[] = []
  const seen = new Set<string>()

  for (const rule of RULES) {
    if (!rule.match.test(haystack)) continue
    for (const suggestion of rule.suggestions) {
      if (seen.has(suggestion.query)) continue
      seen.add(suggestion.query)
      found.push(suggestion)
    }
  }

  return found.slice(0, 4)
}

export function searchUrl(query: string): string {
  return `https://www.decathlon.fr/search?Ntt=${encodeURIComponent(query)}`
}
