import assert from 'node:assert/strict';
import { join } from 'node:path';
import { before, describe, it } from 'node:test';

// Lancer : npm test -w api
// config.ts lit l'environnement à l'import : on le fixe avant
process.env.AI_PROVIDER = 'cache';
process.env.DATABASE_URL ??= 'postgres://test:test@localhost:5432/test';
const { analyze, CHEMIN_CACHE, initAi, souvenirsDuCache } =
  await import('./ai.service.ts');
const { chargerCache, chercherDansCache } = await import('./ai.cache.ts');

const FIXTURE = join(import.meta.dirname, 'fixtures', 'cache-ia.json');
const FORET = 'Une forêt tropicale juste après l’averse.';

describe('analyze en mode cache', () => {
  it('refuse de démarrer sans fichier de cache', () => {
    assert.throws(
      () => initAi(join(import.meta.dirname, 'fixtures', 'absent.json')),
      /Cache de l'IA introuvable/,
    );
  });

  before(() => initAi(FIXTURE));

  it('renvoie la réponse pré-calculée d’un souvenir du cache', async () => {
    const result = await analyze(`  ${FORET.replace('’', "'")}`);
    assert.ok(!('horsCache' in result));
    assert.equal(result.source, 'cache');
    assert.equal(result.model, 'ministral-3:8b');
    assert.equal(result.analysis.signature.nom, "Fraîcheur après l'averse");
  });

  it('renvoie hors cache, avec les souvenirs du cache en suggestion', async () => {
    const result = await analyze('Une plage en Bretagne au petit matin');
    assert.deepEqual(result, {
      horsCache: true,
      suggestions: souvenirsDuCache(),
    });
    assert.equal(souvenirsDuCache().length, 2);
  });
});

// Le vrai fichier, livré par la Data/IA : l'API doit pouvoir démarrer avec
describe('le cache livré (cache/cache-ia.json)', () => {
  const cache = chargerCache(CHEMIN_CACHE);
  const reponses = cache.souvenirs.map((s) => chercherDansCache(cache, s)!);

  it('donne aux pistes une photo locale, jamais pixabay.com/get/', () => {
    for (const reponse of reponses) {
      for (const piste of reponse.pistes) {
        assert.match(
          piste.photo?.url ?? '',
          /^\/photos-cache\/\d{2}-image\.jpg$/,
        );
      }
    }
  });

  it('a 3 pistes par souvenir, sauf les n° 5, 7 et 11 (aucune)', () => {
    assert.deepEqual(
      reponses.map((r) => r.pistes.length),
      [3, 3, 3, 3, 0, 3, 0, 3, 3, 3, 0, 3, 3, 3, 3],
    );
  });
});
