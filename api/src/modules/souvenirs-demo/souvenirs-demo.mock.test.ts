import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { SCENARIOS } from '../ai/mock-scenarios.ts';

// Lancer : npm test -w api
// config.ts lit l'environnement à l'import : on le fixe avant. La base n'est
// pas interrogée par cette route : DATABASE_URL n'a pas à être joignable.
process.env.AI_PROVIDER = 'mock';
process.env.DATABASE_URL ??= 'postgres://test:test@localhost:5432/test';
const { createApp } = await import('../../app.ts');

describe('GET /api/souvenirs-demo en mode mock', () => {
  let server: Server;
  let base: string;
  before(async () => {
    server = createApp().listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    base = `http://localhost:${(server.address() as AddressInfo).port}/api`;
  });
  after(() => server.close());

  it('renvoie les exemples des scénarios fictifs', async () => {
    const res = await fetch(`${base}/souvenirs-demo`);
    assert.equal(res.status, 200);
    assert.deepEqual(
      await res.json(),
      SCENARIOS.map((s) => ({ texte: s.exemple })),
    );
  });
});
