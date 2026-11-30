import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { photosPixabay } from './ai.photos.ts';

// Lancer : npm test -w api

function image(nom: string) {
  return {
    url_image: `https://cdn.pixabay.com/photo/${nom}.jpg`,
    credit: `Photo : ${nom} sur Pixabay`,
    url_pixabay: `https://pixabay.com/photos/${nom}/`,
  };
}

describe('photosPixabay (mode data)', () => {
  it('traduit chaque photo, avec son rôle et son adresse Pixabay', () => {
    const photos = photosPixabay({
      image: image('souk'),
      images: {
        lieu: { mot: 'marché', image: image('marche') },
        moment: { mot: 'soir', image: image('soir') },
        meteo: { mot: 'chaleur', image: image('chaleur') },
        emotion: { mot: 'joie', image: image('joie') },
        elements: [
          { mot: 'safran', image: image('safran') },
          { mot: 'cannelle', image: image('cannelle') },
        ],
      },
    });
    assert.deepEqual(
      photos.map((p) => [p.role, p.mot]),
      [
        ['souvenir', undefined],
        ['lieu', 'marché'],
        ['moment', 'soir'],
        ['meteo', 'chaleur'],
        ['emotion', 'joie'],
        ['element', 'safran'],
        ['element', 'cannelle'],
      ],
    );
    assert.deepEqual(photos[1], {
      role: 'lieu',
      mot: 'marché',
      url: 'https://cdn.pixabay.com/photo/marche.jpg',
      credit: 'Photo : marche sur Pixabay',
      lienPixabay: 'https://pixabay.com/photos/marche/',
    });
  });

  it('ignore les photos absentes ou mal formées', () => {
    const photos = photosPixabay({
      image: null,
      images: {
        lieu: { mot: 'marché', image: null },
        moment: 'soir',
        elements: [{ mot: 'safran' }, { image: image('cannelle') }],
      },
    });
    // Seul le deuxième élément a une image ; sans mot, mot est omis
    assert.deepEqual(photos, [
      {
        role: 'element',
        url: 'https://cdn.pixabay.com/photo/cannelle.jpg',
        credit: 'Photo : cannelle sur Pixabay',
        lienPixabay: 'https://pixabay.com/photos/cannelle/',
      },
    ]);
  });

  it('renvoie une liste vide sans image ni images', () => {
    assert.deepEqual(photosPixabay({}), []);
    assert.deepEqual(photosPixabay({ images: [] }), []);
  });
});
