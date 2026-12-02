import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import {
  chargerCache,
  chercherDansCache,
  cleCache,
  normaliserSouvenir,
} from './ai.cache.ts';

// Lancer : npm test -w api
// Le faux cache est dans fixtures/, jamais dans cache/ (le vrai fichier)

const FIXTURE = join(import.meta.dirname, 'fixtures', 'cache-ia.json');
const MARCHE =
  'Le marché aux épices de Marrakech en fin de journée, le safran et la cannelle.';
const FORET = 'Une forêt tropicale juste après l’averse.';

describe('normaliserSouvenir', () => {
  it('retire les espaces de début et de fin', () => {
    assert.equal(normaliserSouvenir('  plage \n\t'), 'plage');
  });

  it('réduit les espaces multiples à un', () => {
    assert.equal(
      normaliserSouvenir('la   mer\n\nau  matin'),
      'la mer au matin',
    );
  });

  it('passe en minuscules', () => {
    assert.equal(
      normaliserSouvenir('Une PLAGE à Étretat'),
      'une plage à étretat',
    );
  });

  it('met le texte en Unicode NFC', () => {
    // « é » décomposé (e + accent combinant) → « é » précomposé
    assert.equal(normaliserSouvenir('café'), 'café');
  });

  it('remplace les apostrophes typographiques par des droites', () => {
    assert.equal(normaliserSouvenir('l’averse d’été'), "l'averse d'été");
  });
});

describe('cleCache', () => {
  it('est le SHA-256 du souvenir normalisé, du modèle et du prompt', () => {
    const attendu = createHash('sha256')
      .update("l'averse\nministral-3:8b\n4572fa5")
      .digest('hex');
    assert.equal(cleCache('  L’averse ', 'ministral-3:8b', '4572fa5'), attendu);
  });

  it('est la même pour deux écritures du même souvenir', () => {
    assert.equal(
      cleCache('Une forêt  après l’averse', 'm', 'v'),
      cleCache(" une FORÊT après l'averse ", 'm', 'v'),
    );
  });

  it('change avec le modèle ou la version du prompt', () => {
    const base = cleCache('plage', 'm', 'v');
    assert.notEqual(cleCache('plage', 'autre', 'v'), base);
    assert.notEqual(cleCache('plage', 'm', 'autre'), base);
  });
});

describe('chargerCache, avec le faux fichier', () => {
  const cache = chargerCache(FIXTURE);

  it('lit le modèle, la version du prompt et les souvenirs', () => {
    assert.equal(cache.model, 'ministral-3:8b');
    assert.equal(cache.versionPrompt, '4572fa5');
    assert.deepEqual(cache.souvenirs, [MARCHE, FORET]);
  });

  it('trouve un souvenir, même écrit autrement', () => {
    const reponse = chercherDansCache(
      cache,
      `  ${MARCHE.toUpperCase().replace(' ', '   ')} `,
    );
    assert.ok(reponse);
    assert.equal(reponse.source, 'cache');
    assert.equal(reponse.model, 'ministral-3:8b');
    assert.equal(reponse.analysis.signature.nom, 'Souk au crépuscule');
  });

  it("valide l'analyse avec parseAnalysis (valeurs vides par défaut)", () => {
    const reponse = chercherDansCache(
      cache,
      "Une forêt tropicale juste après l'averse.",
    );
    assert.ok(reponse);
    assert.deepEqual(reponse.analysis.limites_catalogue, []);
    assert.equal(reponse.analysis.brief, '');
    assert.deepEqual(reponse.photos, []);
  });

  it('traduit les photos, à leur adresse locale', () => {
    const reponse = chercherDansCache(cache, MARCHE);
    assert.ok(reponse);
    assert.deepEqual(reponse.photos, [
      {
        role: 'souvenir',
        url: '/photos-cache/01-image.jpg',
        credit: 'Photo : Ali sur Pixabay',
        lienPixabay: 'https://pixabay.com/photos/souk-1/',
      },
      {
        role: 'lieu',
        mot: 'marché Marrakech',
        url: '/photos-cache/01-lieu.jpg',
        credit: 'Photo : Nadia sur Pixabay',
        lienPixabay: 'https://pixabay.com/photos/marche-2/',
      },
      // element-1 (safran) a une image dans la réponse, mais pas de fichier :
      // ignorée ; moment n'a pas d'image : ignoré aussi
      {
        role: 'element',
        mot: 'épices torréfiées',
        url: '/photos-cache/01-element-2.jpg',
        credit: 'Photo : Lina sur Pixabay',
        lienPixabay: 'https://pixabay.com/photos/epices-4/',
      },
    ]);
  });

  it('valide les pistes : une piste mal formée est écartée seule', () => {
    const reponse = chercherDansCache(cache, MARCHE);
    assert.ok(reponse);
    assert.deepEqual(
      reponse.pistes.map((p) => p.id),
      ['p1-A', 'p1-B'],
    );
    assert.deepEqual(reponse.pistes[0], {
      id: 'p1-A',
      lettre: 'A',
      nom: 'Safran doré',
      citation: 'Une citation.',
      composition: [
        { famille: 'Spicy', pourcentage: 60 },
        { famille: 'Woody', pourcentage: 40 },
      ],
      matieres: ['Safranal', 'Azarbre'],
      // Provisoire : la photo principale du souvenir, à son adresse locale,
      // avec son crédit et son lien (pas ceux de la photo de la piste)
      photo: {
        url: '/photos-cache/01-image.jpg',
        credit: 'Photo : Ali sur Pixabay',
        lienPixabay: 'https://pixabay.com/photos/souk-1/',
      },
      // Vide dans le faux fichier
      detail_matieres: [],
    });
  });

  it('ne donne jamais aux pistes une adresse pixabay.com/get/', () => {
    for (const souvenir of cache.souvenirs) {
      for (const piste of chercherDansCache(cache, souvenir)?.pistes ?? []) {
        assert.doesNotMatch(piste.photo?.url ?? '', /pixabay\.com/);
      }
    }
  });

  it('laisse sans photo les pistes d’un souvenir sans photo principale', () => {
    const reponse = chercherDansCache(cache, FORET);
    assert.ok(reponse);
    assert.equal(reponse.pistes.length, 1);
    assert.ok(!('photo' in reponse.pistes[0]!));
  });

  it('renvoie une copie, que l’appelant peut modifier', () => {
    const premiere = chercherDansCache(cache, MARCHE);
    assert.ok(premiere);
    premiere.photos.length = 0;
    assert.equal(chercherDansCache(cache, MARCHE)?.photos.length, 3);
  });

  it('ne trouve pas un souvenir hors cache', () => {
    assert.equal(chercherDansCache(cache, 'Une plage en Bretagne'), undefined);
  });
});

describe('chargerCache, fichier absent ou invalide', () => {
  const dossier = mkdtempSync(join(tmpdir(), 'cache-ia-'));
  after(() => rmSync(dossier, { recursive: true, force: true }));

  const valide = () =>
    JSON.parse(readFileSync(FIXTURE, 'utf8')) as {
      [cle: string]: unknown;
      entrees: Record<string, unknown>[];
    };

  // Écrit le contenu dans un fichier temporaire, et renvoie l'erreur levée
  let n = 0;
  function erreurPour(contenu: unknown): string {
    const chemin = join(dossier, `cache-${n++}.json`);
    writeFileSync(
      chemin,
      typeof contenu === 'string' ? contenu : JSON.stringify(contenu),
    );
    try {
      chargerCache(chemin);
    } catch (err) {
      assert.ok(err instanceof Error);
      return err.message;
    }
    assert.fail('fichier accepté à tort');
  }

  it('refuse un fichier absent', () => {
    assert.throws(
      () => chargerCache(join(dossier, 'absent.json')),
      /Cache de l'IA introuvable : .*absent\.json/,
    );
  });

  it('refuse un JSON mal formé', () => {
    assert.match(
      erreurPour('{ "model": '),
      /Cache de l'IA invalide .*JSON mal formé/,
    );
  });

  it('refuse un fichier sans modèle', () => {
    const fichier = valide();
    delete fichier.model;
    assert.match(erreurPour(fichier), /model : /);
  });

  it('refuse un fichier sans souvenir', () => {
    assert.match(
      erreurPour({ ...valide(), entrees: [] }),
      /entrees : au moins un souvenir attendu/,
    );
  });

  it('refuse une clé de photo inconnue', () => {
    const fichier = valide();
    fichier.entrees[1]!.photos = { paysage: 'photos/x.jpg' };
    assert.match(
      erreurPour(fichier),
      /entrees\[1\]\.photos\.paysage : clé de photo inconnue/,
    );
  });

  it('refuse une photo sans image correspondante dans la réponse', () => {
    const fichier = valide();
    fichier.entrees[1]!.photos = { lieu: 'photos/02-lieu.jpg' };
    assert.match(
      erreurPour(fichier),
      /entrees\[1\]\.photos\.lieu : pas d'image correspondante/,
    );
  });

  it('refuse une analyse invalide', () => {
    const fichier = valide();
    fichier.entrees[1]!.reponse = { answer: { signature: {} } };
    assert.match(erreurPour(fichier), /entrees\[1\]\.reponse\.answer : /);
  });

  it('refuse un souvenir en double', () => {
    const fichier = valide();
    const [premiere] = fichier.entrees;
    fichier.entrees.push({ ...premiere, souvenir: MARCHE.toUpperCase() });
    assert.match(
      erreurPour(fichier),
      /entrees\[2\]\.souvenir : souvenir en double/,
    );
  });
});
