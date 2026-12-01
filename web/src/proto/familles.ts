// Les familles olfactives de la roue du front proto, d'après la roue du
// prototype (docs/prototype/scent-journey-proto.html, FAM), dans son ordre.
// Chacune correspond à une des 13 familles Givaudan que renvoie l'API
// (analysis.roue[].famille). Le secteur Terreux du prototype, sans
// équivalent dans l'API, est remplacé par Aldéhydé.
// fr, vi, so : les coefficients du prototype pour « Le caractère »
// (fraîcheur, vivacité, côté solaire), de -1 à 1. Ce calcul est une
// estimation du prototype, affichée dans <AFaire>

export type FamilleProto = {
  // Le nom de la famille dans l'API
  api: string;
  nom: string;
  couleur: string;
  sousFamilles: [string, string];
  fr: number;
  vi: number;
  so: number;
};

export const FAMILLES: FamilleProto[] = [
  {
    api: 'Citrus',
    nom: 'Hespéridé',
    couleur: '#ece28a',
    sousFamilles: ['Agrumes vifs', 'Zestes'],
    fr: 0.9,
    vi: 0.9,
    so: 0.9,
  },
  {
    api: 'Herbal - Agrestic',
    nom: 'Aromatique',
    couleur: '#a7c28e',
    sousFamilles: ['Garrigue', 'Lavandes'],
    fr: 0.5,
    vi: 0.5,
    so: 0.4,
  },
  {
    api: 'Green',
    nom: 'Vert',
    couleur: '#8fcf8a',
    sousFamilles: ['Herbe coupée', 'Feuillages'],
    fr: 0.8,
    vi: 0.7,
    so: 0.3,
  },
  {
    api: 'Floral',
    nom: 'Floral',
    couleur: '#ecb8c3',
    sousFamilles: ['Rose & pivoine', 'Fleurs blanches'],
    fr: 0.1,
    vi: 0,
    so: 0.4,
  },
  {
    api: 'Fruity',
    nom: 'Fruité',
    couleur: '#f09a7a',
    sousFamilles: ["Fruits d'été", 'Baies'],
    fr: 0.3,
    vi: 0.6,
    so: 0.7,
  },
  {
    api: 'Marine',
    nom: 'Aquatique',
    couleur: '#8ec9dc',
    sousFamilles: ['Marin', 'Pluie & ozone'],
    fr: 1,
    vi: 0.4,
    so: 0.5,
  },
  {
    api: 'Spicy',
    nom: 'Épicé',
    couleur: '#df8a4e',
    sousFamilles: ['Épices chaudes', 'Poivres'],
    fr: -0.8,
    vi: 0.7,
    so: 0.1,
  },
  {
    api: 'Woody',
    nom: 'Boisé',
    couleur: '#c08a5e',
    sousFamilles: ['Bois secs', 'Bois crémeux'],
    fr: -0.4,
    vi: -0.3,
    so: -0.3,
  },
  {
    api: 'Ambery',
    nom: 'Ambré',
    couleur: '#d9a05b',
    sousFamilles: ['Résines', 'Vanillés'],
    fr: -0.9,
    vi: -0.6,
    so: 0.1,
  },
  {
    api: 'Musky',
    nom: 'Musqué',
    couleur: '#ddd3ea',
    sousFamilles: ['Muscs propres', 'Peau'],
    fr: 0,
    vi: -0.8,
    so: -0.6,
  },
  {
    api: 'Gourmand',
    nom: 'Gourmand',
    couleur: '#d7a77d',
    sousFamilles: ['Pâtisserie', 'Lacté'],
    fr: -0.8,
    vi: -0.4,
    so: -0.2,
  },
  {
    api: 'Leather - Moss',
    nom: 'Cuir',
    couleur: '#b07a66',
    sousFamilles: ['Cuir fumé', 'Daim'],
    fr: -0.6,
    vi: 0.2,
    so: -0.7,
  },
  // À la place de Terreux : sa propre couleur (un gris bleuté, « propre et
  // pétillant ») ; coefficients neutres, faute de référence dans le
  // prototype
  {
    api: 'Aldehydic',
    nom: 'Aldéhydé',
    couleur: '#b4c3d4',
    sousFamilles: ['Aldéhydes pétillants', 'Poudrés'],
    fr: 0,
    vi: 0,
    so: 0,
  },
];

export function familleDeLApi(api: string): FamilleProto | undefined {
  return FAMILLES.find((f) => f.api === api);
}
