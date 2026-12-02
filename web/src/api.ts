// Appels à l'API et types, alignés sur openapi.yaml. Chemins relatifs : le
// serveur Vite relaie /api vers l'API (vite.config.ts).

export type Comprehension = {
  lieu: string;
  moment: string;
  meteo: string;
  emotion: string;
  elements: string[];
};

export type ProfilNote = {
  ingredient: string;
  reference: string;
  raison: string;
  sources: string[];
};

export type Analysis = {
  comprehension: Comprehension;
  signature: { nom: string; description: string };
  roue: { famille: string; pourcentage: number }[];
  profil?: { tete: ProfilNote[]; coeur: ProfilNote[]; fond: ProfilNote[] };
  limites_catalogue: string[];
  informations_manquantes: string[];
  brief: string;
};

export type Journey = { id: string; createdAt: string };

// Une photo qui illustre le souvenir : fichier local /photos-cache/… en mode
// cache, adresse Pixabay en mode data
export type Photo = {
  role: 'souvenir' | 'lieu' | 'moment' | 'meteo' | 'emotion' | 'element';
  mot?: string;
  url: string;
  credit: string;
  lienPixabay: string;
};

// Une piste de parfum imaginée par l'IA (Piste d'openapi.yaml). Sa photo
// est facultative : en mode cache, provisoirement, la photo principale du
// souvenir (/photos-cache/…) ; en mode data, une adresse Pixabay
export type Piste = {
  id: string;
  lettre: string;
  nom: string;
  citation: string;
  // Les familles et leur part, en pourcentage
  composition: { famille: string; pourcentage: number }[];
  // Les noms des matières du catalogue
  matieres: string[];
  photo?: { url: string; credit: string; lienPixabay: string };
  // Le détail des matières (MatiereDetail d'openapi.yaml) : facultatif,
  // pas encore affiché
  detail_matieres?: MatiereDetail[];
};

// Une matière du détail d'une piste (MatiereDetail d'openapi.yaml)
export type MatiereDetail = {
  reference: string;
  nom: string;
  famille: string;
  niveau: 'tete' | 'coeur' | 'fond';
  role: string;
  raison: string;
  sources: string[];
  // Seulement une adresse http(s)
  url_fiche?: string;
};

export type Message = {
  id: string;
  journeyId: string;
  text: string;
  createdAt: string;
  model: string;
  // L'origine de l'analyse : cache, direct (service Data/IA) ou mock
  source: 'cache' | 'direct' | 'mock';
  analysis: Analysis;
  // Liste éventuellement vide (toujours vide en mock)
  photos: Photo[];
  // Liste éventuellement vide (toujours vide en mock : le front affiche
  // alors ses pistes de démonstration, voir pistes.ts)
  pistes: Piste[];
};

// Un souvenir de démo, à proposer au client (GET /api/souvenirs-demo)
export type SouvenirDemo = { texte: string };

// code : présent sur certaines erreurs, comme hors_cache (souvenir absent
// du cache des réponses pré-calculées)
type ApiError = { status: 'error'; error: string; code?: unknown };

function isApiError(body: unknown): body is ApiError {
  return (
    typeof body === 'object' &&
    body !== null &&
    'status' in body &&
    body.status === 'error' &&
    'error' in body &&
    typeof body.error === 'string'
  );
}

// Une erreur renvoyée par l'API, avec son code HTTP (0 : API injoignable)
// et, si le corps en contient un, son code d'erreur (ex. « hors_cache »)
export class ApiRequestError extends Error {
  readonly status: number;
  readonly code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(
  method: 'GET' | 'POST',
  path: string,
  body?: unknown,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers:
        method === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiRequestError("L'API est injoignable", 0);
  }
  const data: unknown = await res.json().catch(() => null);
  if (res.ok && data !== null) return data as T;
  if (isApiError(data)) {
    const code = typeof data.code === 'string' ? data.code : undefined;
    throw new ApiRequestError(data.error, res.status, code);
  }
  throw new ApiRequestError(
    `Réponse inattendue de l'API (HTTP ${res.status})`,
    res.status,
  );
}

// POST /api/journeys
export function createJourney(): Promise<Journey> {
  return request<Journey>('POST', '/api/journeys');
}

// POST /api/journeys/{id}/messages : lent, l'IA met 20 s et plus
export function sendMessage(journeyId: string, text: string): Promise<Message> {
  return request<Message>(
    'POST',
    `/api/journeys/${encodeURIComponent(journeyId)}/messages`,
    { text },
  );
}

// GET /api/souvenirs-demo : 15 souvenirs en mode cache, les exemples des
// scénarios en modes mock et data
export function getSouvenirsDemo(): Promise<SouvenirDemo[]> {
  return request<SouvenirDemo[]>('GET', '/api/souvenirs-demo');
}
