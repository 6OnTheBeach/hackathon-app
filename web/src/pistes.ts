import type { Message, Piste } from './api.ts';
import { pistesPour, type PisteDemo } from './mocks/pistes.ts';

// La source unique des pistes du parcours (écrans Pistes, Livraison,
// Confirmation, et le choix par défaut d'App.tsx) : les pistes de l'analyse,
// renvoyées par l'API ; en mode mock (source « mock », l'API n'en renvoie
// pas), les pistes de démonstration de mocks/pistes.ts.

// Une piste prête à afficher : sa photo (facultative) et son crédit, quelle
// que soit son origine
export type PisteAffichee = Omit<Piste, 'photo'> & {
  image?: string;
  credit?: { texte: string; lien: string };
};

export type PistesDuSouvenir = {
  pistes: PisteAffichee[];
  // Pistes de démonstration : l'écran le signale
  simulees: boolean;
};

function depuisApi({ photo, ...piste }: Piste): PisteAffichee {
  return photo
    ? {
        ...piste,
        image: photo.url,
        credit: { texte: photo.credit, lien: photo.lienPixabay },
      }
    : piste;
}

function depuisDemo({ photo, ...piste }: PisteDemo): PisteAffichee {
  return { ...piste, image: photo };
}

// Les pistes de l'analyse affichée
export function pistesDuSouvenir(analyse: {
  source: Message['source'];
  signature: string;
  pistes: Piste[];
}): PistesDuSouvenir {
  if (analyse.source === 'mock') {
    return {
      pistes: pistesPour(analyse.signature).map(depuisDemo),
      simulees: true,
    };
  }
  return { pistes: analyse.pistes.map(depuisApi), simulees: false };
}
