import { z } from 'zod';
import type { Photo, PhotoRole } from './ai.types.ts';

// Les photos de la réponse de /ask (service Data/IA) : la photo principale
// (image) et celles des mots de la compréhension (images.lieu, …,
// images.elements[n]). Une photo absente (null, non trouvée) ou mal formée
// est ignorée : les photos sont un plus, jamais une raison d'échouer.
//
//   "image": { "url_image": …, "credit": …, "url_pixabay": … },
//   "images": {
//     "lieu": { "mot": "marché Marrakech", "image": { … } },
//     "elements": [{ "mot": "épices torréfiées", "image": { … } }]
//   }

const imagePixabaySchema = z.object({
  url_image: z.string().min(1),
  credit: z.string(),
  url_pixabay: z.string().min(1),
});

export type ImagePixabay = z.output<typeof imagePixabaySchema>;

// Un mot illustré : le mot est facultatif, l'image obligatoire
const illustrationSchema = z.object({
  mot: z.string().optional().catch(undefined),
  image: imagePixabaySchema,
});

// Les rôles qui gardent leur nom : la clé dans images et dans photos
const ROLES_NOMMES = ['lieu', 'moment', 'meteo', 'emotion'] as const;

// Une photo de la réponse, repérée par sa clé : image, lieu, moment, meteo,
// emotion, element-1, element-2… (les clés de photos dans cache-ia.json)
export type PhotoTrouvee = {
  cle: string;
  role: PhotoRole;
  mot?: string;
  image: ImagePixabay;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Les photos présentes dans la réponse, dans l'ordre : souvenir, lieu,
// moment, meteo, emotion, puis les éléments
export function photosDeLaReponse(reponse: {
  image?: unknown;
  images?: unknown;
}): PhotoTrouvee[] {
  const trouvees: PhotoTrouvee[] = [];

  const principale = imagePixabaySchema.safeParse(reponse.image);
  if (principale.success) {
    trouvees.push({ cle: 'image', role: 'souvenir', image: principale.data });
  }

  const images = isRecord(reponse.images) ? reponse.images : {};
  for (const role of ROLES_NOMMES) {
    const parsed = illustrationSchema.safeParse(images[role]);
    if (parsed.success) trouvees.push({ cle: role, role, ...parsed.data });
  }

  const elements = Array.isArray(images.elements) ? images.elements : [];
  elements.forEach((element: unknown, i) => {
    const parsed = illustrationSchema.safeParse(element);
    if (parsed.success) {
      trouvees.push({
        cle: `element-${i + 1}`,
        role: 'element',
        ...parsed.data,
      });
    }
  });

  return trouvees;
}

// Au format Photo d'openapi.yaml, à l'adresse donnée (Pixabay en mode data,
// /photos-cache/… en mode cache)
export function versPhoto(trouvee: PhotoTrouvee, url: string): Photo {
  return {
    role: trouvee.role,
    ...(trouvee.mot ? { mot: trouvee.mot } : {}),
    url,
    credit: trouvee.image.credit,
    lienPixabay: trouvee.image.url_pixabay,
  };
}

// Mode data : les photos à leur adresse Pixabay
export function photosPixabay(reponse: {
  image?: unknown;
  images?: unknown;
}): Photo[] {
  return photosDeLaReponse(reponse).map((t) => versPhoto(t, t.image.url_image));
}
