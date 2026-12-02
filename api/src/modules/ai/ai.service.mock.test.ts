import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// Lancer : npm test -w api
// config.ts lit l'environnement à l'import : on le fixe avant
process.env.AI_PROVIDER = 'mock';
process.env.DATABASE_URL ??= 'postgres://test:test@localhost:5432/test';
const { analyze } = await import('./ai.service.ts');

describe('analyze en mode mock', () => {
  it('renvoie source mock, sans photos ni pistes', async () => {
    const result = await analyze('Une plage en Bretagne');
    assert.ok(!('horsCache' in result));
    assert.equal(result.source, 'mock');
    assert.equal(result.model, 'mock');
    assert.deepEqual(result.photos, []);
    assert.deepEqual(result.pistes, []);
  });
});
