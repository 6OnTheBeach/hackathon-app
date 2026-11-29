// L'analyse d'un souvenir, au format du champ answer du service Data/IA
// (prompt de api.py, dépôt rag-g24). Schéma Analysis d'openapi.yaml.

import type { z } from 'zod';
import type {
  analysisSchema,
  comprehensionSchema,
  profilNoteSchema,
  profilSchema,
  roueEntrySchema,
  signatureSchema,
} from './ai.validate.ts';

// Types déduits des schémas zod d'ai.validate.ts (ADR 0006) : la forme
// après validation et transformations (elements toujours en liste, listes
// et brief absents remplacés par des valeurs vides).

export type Comprehension = z.output<typeof comprehensionSchema>;

export type Signature = z.output<typeof signatureSchema>;

export type RoueEntry = z.output<typeof roueEntrySchema>;

export type ProfilNote = z.output<typeof profilNoteSchema>;

export type Profil = z.output<typeof profilSchema>;

export type Analysis = z.output<typeof analysisSchema> & {
  // Facultatif : affiché seulement s'il est présent
  profil?: Profil;
};

// Ce que renvoie un fournisseur : l'analyse et le modèle qui l'a produite
export type AnalyzeResult = { analysis: Analysis; model: string };

// Une défaillance de l'IA, attendue (injoignable, trop lente, réponse
// invalide) : la route la traduit en 502. message est montré au client ;
// le détail technique reste dans les logs.
export class AiError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'AiError';
  }
}
