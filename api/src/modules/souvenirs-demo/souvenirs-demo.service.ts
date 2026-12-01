import { config } from '../../config.ts';
import { souvenirsDuCache } from '../ai/ai.service.ts';
import { SCENARIOS } from '../ai/mock-scenarios.ts';

// Schéma de la réponse de GET /souvenirs-demo (openapi.yaml)
export type SouvenirDemo = { texte: string };

// En mode cache, les souvenirs du cache (leur analyse est pré-calculée) ; en
// modes mock et data, les souvenirs d'exemple des scénarios fictifs
export function listerSouvenirsDemo(): SouvenirDemo[] {
  const textes =
    config.ai.provider === 'cache'
      ? souvenirsDuCache()
      : SCENARIOS.map((s) => s.exemple);
  return textes.map((texte) => ({ texte }));
}
