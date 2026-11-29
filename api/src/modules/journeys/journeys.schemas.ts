import { z } from 'zod';

// Validation des paramètres et du corps des routes de journeys.routes.ts
// (ADR 0006). Mêmes règles et mêmes messages qu'openapi.yaml.

export const MAX_TEXT_LENGTH = 5000;

const TEXT_REQUIRED =
  'Le champ « text » est obligatoire et ne peut pas être vide';

// z.guid() et non z.uuid() : n'importe quel 8-4-4-4-12 hexadécimal, sans
// vérifier la version de l'UUID, comme avant zod. Un identifiant bien formé
// mais inconnu donne donc une 404, pas une 400.
export const journeyIdSchema = z.guid({
  error: 'Identifiant de parcours invalide',
});

// Corps de POST /journeys/{id}/messages. Un corps absent, une liste ou un
// text qui n'est pas un texte donnent le même message qu'un texte vide.
// La longueur est mesurée après le retrait des espaces de début et de fin.
export const messageBodySchema = z.object(
  {
    text: z
      .string({ error: TEXT_REQUIRED })
      .trim()
      .min(1, { error: TEXT_REQUIRED })
      .max(MAX_TEXT_LENGTH, {
        error: `Le souvenir dépasse ${MAX_TEXT_LENGTH} caractères`,
      }),
  },
  { error: TEXT_REQUIRED },
);

// Le message renvoyé au client : celui de la première erreur
export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Requête invalide';
}
