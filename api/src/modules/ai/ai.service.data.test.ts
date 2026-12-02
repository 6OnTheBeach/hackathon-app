import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { SCENARIOS } from './mock-scenarios.ts';

// Lancer : npm test -w api
// config.ts lit l'environnement à l'import : on le fixe avant
process.env.AI_PROVIDER = 'data';
process.env.DATA_AI_URL = 'http://data-ia.test:8000';
process.env.DATABASE_URL ??= 'postgres://test:test@localhost:5432/test';
const { analyze } = await import('./ai.service.ts');

const image = {
  url_image: 'https://cdn.pixabay.com/photo/plage.jpg',
  credit: 'Photo : Yann sur Pixabay',
  url_pixabay: 'https://pixabay.com/photos/plage-1/',
};

describe('analyze en mode data', () => {
  afterEach(() => mock.restoreAll());

  it('renvoie source direct, avec les photos Pixabay du service', async () => {
    // Le service Data/IA, simulé : la réponse de POST /ask
    const fetch = mock.method(globalThis, 'fetch', async () =>
      Response.json({
        statut: 'ok',
        answer: SCENARIOS[1]!.answer,
        model: 'ministral-3:8b',
        sources: [],
        image,
        images: { lieu: { mot: 'plage', image }, elements: [] },
      }),
    );
    const result = await analyze('Une plage en Bretagne');
    assert.equal(fetch.mock.callCount(), 1);
    assert.equal(
      fetch.mock.calls[0]!.arguments[0],
      'http://data-ia.test:8000/ask',
    );
    assert.ok(!('horsCache' in result));
    assert.equal(result.source, 'direct');
    assert.equal(result.model, 'ministral-3:8b');
    assert.deepEqual(result.photos, [
      {
        role: 'souvenir',
        url: image.url_image,
        credit: image.credit,
        lienPixabay: image.url_pixabay,
      },
      {
        role: 'lieu',
        mot: 'plage',
        url: image.url_image,
        credit: image.credit,
        lienPixabay: image.url_pixabay,
      },
    ]);
  });
});

describe('analyze en mode data, les pistes', () => {
  afterEach(() => mock.restoreAll());

  const photoPiste = {
    requete: 'pétales',
    url_image: 'https://pixabay.com/get/piste_640.jpg',
    url_grande: 'https://pixabay.com/get/piste_1280.jpg',
    credit: 'Photo : Zoé sur Pixabay',
    url_pixabay: 'https://pixabay.com/fr/photos/petales-9/',
  };
  const piste = (lettre: string, champs: Record<string, unknown> = {}) => ({
    id: `p9-${lettre}`,
    lettre,
    nom: `Piste ${lettre}`,
    citation: 'Une citation.',
    composition: [{ famille: 'Marine', pourcentage: 100 }],
    matieres: ['Ultrazur™'],
    detail_matieres: [],
    photo: photoPiste,
    ...champs,
  });

  it('renvoie les pistes du service, avec la photo qu’il fournit', async () => {
    mock.method(console, 'warn', () => {});
    mock.method(globalThis, 'fetch', async () =>
      Response.json({
        answer: {
          ...SCENARIOS[1]!.answer,
          pistes: [
            piste('A'),
            piste('B', { matieres: 'Ultrazur™' }),
            piste('C', { photo: null }),
          ],
          limites_pistes: [],
        },
        model: 'ministral-3:8b',
      }),
    );
    const result = await analyze('Une plage en Bretagne');
    assert.ok(!('horsCache' in result));
    // B est mal formée : écartée seule ; C n'a pas de photo
    assert.deepEqual(result.pistes, [
      {
        id: 'p9-A',
        lettre: 'A',
        nom: 'Piste A',
        citation: 'Une citation.',
        composition: [{ famille: 'Marine', pourcentage: 100 }],
        matieres: ['Ultrazur™'],
        photo: {
          url: photoPiste.url_image,
          credit: photoPiste.credit,
          lienPixabay: photoPiste.url_pixabay,
        },
        // Le service n'en a pas envoyé : une liste vide
        detail_matieres: [],
      },
      {
        id: 'p9-C',
        lettre: 'C',
        nom: 'Piste C',
        citation: 'Une citation.',
        composition: [{ famille: 'Marine', pourcentage: 100 }],
        matieres: ['Ultrazur™'],
        detail_matieres: [],
      },
    ]);
  });
});
