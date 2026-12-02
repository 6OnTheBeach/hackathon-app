// L'analyse d'un souvenir, au format du champ answer du service Data/IA
// (prompt de api.py, dépôt rag-g24). Schéma Analysis d'openapi.yaml.

import type { z } from 'zod';
import type {
  analysisSchema,
  comprehensionSchema,
  matiereDetailSchema,
  PisteBrute,
  profilNoteSchema,
  profilSchema,
  roueEntrySchema,
  signatureSchema,
} from './ai.validate.ts';

// Types déduits des schémas zod d'ai.validate.ts (ADR 0006) : la forme
// après validation et transformations (elements toujours en liste ; listes,
// brief et champs texte de comprehension absents remplacés par des valeurs
// vides).

export type Comprehension = z.output<typeof comprehensionSchema>;

export type Signature = z.output<typeof signatureSchema>;

export type RoueEntry = z.output<typeof roueEntrySchema>;

export type ProfilNote = z.output<typeof profilNoteSchema>;

export type Profil = z.output<typeof profilSchema>;

// Une matière du détail d'une piste (MatiereDetail d'openapi.yaml) : niveau
// ramené à tete, coeur ou fond ; url_fiche seulement en http(s)
export type MatiereDetail = z.output<typeof matiereDetailSchema>;

export type Analysis = z.output<typeof analysisSchema> & {
  // Facultatif : affiché seulement s'il est présent
  profil?: Profil;
};

// L'origine de l'analyse (Message.source d'openapi.yaml) : réponse
// pré-calculée (cache), service Data/IA appelé à l'instant (direct), ou
// réponse simulée (mock)
export type AiSource = 'cache' | 'direct' | 'mock';

// Ce que la photo illustre (Photo.role d'openapi.yaml)
export type PhotoRole =
  'souvenir' | 'lieu' | 'moment' | 'meteo' | 'emotion' | 'element';

// Une photo qui illustre le souvenir (Photo d'openapi.yaml)
export type Photo = {
  role: PhotoRole;
  mot?: string;
  url: string;
  credit: string;
  lienPixabay: string;
};

// La photo d'une piste (PhotoPiste d'openapi.yaml)
export type PhotoPiste = {
  url: string;
  credit: string;
  lienPixabay: string;
};

// Une piste de parfum (Piste d'openapi.yaml) : la piste validée par
// pisteSchema, avec son détail des matières (toujours une liste, au pire
// vide) et sa photo à son adresse finale (facultative)
export type Piste = Omit<PisteBrute, 'photo'> & { photo?: PhotoPiste };

// Ce que renvoie analyze : l'analyse, le modèle qui l'a produite, son
// origine, les photos qui l'illustrent et les pistes de parfum (non
// enregistrées en base, comme les photos)
export type AnalyzeResult = {
  analysis: Analysis;
  model: string;
  source: AiSource;
  photos: Photo[];
  pistes: Piste[];
};

// Mode cache : le souvenir n'est pas dans le cache. Pas une défaillance de
// l'IA : la route le traduit en 422, avec les souvenirs du cache à proposer.
export type HorsCache = { horsCache: true; suggestions: string[] };

// Une défaillance de l'IA, attendue (injoignable, trop lente, réponse
// invalide) : la route la traduit en 502. message est montré au client ;
// le détail technique reste dans les logs.
export class AiError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'AiError';
  }
}
