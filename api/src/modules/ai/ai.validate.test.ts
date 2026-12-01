import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { parseAnalysis, parsePistes } from './ai.validate.ts';

// Lancer : npm test -w api

function answerWith(elements: unknown): Record<string, unknown> {
  return {
    comprehension: {
      lieu: 'plage',
      moment: 'été',
      meteo: 'soleil',
      emotion: 'joie',
      ...(elements === undefined ? {} : { elements }),
    },
    signature: { nom: 'Été salé', description: 'Une plage en août' },
    roue: [{ famille: 'Aquatique', pourcentage: 100 }],
  };
}

function elementsOf(answer: unknown): string[] {
  const result = parseAnalysis(answer);
  assert.ok(result.ok, JSON.stringify(result));
  return result.analysis.comprehension.elements;
}

describe('comprehension.elements', () => {
  let warn: ReturnType<typeof mock.method>;
  beforeEach(() => {
    warn = mock.method(console, 'warn', () => {});
  });
  afterEach(() => {
    warn.mock.restore();
  });

  it('garde une liste de textes telle quelle', () => {
    assert.deepEqual(elementsOf(answerWith(['sable', 'sel'])), [
      'sable',
      'sel',
    ]);
    assert.equal(warn.mock.callCount(), 0);
  });

  it('découpe un texte sur les virgules', () => {
    assert.deepEqual(elementsOf(answerWith('sable chaud, sel ,, crème')), [
      'sable chaud',
      'sel',
      'crème',
    ]);
    assert.equal(warn.mock.callCount(), 0);
  });

  it("convertit une liste d'objets en textes", () => {
    const elements = [
      { nom: 'sable', detail: 'chaud' },
      { element: 'sel' },
      { vide: null },
    ];
    assert.deepEqual(elementsOf(answerWith(elements)), ['sable chaud', 'sel']);
    assert.equal(warn.mock.callCount(), 0);
  });

  it('convertit une liste de valeurs en textes', () => {
    assert.deepEqual(elementsOf(answerWith([42, true, ' pin ', null])), [
      '42',
      'true',
      'pin',
    ]);
    assert.equal(warn.mock.callCount(), 0);
  });

  it('donne une liste vide, avec un avertissement, si le champ est absent', () => {
    assert.deepEqual(elementsOf(answerWith(undefined)), []);
    assert.equal(warn.mock.callCount(), 1);
  });

  it('donne une liste vide, avec un avertissement, pour une autre forme', () => {
    assert.deepEqual(elementsOf(answerWith({ a: 'sable' })), []);
    assert.deepEqual(elementsOf(answerWith(12)), []);
    assert.equal(warn.mock.callCount(), 2);
  });
});

describe('comprehension : lieu, moment, meteo et emotion', () => {
  it('accepte une analyse sans meteo, avec meteo vide', () => {
    const answer = answerWith(['sable']);
    const comprehension = answer.comprehension as Record<string, unknown>;
    delete comprehension.meteo;
    const result = parseAnalysis(answer);
    assert.ok(result.ok, JSON.stringify(result));
    assert.equal(result.analysis.comprehension.meteo, '');
    assert.equal(result.analysis.comprehension.lieu, 'plage');
  });

  it('accepte une analyse sans aucun des quatre champs, avec quatre textes vides', () => {
    const answer = {
      ...answerWith(['sable']),
      comprehension: { elements: ['sable'] },
    };
    const result = parseAnalysis(answer);
    assert.ok(result.ok, JSON.stringify(result));
    const { lieu, moment, meteo, emotion, elements } =
      result.analysis.comprehension;
    assert.deepEqual([lieu, moment, meteo, emotion], ['', '', '', '']);
    assert.deepEqual(elements, ['sable']);
  });

  it('rejette une analyse sans comprehension', () => {
    const answer: Record<string, unknown> = answerWith(['sable']);
    delete answer.comprehension;
    const result = parseAnalysis(answer);
    assert.equal(result.ok, false);
    assert.ok(
      !result.ok && result.problems.includes('comprehension : objet attendu'),
    );
  });
});

describe('signature et roue restent strictes', () => {
  it('rejette une signature sans nom', () => {
    const answer = {
      ...answerWith(['sable']),
      signature: { description: 'x' },
    };
    const result = parseAnalysis(answer);
    assert.equal(result.ok, false);
    assert.ok(
      !result.ok && result.problems.includes('signature.nom : texte attendu'),
    );
  });

  it('rejette une roue vide', () => {
    const answer = { ...answerWith(['sable']), roue: [] };
    const result = parseAnalysis(answer);
    assert.equal(result.ok, false);
    assert.ok(
      !result.ok && result.problems.includes('roue : liste non vide attendue'),
    );
  });

  it('rejette un pourcentage qui n’est pas un nombre', () => {
    const answer = {
      ...answerWith(['sable']),
      roue: [{ famille: 'Boisé', pourcentage: '40' }],
    };
    const result = parseAnalysis(answer);
    assert.equal(result.ok, false);
  });
});

function piste(id: string, champs: Record<string, unknown> = {}) {
  return {
    id,
    lettre: id.slice(-1),
    nom: `Piste ${id}`,
    citation: 'Une citation.',
    composition: [
      { famille: 'Green', pourcentage: 60 },
      { famille: 'Floral', pourcentage: 40 },
    ],
    matieres: ['Stemone™', 'Jasmonyl™'],
    detail_matieres: [{ nom: 'Stemone™' }],
    mot_image: 'pétales',
    ...champs,
  };
}

describe('parsePistes', () => {
  let warn: ReturnType<typeof mock.method>;
  beforeEach(() => {
    warn = mock.method(console, 'warn', () => {});
  });
  afterEach(() => {
    warn.mock.restore();
  });

  it('garde les pistes valides, sans detail_matieres ni mot_image', () => {
    const photo = { url_image: 'https://pixabay.com/get/a.jpg' };
    const pistes = parsePistes([piste('p1-A', { photo }), piste('p1-B')]);
    assert.deepEqual(pistes, [
      {
        id: 'p1-A',
        lettre: 'A',
        nom: 'Piste p1-A',
        citation: 'Une citation.',
        composition: [
          { famille: 'Green', pourcentage: 60 },
          { famille: 'Floral', pourcentage: 40 },
        ],
        matieres: ['Stemone™', 'Jasmonyl™'],
        photo,
      },
      {
        id: 'p1-B',
        lettre: 'B',
        nom: 'Piste p1-B',
        citation: 'Une citation.',
        composition: [
          { famille: 'Green', pourcentage: 60 },
          { famille: 'Floral', pourcentage: 40 },
        ],
        matieres: ['Stemone™', 'Jasmonyl™'],
      },
    ]);
    assert.equal(warn.mock.callCount(), 0);
  });

  it('renvoie une liste vide, sans avertissement, si pistes est absent', () => {
    assert.deepEqual(parsePistes(undefined), []);
    assert.deepEqual(parsePistes(null), []);
    assert.deepEqual(parsePistes([]), []);
    assert.equal(warn.mock.callCount(), 0);
  });

  it('renvoie une liste vide, avec un avertissement, si ce n’est pas une liste', () => {
    assert.deepEqual(parsePistes({ id: 'p1-A' }), []);
    assert.equal(warn.mock.callCount(), 1);
    assert.match(String(warn.mock.calls[0]!.arguments[0]), /liste attendue/);
  });

  it('écarte seule une piste mal formée, avec un avertissement', () => {
    const pistes = parsePistes([
      piste('p1-A'),
      piste('p1-B', { composition: [{ famille: 'Green' }] }),
      piste('p1-C'),
      'pas une piste',
      piste('p1-D', { nom: '  ' }),
    ]);
    assert.deepEqual(
      pistes.map((p) => p.id),
      ['p1-A', 'p1-C'],
    );
    assert.equal(warn.mock.callCount(), 3);
    assert.match(
      String(warn.mock.calls[0]!.arguments[0]),
      /pistes\[1\]\.composition\[0\]\.pourcentage : nombre attendu/,
    );
  });

  it('écarte une piste dont l’id est déjà pris', () => {
    const pistes = parsePistes([piste('p1-A'), piste('p1-A', { nom: 'Bis' })]);
    assert.deepEqual(
      pistes.map((p) => p.nom),
      ['Piste p1-A'],
    );
    assert.match(String(warn.mock.calls[0]!.arguments[0]), /en double/);
  });

  it('ne fait pas échouer l’analyse', () => {
    const answer = { ...answerWith(['sable']), pistes: 'invalide' };
    assert.ok(parseAnalysis(answer).ok);
  });
});
