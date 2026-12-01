import { join } from 'node:path';
import { config } from '../../config.ts';
import { chargerCache, chercherDansCache, type CacheIa } from './ai.cache.ts';
import { askDataAi } from './ai.data.ts';
import { analyzeMock } from './ai.mock.ts';
import {
  photoPisteDirect,
  photosPixabay,
  pisteAvecPhoto,
} from './ai.photos.ts';
import {
  AiError,
  type AiSource,
  type AnalyzeResult,
  type HorsCache,
  type Photo,
  type Piste,
} from './ai.types.ts';
import { parseAnalysis, parsePistes } from './ai.validate.ts';

// Le fichier du cache, à côté de ce module : src/modules/ai/cache en dev,
// dist/modules/ai/cache une fois compilé (dossier copié par npm run build)
export const CHEMIN_CACHE = join(import.meta.dirname, 'cache', 'cache-ia.json');

// Le cache, chargé par initAi au démarrage (mode cache seulement)
let cache: CacheIa | undefined;

// À appeler au démarrage, avant de servir des requêtes. En mode cache, lit et
// valide le fichier du cache ; lève une Error au message clair s'il est
// absent ou invalide. Sans effet dans les autres modes.
export function initAi(chemin: string = CHEMIN_CACHE): void {
  if (config.ai.provider !== 'cache') return;
  cache = chargerCache(chemin);
  console.log(
    `[ai] cache chargé : ${cache.souvenirs.length} souvenir(s), modèle ${cache.model}, prompt ${cache.versionPrompt}`,
  );
}

function cacheCharge(): CacheIa {
  if (!cache) {
    throw new Error("Cache de l'IA non chargé : appelez initAi au démarrage");
  }
  return cache;
}

// Mode cache : les souvenirs dont l'analyse est pré-calculée
export function souvenirsDuCache(): string[] {
  return [...cacheCharge().souvenirs];
}

// Analyse un souvenir avec le fournisseur choisi par AI_PROVIDER, et vérifie
// le format de la réponse. Lève une AiError (message lisible) si l'IA est
// injoignable, trop lente, ou si sa réponse est invalide. En mode cache,
// renvoie HorsCache si le souvenir n'est pas dans le cache.
export async function analyze(
  text: string,
): Promise<AnalyzeResult | HorsCache> {
  if (config.ai.provider === 'cache') {
    const c = cacheCharge();
    return (
      chercherDansCache(c, text) ?? {
        horsCache: true,
        suggestions: [...c.souvenirs],
      }
    );
  }

  let raw: { answer: unknown; model: string };
  let source: AiSource;
  let photos: Photo[];
  if (config.ai.provider === 'data' && config.ai.dataUrl) {
    const reponse = await askDataAi(
      config.ai.dataUrl,
      text,
      config.ai.timeoutMs,
      config.ai.dataKey,
    );
    raw = reponse;
    source = 'direct';
    photos = photosPixabay(reponse);
  } else {
    raw = await analyzeMock(text);
    source = 'mock';
    photos = [];
  }

  // api.py renvoie le texte brut du modèle quand ce n'est pas du JSON
  if (typeof raw.answer === 'string') {
    throw new AiError(
      "L'IA n'a pas renvoyé d'analyse structurée (JSON invalide) : réessayez",
      { cause: raw.answer },
    );
  }
  const parsed = parseAnalysis(raw.answer);
  if (!parsed.ok) {
    throw new AiError("L'IA a renvoyé une analyse dans un format inattendu", {
      cause: parsed.problems,
    });
  }
  // Mode data : les pistes du service, avec la photo qu'il fournit ; une
  // piste mal formée est écartée seule, l'analyse n'échoue pas. Mode mock :
  // aucune (le front affiche ses pistes de démonstration)
  const pistes: Piste[] =
    source === 'direct'
      ? parsePistes((raw.answer as Record<string, unknown>).pistes).map(
          (piste) => pisteAvecPhoto(piste, photoPisteDirect(piste.photo)),
        )
      : [];
  return {
    analysis: parsed.analysis,
    model: raw.model,
    source,
    photos,
    pistes,
  };
}
