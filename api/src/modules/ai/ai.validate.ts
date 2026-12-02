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

// Le niveau d'une matière, ramené à tete, coeur ou fond : sans majuscules,
// sans accents, « œ » écrit « oe » (« Tête », « Cœur », « COEUR »…).
// Renvoie undefined pour un niveau inconnu
const NIVEAUX = ['tete', 'coeur', 'fond'] as const;
export type Niveau = (typeof NIVEAUX)[number];

export function normaliserNiveau(value: unknown): Niveau | undefined {
  if (typeof value !== 'string') return undefined;
  const niveau = value
    .trim()
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
  return NIVEAUX.find((n) => n === niveau);
}

// Une adresse http(s), seule gardée pour url_fiche : le front en fait un
// lien (pas de javascript:… venu de l'IA)
function urlHttp(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'http:' || url.protocol === 'https:'
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}

// Une matière de detail_matieres. Indispensables : nom et niveau (sans
// eux, la matière ne peut être ni nommée ni placée dans la pyramide). Les
// autres champs, mal formés, prennent une valeur vide ; url_fiche n'est
// gardé que s'il est une adresse http(s)
export const matiereDetailSchema = z
  .object(
    {
      reference: z.string().catch(''),
      nom: z.string(TEXT).trim().min(1, TEXT),
      famille: z.string().catch(''),
      niveau: z.unknown().transform((value, ctx) => {
        const niveau = normaliserNiveau(value);
        if (niveau) return niveau;
        ctx.addIssue({
          code: 'custom',
          message: `niveau inconnu (attendu : ${NIVEAUX.join(', ')})`,
        });
        return z.NEVER;
      }),
      role: z.string().catch(''),
      raison: z.string().catch(''),
      sources: z.array(z.string()).catch([]),
      url_fiche: z.unknown().optional().transform(urlHttp),
    },
    OBJECT,
  )
  // Même ordre de clés que le contrat ; url_fiche absent s'il est écarté
  .transform(({ url_fiche, ...matiere }) => ({
    ...matiere,
    ...(url_fiche ? { url_fiche } : {}),
  }));

// Le detail_matieres d'une piste, tolérant : absent ou null, aucune
// matière ; autre chose qu'une liste, aucune (avec un avertissement) ; une
// matière mal formée est écartée seule (avec un avertissement). ou : la
// place de la piste dans la réponse, pour les avertissements (pistes[0])
export function parseDetailMatieres(
  value: unknown,
  ou: string,
): z.output<typeof matiereDetailSchema>[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    console.warn(
      `[ai] ${ou}.detail_matieres ignoré : liste attendue, reçu ${describe(value)}`,
    );
    return [];
  }
  return value.flatMap((brute: unknown, j) => {
    const parsed = matiereDetailSchema.safeParse(brute);
    if (parsed.success) return [parsed.data];
    const issue = parsed.error.issues[0];
    console.warn(
      `[ai] matière écartée : ${ou}.detail_matieres${formatPath([j, ...(issue?.path ?? [])])} : ${issue?.message ?? 'invalide'}`,
    );
    return [];
  });
}

// Une piste de parfum (answer.pistes). Tous les champs sont obligatoires,
// sauf la photo et detail_matieres, lus à part (ai.photos.ts,
// parseDetailMatieres) : mal formés, ils ne font pas écarter la piste.
// mot_image… est ignoré.
export const pisteSchema = z.object(
  {
    id: z.string(TEXT).trim().min(1, TEXT),
    lettre: z.string(TEXT).trim().min(1, TEXT),
    nom: z.string(TEXT).trim().min(1, TEXT),
    citation: z.string(TEXT),
    composition: z.array(roueEntrySchema, ROUE).min(1, ROUE),
    matieres: z.array(z.string(TEXT), { error: 'liste de textes attendue' }),
    photo: z.unknown().optional(),
    detail_matieres: z.unknown().optional(),
  },
  OBJECT,
);

// La piste validée, avec son detail_matieres lu par parseDetailMatieres
export type PisteBrute = Omit<
  z.output<typeof pisteSchema>,
  'detail_matieres'
> & { detail_matieres: z.output<typeof matiereDetailSchema>[] };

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
    pistes.push({
      ...parsed.data,
      detail_matieres: parseDetailMatieres(
        parsed.data.detail_matieres,
        `pistes[${i}]`,
      ),
    });
  });
  return pistes;
}
