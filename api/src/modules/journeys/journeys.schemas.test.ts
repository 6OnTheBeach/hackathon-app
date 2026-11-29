import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  firstError,
  journeyIdSchema,
  MAX_TEXT_LENGTH,
  messageBodySchema,
} from './journeys.schemas.ts';

// Lancer : npm test -w api

const REQUIRED = 'Le champ « text » est obligatoire et ne peut pas être vide';
const TOO_LONG = `Le souvenir dépasse ${MAX_TEXT_LENGTH} caractères`;

// Le message renvoyé au client pour ce corps
function errorOf(body: unknown): string {
  const result = messageBodySchema.safeParse(body);
  assert.equal(result.success, false, 'corps accepté à tort');
  return result.success ? '' : firstError(result.error);
}

describe('corps de POST /journeys/{id}/messages', () => {
  it('refuse un corps vide ou absent', () => {
    assert.equal(errorOf({}), REQUIRED);
    assert.equal(errorOf(undefined), REQUIRED);
    assert.equal(errorOf([]), REQUIRED);
    assert.equal(errorOf({ text: '' }), REQUIRED);
  });

  it('refuse un texte fait d’espaces seuls', () => {
    assert.equal(errorOf({ text: '   \n\t ' }), REQUIRED);
  });

  it('refuse un text qui n’est pas une chaîne', () => {
    assert.equal(errorOf({ text: 42 }), REQUIRED);
    assert.equal(errorOf({ text: null }), REQUIRED);
    assert.equal(errorOf({ text: ['souvenir'] }), REQUIRED);
  });

  it('refuse un texte trop long', () => {
    assert.equal(errorOf({ text: 'a'.repeat(MAX_TEXT_LENGTH + 1) }), TOO_LONG);
  });

  it('mesure la longueur après le retrait des espaces', () => {
    const text = 'a'.repeat(MAX_TEXT_LENGTH);
    const result = messageBodySchema.safeParse({ text: `  ${text}  ` });
    assert.ok(result.success);
    assert.equal(result.data.text, text);
  });

  it('accepte un souvenir et le renvoie nettoyé, sans les champs en trop', () => {
    const result = messageBodySchema.safeParse({
      text: '  Une forêt après l’averse ',
      autre: 1,
    });
    assert.ok(result.success);
    assert.deepEqual(result.data, { text: 'Une forêt après l’averse' });
  });
});

describe('identifiant de parcours', () => {
  it('accepte un UUID, en minuscules ou en majuscules', () => {
    assert.ok(
      journeyIdSchema.safeParse('3f2b8c1e-9d4a-4e6b-8f7a-1c2d3e4f5a6b').success,
    );
    assert.ok(
      journeyIdSchema.safeParse('3F2B8C1E-9D4A-4E6B-8F7A-1C2D3E4F5A6B').success,
    );
  });

  it('accepte un UUID bien formé de version non standard (404, pas 400)', () => {
    assert.ok(
      journeyIdSchema.safeParse('00000000-0000-0000-0000-000000000001').success,
    );
  });

  it('refuse un identifiant mal formé', () => {
    const result = journeyIdSchema.safeParse('pas-un-uuid');
    assert.equal(result.success, false);
    assert.equal(
      !result.success && firstError(result.error),
      'Identifiant de parcours invalide',
    );
  });
});
