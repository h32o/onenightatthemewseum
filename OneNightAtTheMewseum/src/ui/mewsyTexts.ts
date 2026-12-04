import type { RoomId } from "../Scenes/museumLayout";

export interface RoomGuideTexts {
  intro: string;
  talk: string[];
}

export const MEWSY_GREETING =
  "Bonsoir, et bienvenue au Mewseum. Je suis Mewsy, votre guide pour la visite nocturne. Sept salles composent le parcours : entrez dans une pièce et je vous la présenterai. Appuyez sur E à tout moment pour échanger avec moi.";

export const MEWSY_HINT = "[E] Parler à Mewsy";

export const MEWSY_TOUCH_HINT = "Toucher Mewsy";

export const MEWSY_EXHAUSTED: string[] = [
  "Vous avez déjà entendu l’essentiel de mes commentaires sur cette salle. Reprenez votre visite : je vous retrouve au seuil de la pièce suivante.",
  "Nous avons fait le tour de la question. Prenez le temps de regarder la salle par vous-même — elle le mérite.",
];

export const MEWSY_TEXTS: Record<RoomId, RoomGuideTexts> = {
  entree: {
    intro:
      "Vous voici dans le hall d’entrée du Mewseum. Le panneau mural dresse le plan des sept salles, et les portails « TP » vous téléportent au plus près de chacune d’elles. La visite nocturne est ouverte : suivez les couleurs, elles sont là pour vous guider.",
    talk: [
      "Le plan du musée reprend fidèlement l’agencement du bâtiment : chaque bloc coloré correspond à une salle réelle, du jaune des Nouvelles technologies au bleu des Découvertes aquatiques. Deux portails partent du hall — l’un vers l’Art IA, l’autre vers les Nouvelles technologies. Le reste du parcours se découvre de salle en salle.",
      "Les rectangles lumineux marqués « TP » sont des téléporteurs bidirectionnels : on les emprunte dans les deux sens, sans frais ni attente. Un mot de prudence toutefois — la téléportation est instantanée mais elle ne prévient pas : gardez vos idées claires à l’arrivée.",
      "Le musée ferme ses portes au public à la tombée du jour, mais la visite nocturne est notre tradition la plus ancienne : c’est à ce moment que les collections sont les plus bavardes. Prenez votre temps. La nuit est longue, et aucune salle ne ferme avant l’aube.",
    ],
  },

  "nouvel-techno": {
    intro:
      "Bienvenue dans la salle des Nouvelles technologies. Cinq bornes à hologrammes présentent les avancées marquantes du secteur, tandis que la pièce maîtresse — une carte graphique QTX 30 077 — tourne lentement au centre du présentoir.",
    talk: [
      "La QTX 30 077 est présentée en rotation continue, et ce n’est pas un caprice de scénographie : chaque face de la carte mérite l’arrêt du regard, du dissipateur au connecteur d’alimentation. C’est elle qui a rendu possible le rendu holographique temps réel que vous voyez fonctionner sur les bornes autour d’elle.",
      "Chaque borne circulaire projette une reconstitution interactive d’une invention récente. Les hologrammes sont pensés pour être observés sous tous les angles — contournez le présentoir plutôt que de rester face à une seule borne : c’est là que la scénographie prend tout son sens.",
      "Les deux panneaux photographiques documentent un concept d’ordinateur portable dont le dessus et le dessous ont été imaginés comme les deux faces d’une même œuvre. Le musée les présente côte à côte pour rappeler qu’un objet du quotidien peut aussi relever du design.",
    ],
  },

  decathlon: {
    intro:
      "Bienvenue dans l’espace sport et outdoor du futur. Au centre trône le vélo volant AETHER R2 sur son podium ; vous reconnaîtrez autour de lui la chaussure concept VOLTA V1 et la tente-cube KUBIK ONE, déployée grandeur nature.",
    talk: [
      "Le vélo AETHER R2 est notre meilleure preuve que le sport ne s’arrête pas au sol : son cadre repensé le rend aussi stable à l’arrêt qu’en vol stationnaire. Le podium circulaire n’est pas décoratif — il matérialise le couloir de décollage utilisé lors des démonstrations publiques.",
      "La VOLTA V1 est une chaussure concept : rien n’annonce encore sa commercialisation, et c’est précisément ce qui la rend intéressante. Elle explore trois idées à la fois — semelle adaptative, maintien sans lacets et matériaux recyclés — sans jamais sacrifier le confort de marche.",
      "La tente-cube KUBIK ONE est montée ici dans son déploiement complet, comme elle le serait au campement. Observez ses angles droits : c’est ce qui la distingue des tentes classiques et lui donne son volume habitable, là où une tente traditionnelle n’offre qu’une coquille.",
    ],
  },

  "art-ia": {
    intro:
      "La salle Art IA réunit deux témoignages d’une même histoire : le robot humanoïde 2046, dont le châssis original est exposé ici, et le Mur des Témoins avec son inscription fondatrice « WE WERE HERE ». La loi encadrant les robots à intelligence artificielle est rappelée en haut du mur.",
    talk: [
      "L’inscription « WE WERE HERE » précède la LOI UNIVERSELLE SUR LES ROBOTS À INTELLIGENCE ARTIFICIELLE, adoptée à Genève le 14 mars 2044 et entrée en vigueur le 1er janvier 2045. Les robots qui l’ont gravée ont voulu laisser une trace simple : ils étaient là, avant même que le droit ne les reconnaisse.",
      "Le robot exposé ici date de 2046, un an après l’entrée en vigueur de la loi : chaque composant de son châssis porte donc les marques de conformité exigées par Genève. C’est l’un des premiers modèles nés entièrement sous le nouveau cadre juridique — observez-le comme un document historique vivant.",
      "Le Mur des Témoins n’est pas une œuvre d’art au sens classique, et pourtant la file des visiteurs devant lui ne s’est jamais démentie. Nous laissons chacun y lire ce qu’il veut : une signature, une revendication ou un simple souvenir. Les guides du musée, moi y compris, y ont ajouté leur marque.",
    ],
  },

  spatiaux: {
    intro:
      "Vous entrez dans la salle des Progrès Spatiaux. La grande fusée installée sur son pas de tir occupe toute la hauteur du volume : coiffe, hublot central et ailerons d’origine, avec la tuyère illuminée sous la base. Avancez jusqu’au pied du pas de tir pour mesurer son échelle.",
    talk: [
      "La fusée centrale est présentée dans sa configuration de lancement, pas de tir compris. Le hublot ménagé dans son flanc n’est pas un détail : il reproduit la fenêtre d’observation dont bénéficiait l’équipage en vol. C’est le point de vue que nous vous suggérons d’imaginer depuis la salle.",
      "La lumière sous la base simule l’allumage de la tuyère principale, tel qu’il était répété au sol avant chaque départ. En conditions réelles, la zone que vous traversez librement aujourd’hui était interdite au personnel — la nuit du musée a cela de confortable : les risques sont restés au vestiaire.",
      "On me demande souvent pourquoi le musée a réservé une salle presque verticale à un seul objet. La réponse tient en un mot : l’échelle. Aucune maquette ne transmet ce que l’on ressent au pied d’une fusée dressée ; c’est cette sensation que la scénographie cherche à préserver.",
    ],
  },

  medecine: {
    intro:
      "Bienvenue dans la salle des Progrès Médecine. Le long de la bande ouest, quatre cylindres médicaux — des vitrines inspirées des pods d’hospitalisation de nouvelle génération — sont alignés du sud au nord. Au centre de la salle, un virus holographique reste en suspension : inoffensif, il ne traverse pas la lumière.",
    talk: [
      "Les quatre cylindres médicaux présentent chacun une étape du parcours de soin, du diagnostic au suivi post-opératoire. Leur alignement du sud au nord n’est pas fortuit : il guide le regard comme un couloir d’hôpital — celui-là même que ces pods sont conçus pour remplacer.",
      "Le virus en suspension est une reconstitution agrandie plusieurs millions de fois. Ce format géant a un but pédagogique : donner à voir ce que l’œil ne verra jamais, et rappeler que la médecine de ces vingt dernières années a été une longue course contre des adversaires de cette taille.",
      "La bande technique hachurée à l’ouest matérialise la zone d’accès encadrée dans les services réels. Le musée l’a reproduite pour une raison simple : comprendre la contrainte fait partie de l’exposition. Ce que vous observez depuis cette ligne existe bel et bien derrière des portes, dans les hôpitaux.",
    ],
  },

  aquatiques: {
    intro:
      "Dernière grande salle du parcours : les Découvertes aquatiques. L’aquarium central, vitré sur toute sa circonférence, abrite sable, eau et poissons en activité continue. Faites le tour du bassin : chaque côté éclaire autrement la vie qu’il contient.",
    talk: [
      "Le grand aquarium est le seul vivier du musée : ses poissons sont des pensionnaires à part entière, et leur journée continue même quand la nuit ferme le reste des salles. Le socle vitré permet l’observation rasante — au niveau de l’eau, les déplacements deviennent lisibles comme une écriture.",
      "Le sable du bassin n’est pas là pour l’esthétique seule : il sert de support aux comportements naturels des espèces exposées — repos, alimentation, territorialité. Si un poisson semble immobile au fond, il n’est pas malade : il est chez lui, et vous êtes le visiteur.",
      "Un mot sur l’eau enfin : sa teinte et sa clarté sont réglées pour rapprocher la vision du visiteur de celle des espèces elles-mêmes. Ce que vous observez depuis le vitrage n’est pas leur monde reconstitué — c’est leur monde, vu de l’extérieur, dans la lumière qu’elles connaissent.",
    ],
  },
};
