import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

// Lancer : npm test -w api
// config.ts lit l'environnement à l'import : on le fixe avant. La base n'est
// pas interrogée par cette route : DATABASE_URL n'a pas à être joignable.
process.env.AI_PROVIDER = 'cache';
process.env.DATABASE_URL ??= 'postgres://test:test@localhost:5432/test';
const { createApp } = await import('../../app.ts');
const { initAi } = await import('../ai/ai.service.ts');

const FIXTURE = join(
  import.meta.dirname,
  '..',
  'ai',
  'fixtures',
  'cache-ia.json',
);

describe('GET /api/souvenirs-demo en mode cache', () => {
  let server: Server;
  let base: string;
  before(async () => {
    initAi(FIXTURE);
    server = createApp().listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    base = `http://localhost:${(server.address() as AddressInfo).port}/api`;
  });
  after(() => server.close());

  it('renvoie les souvenirs du cache', async () => {
    const res = await fetch(`${base}/souvenirs-demo`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), [
      {
        texte:
          'Le marché aux épices de Marrakech en fin de journée, le safran et la cannelle.',
      },
      { texte: 'Une forêt tropicale juste après l’averse.' },
    ]);
  });
});
