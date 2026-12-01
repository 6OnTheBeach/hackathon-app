import type { Analysis } from '../api.ts';
import { familleDeLApi } from './familles.ts';

// Les estimations du prototype (docs/prototype/scent-journey-proto.html :
// pyramide, caractere), appliquées à la roue de l'analysis. Ni l'API ni l'IA
// ne les fournissent : l'écran Ressentir proto les affiche dans <AFaire>

const borner = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

// Les produits de l'onglet « Dans votre produit » (ceux du prototype, sans
// « Autre » ni « Cosmétique », comme lui) : t, c, f pèsent la tête, le cœur
// et le fond selon le support
export type Produit = {
  id: string;
  nom: string;
  t: number;
  c: number;
  f: number;
  texte: string;
};

// Le produit par défaut, comme dans le prototype
export const EAU_DE_PARFUM: Produit = {
  id: 'eau',
  nom: 'Eau de parfum',
  t: 1,
  c: 1,
  f: 1,
  texte:
    "Sur la peau, la tête s'ouvre en quelques minutes, le cœur tient plusieurs heures et le fond reste jusqu'au lendemain.",
};

export const PRODUITS: Produit[] = [
  EAU_DE_PARFUM,
  {
    id: 'bougie',
    nom: 'Bougie',
    t: 0.6,
    c: 1,
    f: 1.45,
    texte:
      'À froid, on sent surtout le cœur. Une fois allumée, la chaleur fait monter le fond et le diffuse dans la pièce.',
  },
  {
    id: 'diffuseur',
    nom: 'Diffuseur',
    t: 1.15,
    c: 1,
    f: 0.8,
    texte:
      "Le parfum s'évapore en continu\u00A0: les notes légères dominent d'abord, puis la fragrance s'arrondit au fil des semaines.",
  },
  {
    id: 'soin',
    nom: 'Soin corps',
    t: 0.9,
    c: 1.1,
    f: 0.9,
    texte:
      "Plus discret qu'un parfum\u00A0: la fragrance reste près de la peau, douce et enveloppante.",
  },
  {
    id: 'lessive',
    nom: 'Lessive, textile',
    t: 0.5,
    c: 1.1,
    f: 1.3,
    texte:
      'Le lavage emporte une partie des notes de tête. Sur le linge sec, il reste un cœur doux et un fond propre, musqué.',
  },
  {
    id: 'savon',
    nom: 'Savon',
    t: 1.2,
    c: 1,
    f: 0.7,
    texte:
      "Sous l'eau, la tête éclate tout de suite\u00A0; il en reste une trace légère sur la peau.",
  },
];

export type Niveaux = { tete: number; coeur: number; fond: number };

// La part de la tête, du cœur et du fond (en %, total 100) pour un produit :
// la répartition du prototype (22, 36, 42) pondérée par le support
export function partsDesNiveaux(produit: Produit): Niveaux {
  const t = 22 * produit.t;
  const c = 36 * produit.c;
  const f = 42 * produit.f;
  const total = t + c + f;
  return {
    tete: Math.round((t / total) * 100),
    coeur: Math.round((c / total) * 100),
    fond: Math.round((f / total) * 100),
  };
}

// Les 4 axes du caractère : [pôle gauche, pôle droit, position de 6 à 94].
// Le calcul du prototype : la moyenne des coefficients des familles,
// pondérée par leur part de la roue ; l'émotion (le curseur « Intime ou
// solaire » du prototype, absent ici) reste neutre ; « Audacieuse » croît
// avec le nombre de familles. Une famille inconnue de la roue compte pour 0
export function caractere(roue: Analysis['roue']): [string, string, number][] {
  const moyenne = (cle: 'fr' | 'vi' | 'so') =>
    roue.reduce((s, r) => {
      const famille = familleDeLApi(r.famille);
      return s + ((famille?.[cle] ?? 0) * r.pourcentage) / 100;
    }, 0);
  const axes: [string, string, number][] = [
    ['Chaude', 'Fraîche', moyenne('fr')],
    ['Douce', 'Vive', moyenne('vi')],
    ['Intime', 'Solaire', moyenne('so') * 0.7],
    ['Classique', 'Audacieuse', (roue.length - 4) / 3],
  ];
  return axes.map(([a, b, v]) => [a, b, borner(50 + v * 45, 6, 94)]);
}
