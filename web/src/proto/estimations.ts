import type { Analysis } from '../api.ts';
import type { ModeLivraison } from '../pages/Livraison.tsx';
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

// Les jauges d'une piste (intensité, sillage, tenue), de 1 à 5 : le calcul
// du prototype (jauges), appliqué à la composition de la piste, avec le
// fond d'une eau de parfum. Une famille inconnue du prototype compte pour 0
export type Jauges = { intensite: number; sillage: number; tenue: number };

export function jauges(composition: Analysis['roue']): Jauges {
  const part: Record<string, number> = {};
  for (const c of composition) {
    const id = familleDeLApi(c.famille)?.id;
    if (id) part[id] = (part[id] ?? 0) + c.pourcentage / 100;
  }
  const g = (id: string) => part[id] ?? 0;
  const lourd =
    g('ambre') + g('boise') + g('cuir') + g('gourmand') + g('musque') * 0.6;
  const leger =
    g('hesperide') + g('aquatique') + g('vert') + g('aromatique') * 0.6;
  const fond = partsDesNiveaux(EAU_DE_PARFUM).fond;
  return {
    intensite:
      1 + 4 * borner(0.3 + lourd * 0.6 + g('epice') * 0.5 - leger * 0.3, 0, 1),
    sillage:
      1 +
      4 *
        borner(
          0.25 +
            g('floral') * 0.5 +
            g('ambre') * 0.6 +
            g('epice') * 0.5 +
            g('gourmand') * 0.4 -
            g('musque') * 0.3,
          0,
          1,
        ),
    tenue:
      1 +
      4 * borner(0.15 + lourd * 0.8 + fond / 200 - g('hesperide') * 0.3, 0, 1),
  };
}

// Le mot d'une jauge (le prototype) : de « Légère » à « Intense »
export function motDeJauge(v: number): string {
  const mots = ['Légère', 'Douce', 'Modérée', 'Affirmée', 'Intense'];
  return mots[Math.min(4, Math.max(0, Math.round(v) - 1))] ?? 'Modérée';
}

// « Ajuster » une piste (le prototype) : 3 curseurs de -2 à 2.
// fr : plus chaude (-) ou plus fraîche (+) ; in : plus légère ou plus
// intense ; dx : plus vive ou plus douce
export type Ajustement = { fr: number; in: number; dx: number };

export const SANS_AJUSTEMENT: Ajustement = { fr: 0, in: 0, dx: 0 };

// Les familles (identifiants du prototype) que chaque curseur renforce
const GROUPES: Record<keyof Ajustement, string[]> = {
  fr: ['hesperide', 'aquatique', 'vert'],
  in: ['ambre', 'boise', 'epice', 'cuir'],
  dx: ['musque', 'floral', 'gourmand'],
};

// La composition recalculée comme dans le prototype : chaque famille d'un
// groupe est multipliée par 1 + 0,35 × curseur (au moins 0,01), puis on
// garde les 3 premières et celles d'au moins 6 % (5 au plus), ramenées à
// 100 %. Une simulation locale : l'IA n'est pas rappelée
export function ajusterComposition(
  composition: Analysis['roue'],
  a: Ajustement,
): Analysis['roue'] {
  if (a.fr === 0 && a.in === 0 && a.dx === 0) return composition;
  const poids = composition.map((c) => {
    const id = familleDeLApi(c.famille)?.id ?? '';
    let v = c.pourcentage;
    for (const cle of ['fr', 'in', 'dx'] as const) {
      if (GROUPES[cle].includes(id)) v *= 1 + a[cle] * 0.35;
    }
    return { famille: c.famille, v: Math.max(0.01, v) };
  });
  const tries = poids.sort((x, y) => y.v - x.v);
  const total = tries.reduce((s, x) => s + x.v, 0);
  const gardees = tries
    .filter((x, i) => i < 3 || x.v / total >= 0.06)
    .slice(0, 5);
  const t2 = gardees.reduce((s, x) => s + x.v, 0);
  const sortie = gardees.map((x) => ({
    famille: x.famille,
    pourcentage: Math.max(1, Math.round((x.v / t2) * 100)),
  }));
  // L'arrondi : l'écart va à la première famille, pour un total de 100
  const ecart = 100 - sortie.reduce((s, x) => s + x.pourcentage, 0);
  if (sortie[0]) sortie[0].pourcentage += ecart;
  return sortie;
}

// Les formats d'échantillon du prototype, avec leurs tarifs indicatifs
// (« Mes modifications » désactivé). Le premier, les mouillettes, a le même
// nom que dans la maquette
export const FORMATS_PROTO = [
  { nom: 'Mouillettes parfumées', prix: 0 },
  { nom: 'Mini-flacon 2 ml', prix: 9 },
  { nom: 'Bougie test 60 g', prix: 14 },
  { nom: 'Carré textile parfumé', prix: 6 },
];

// Un prix du prototype : « Offert », ou « 9 € »
export function prix(n: number): string {
  return n === 0 ? 'Offert' : `${n.toLocaleString('fr-FR')}\u00A0€`;
}

// Le prix indicatif de l'envoi selon le mode de l'écran Livraison, repris du
// prototype : Standard et En main propre (son « Retrait ») offerts,
// Express 12 €
export const PRIX_ENVOI: Record<ModeLivraison, number> = {
  standard: 0,
  express: 12,
  'main-propre': 0,
};
