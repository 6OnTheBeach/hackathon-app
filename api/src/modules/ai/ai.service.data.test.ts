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
