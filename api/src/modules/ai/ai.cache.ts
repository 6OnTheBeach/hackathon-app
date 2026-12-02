import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { z } from 'zod';
import {
  photoPisteCache,
  photosDeLaReponse,
  pisteAvecPhoto,
  versPhoto,
} from './ai.photos.ts';
import type { AnalyzeResult } from './ai.types.ts';
import { parseAnalysis, parsePistes } from './ai.validate.ts';

// Fournisseur cache (AI_PROVIDER=cache) : des réponses pré-calculées par la
// Data/IA (script generer_cache.py de leur dépôt), lues au démarrage dans
// cache-ia.json. Autonome, comme le mock : ne contacte jamais le service.
// Les photos sont dans web/public/photos-cache/, servies avec le front.
// Les pistes de chaque réponse (answer.pistes) n'ont pas de fichier : elles
// reprennent la photo du souvenir (photoPisteCache, ai.photos.ts).

// L'adresse locale des photos (web/public/photos-cache/ côté front)
const PHOTOS_URL = '/photos-cache';

// Une clé de photos : image, lieu, moment, meteo, emotion, element-1…
const CLE_PHOTO = /^(image|lieu|moment|meteo|emotion|element-[1-9]\d*)$/;

// Le format de cache-ia.json (ADR 0006). reponse est la réponse complète de
// /ask : seuls answer, image et images sont lus, le reste est ignoré.
export const cacheFileSchema = z.object({
  model: z.string().min(1),
  version_prompt: z.string().min(1),
  genere_le: z.string(),
  entrees: z
    .array(
      z.object({
        souvenir: z.string().trim().min(1),
        reponse: z.object({
          answer: z.unknown(),
          image: z.unknown().optional(),
          images: z.unknown().optional(),
        }),
        // Une photo non trouvée ou non téléchargée n'y figure pas
        // Les clés sont vérifiées à part : zod remplacerait le message d'une
        // clé refusée par le sien (« Invalid key in record »)
        photos: z
          .record(z.string(), z.string().min(1))
          .superRefine((photos, ctx) => {
            for (const cle of Object.keys(photos)) {
              if (!CLE_PHOTO.test(cle)) {
                ctx.addIssue({
                  code: 'custom',
                  path: [cle],
                  message: 'clé de photo inconnue (image, lieu, element-1…)',
                });
              }
            }
          }),
      }),
    )
    .min(1, { error: 'au moins un souvenir attendu' }),
});

// Le cache chargé : les analyses, par clé, et les souvenirs à proposer
export type CacheIa = {
  model: string;
  versionPrompt: string;
  souvenirs: string[];
  reponses: Map<string, AnalyzeResult>;
};

// Deux façons d'écrire le même souvenir donnent la même clé : espaces de
// début et de fin retirés, espaces multiples réduits à un, minuscules,
// Unicode NFC, apostrophe typographique (’) remplacée par l'apostrophe droite
export function normaliserSouvenir(texte: string): string {
  return texte
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .normalize('NFC')
    .replaceAll('’', "'");
}

// SHA-256 du souvenir normalisé, du modèle et de la version du prompt : une
// réponse produite par un autre modèle ou un autre prompt ne correspond pas
export function cleCache(
  souvenir: string,
  model: string,
  versionPrompt: string,
): string {
  return createHash('sha256')
    .update(`${normaliserSouvenir(souvenir)}\n${model}\n${versionPrompt}`)
    .digest('hex');
}

// ['entrees', 0, 'photos'] → « entrees[0].photos »
function formatPath(path: PropertyKey[]): string {
  return path
    .map((key, i) =>
      typeof key === 'number'
        ? `[${key}]`
        : `${i === 0 ? '' : '.'}${String(key)}`,
    )
    .join('');
}

// Lit et valide le fichier du cache, puis prépare chaque réponse (analyse
// validée par parseAnalysis, photos à leur adresse locale, pistes validées
// par parsePistes : une piste mal formée est écartée seule). Lève une Error
// au message clair si le fichier est absent, illisible ou invalide : l'API
// refuse alors de démarrer.
export function chargerCache(chemin: string): CacheIa {
  const invalide = (detail: string) =>
    new Error(`Cache de l'IA invalide (${chemin}) : ${detail}`);

  let contenu: string;
  try {
    contenu = readFileSync(chemin, 'utf8');
  } catch (err) {
    throw new Error(
      `Cache de l'IA introuvable : ${chemin} (AI_PROVIDER=cache). Ajoutez le fichier cache-ia.json généré par la Data/IA, ou choisissez AI_PROVIDER=mock`,
      { cause: err },
    );
  }

  let json: unknown;
  try {
    json = JSON.parse(contenu);
  } catch (err) {
    throw invalide(`JSON mal formé (${(err as Error).message})`);
  }

  const parsed = cacheFileSchema.safeParse(json);
  if (!parsed.success) {
    const problemes = parsed.error.issues.map(
      (issue) => `${formatPath(issue.path) || 'racine'} : ${issue.message}`,
    );
    throw invalide(problemes.join(' ; '));
  }
  const fichier = parsed.data;

  const reponses = new Map<string, AnalyzeResult>();
  fichier.entrees.forEach((entree, i) => {
    const ou = `entrees[${i}]`;

    const analyse = parseAnalysis(entree.reponse.answer);
    if (!analyse.ok) {
      throw invalide(`${ou}.reponse.answer : ${analyse.problems.join(' ; ')}`);
    }

    // Les photos de la réponse qui ont un fichier ; un fichier sans photo
    // correspondante dans la réponse (crédit, lien Pixabay) est une erreur
    const trouvees = photosDeLaReponse(entree.reponse);
    for (const cle of Object.keys(entree.photos)) {
      if (!trouvees.some((t) => t.cle === cle)) {
        throw invalide(
          `${ou}.photos.${cle} : pas d'image correspondante dans la réponse (url_image, credit, url_pixabay)`,
        );
      }
    }
    const photos = trouvees.flatMap((t) => {
      const fichierPhoto = entree.photos[t.cle];
      return fichierPhoto
        ? [versPhoto(t, `${PHOTOS_URL}/${posix.basename(fichierPhoto)}`)]
        : [];
    });

    const photoPiste = photoPisteCache(photos);
    const pistes = parsePistes(
      (entree.reponse.answer as Record<string, unknown>).pistes,
    ).map((piste) => pisteAvecPhoto(piste, photoPiste));

    const cle = cleCache(
      entree.souvenir,
      fichier.model,
      fichier.version_prompt,
    );
    if (reponses.has(cle)) {
      throw invalide(`${ou}.souvenir : souvenir en double`);
    }
    reponses.set(cle, {
      analysis: analyse.analysis,
      model: fichier.model,
      source: 'cache',
      photos,
      pistes,
    });
  });

  return {
    model: fichier.model,
    versionPrompt: fichier.version_prompt,
    souvenirs: fichier.entrees.map((e) => e.souvenir),
    reponses,
  };
}

// La réponse pré-calculée pour ce souvenir, ou undefined s'il n'est pas
// dans le cache. Une copie : l'appelant peut la modifier sans altérer le cache.
export function chercherDansCache(
  cache: CacheIa,
  texte: string,
): AnalyzeResult | undefined {
  const reponse = cache.reponses.get(
    cleCache(texte, cache.model, cache.versionPrompt),
  );
  return reponse && structuredClone(reponse);
}
