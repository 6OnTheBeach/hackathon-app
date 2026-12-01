import { z } from 'zod';
import type { Analysis, Profil } from './ai.types.ts';

// Vérifie, avec zod (ADR 0006), que l'answer de l'IA a le format attendu
// (Analysis). Obligatoires : comprehension, signature, roue. Facultatif :
// profil (ignoré s'il est mal formé). Absents : listes vides, brief vide et
// champs texte de comprehension vides.
// Renvoie l'analyse, ou la liste des problèmes trouvés.
// Les types d'ai.types.ts sont déduits de ces schémas (z.output).

type Result =
  { ok: true; analysis: Analysis } | { ok: false; problems: string[] };

const TEXT = { error: 'texte attendu' };
const OBJECT = { error: 'objet attendu' };
const ROUE = { error: 'liste non vide attendue' };

// Le modèle omet parfois un champ dont le souvenir ne parle pas (pas de
// météo, par exemple) : absent ou mal formé, il vaut ""
const OPTIONAL_TEXT = z.string().catch('');

// Les petits modèles respectent mal ce champ : on le rend tolérant.
// Un texte est découpé sur les virgules ; une liste voit chaque élément
// converti en texte ; toute autre forme donne une liste vide (avec un
// avertissement dans les logs).
export function parseElements(value: unknown): string[] {
  if (typeof value === 'string') return clean(value.split(','));
  if (Array.isArray(value)) return clean(value.map(toText));
  console.warn(
    `[ai] comprehension.elements ignoré : liste de textes attendue, reçu ${describe(value)}`,
  );
  return [];
}

function toText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    // {"nom": "sable", "detail": "chaud"} → "sable chaud"
    return Object.values(value)
      .filter((v) => ['string', 'number', 'boolean'].includes(typeof v))
      .map(String)
      .join(' ');
  }
  return '';
}

function clean(texts: string[]): string[] {
  return texts.map((t) => t.trim()).filter((t) => t !== '');
}

function describe(value: unknown): string {
  if (value === undefined) return 'rien';
  if (value === null) return 'null';
  return typeof value;
}

export const comprehensionSchema = z.object(
  {
    lieu: OPTIONAL_TEXT,
    moment: OPTIONAL_TEXT,
    meteo: OPTIONAL_TEXT,
    emotion: OPTIONAL_TEXT,
    // Tolérant : optional() fait accepter la clé absente, et la
    // transformation est appelée aussi dans ce cas (elle renvoie [])
    elements: z.unknown().optional().transform(parseElements),
  },
  OBJECT,
);

export const signatureSchema = z.object(
  { nom: z.string(TEXT), description: z.string(TEXT) },
  OBJECT,
);

// z.number() refuse aussi NaN et l'infini
export const roueEntrySchema = z.object(
  {
    famille: z.string(TEXT),
    pourcentage: z.number({ error: 'nombre attendu' }),
  },
  OBJECT,
);

// Seul ingredient est obligatoire ; les autres champs mal formés prennent
// une valeur vide
export const profilNoteSchema = z.object({
  ingredient: z.string(),
  reference: z.string().catch(''),
  raison: z.string().catch(''),
  sources: z.array(z.string()).catch([]),
});

// Une liste absente ou null vaut [] ; une note mal formée invalide la liste
const notesSchema = z
  .array(profilNoteSchema)
  .nullish()
  .transform((notes) => notes ?? []);

export const profilSchema = z.object({
  tete: notesSchema,
  coeur: notesSchema,
  fond: notesSchema,
});

// La réponse sans le profil, analysé à part par parseProfil
export const analysisSchema = z.object(
  {
    comprehension: comprehensionSchema,
    signature: signatureSchema,
    roue: z.array(roueEntrySchema, ROUE).min(1, ROUE),
    limites_catalogue: z.array(z.string()).catch([]),
    informations_manquantes: z.array(z.string()).catch([]),
    brief: z.string().catch(''),
  },
  OBJECT,
);

// Le profil est facultatif : une note mal formée invalide tout le profil,
// qui est alors simplement omis (avec un avertissement dans les logs)
function parseProfil(value: unknown): Profil | undefined {
  if (value === undefined || value === null) return undefined;
  const parsed = profilSchema.safeParse(value);
  if (parsed.success) return parsed.data;
  const isObject =
    typeof value === 'object' && value !== null && !Array.isArray(value);
  console.warn(
    `[ai] profil ignoré : ${isObject ? 'notes mal formées' : 'objet attendu'}`,
  );
  return undefined;
}

// ['roue', 0, 'pourcentage'] → « roue[0].pourcentage » ; [] → « answer »
function formatPath(path: PropertyKey[]): string {
  if (path.length === 0) return 'answer';
  return path
    .map((key, i) =>
      typeof key === 'number'
        ? `[${key}]`
        : `${i === 0 ? '' : '.'}${String(key)}`,
    )
    .join('');
}

export function parseAnalysis(answer: unknown): Result {
  if (typeof answer === 'string') {
    return {
      ok: false,
      problems: [
        "answer est un texte : le modèle n'a pas renvoyé un JSON valide",
      ],
    };
  }

  const parsed = analysisSchema.safeParse(answer);
  if (!parsed.success) {
    return {
      ok: false,
      problems: parsed.error.issues.map(
        (issue) => `${formatPath(issue.path)} : ${issue.message}`,
      ),
    };
  }

  // Second temps : le profil n'est lu (et son avertissement émis) que si
  // le reste de la réponse est valide
  const profil = parseProfil((answer as Record<string, unknown>).profil);
  const data = parsed.data;
  // Même ordre des clés qu'avant zod ; profil absent s'il est ignoré
  return {
    ok: true,
    analysis: {
      comprehension: data.comprehension,
      signature: data.signature,
      roue: data.roue,
      ...(profil ? { profil } : {}),
      limites_catalogue: data.limites_catalogue,
      informations_manquantes: data.informations_manquantes,
      brief: data.brief,
    },
  };
}

// Une piste de parfum (answer.pistes). Tous les champs sont obligatoires,
// sauf la photo, lue à part (ai.photos.ts) : une photo mal formée ne fait
// pas écarter la piste. detail_matieres, mot_image… sont ignorés.
export const pisteSchema = z.object(
  {
    id: z.string(TEXT).trim().min(1, TEXT),
    lettre: z.string(TEXT).trim().min(1, TEXT),
    nom: z.string(TEXT).trim().min(1, TEXT),
    citation: z.string(TEXT),
    composition: z.array(roueEntrySchema, ROUE).min(1, ROUE),
    matieres: z.array(z.string(TEXT), { error: 'liste de textes attendue' }),
    photo: z.unknown().optional(),
  },
  OBJECT,
);

export type PisteBrute = z.output<typeof pisteSchema>;

// Les pistes de l'answer, tolérant comme la compréhension : absentes ou
// null, aucune ; autre chose qu'une liste, aucune (avec un avertissement).
// Une piste mal formée, ou dont l'id est déjà pris, est écartée seule (avec
// un avertissement) : les autres sont gardées, l'analyse n'échoue pas.
export function parsePistes(value: unknown): PisteBrute[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    console.warn(
      `[ai] pistes ignorées : liste attendue, reçu ${describe(value)}`,
    );
    return [];
  }
  const pistes: PisteBrute[] = [];
  value.forEach((brute: unknown, i) => {
    const parsed = pisteSchema.safeParse(brute);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const ou = issue ? formatPath([i, ...issue.path]) : `[${i}]`;
      console.warn(
        `[ai] piste écartée : pistes${ou} : ${issue?.message ?? 'invalide'}`,
      );
      return;
    }
    if (pistes.some((p) => p.id === parsed.data.id)) {
      console.warn(
        `[ai] piste écartée : pistes[${i}].id : « ${parsed.data.id} » en double`,
      );
      return;
    }
    pistes.push(parsed.data);
  });
  return pistes;
}
