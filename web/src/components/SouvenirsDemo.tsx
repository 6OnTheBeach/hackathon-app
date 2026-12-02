import { useEffect, useState } from 'react';
import { getSouvenirsDemo, type SouvenirDemo } from '../api.ts';

// Les souvenirs de démo sous le champ de l'écran Raconter, 3 à la fois. La
// flèche affiche les 3 suivants et revient au premier groupe après le
// dernier ; les points disent quel groupe est affiché et y mènent d'un clic.
// Un clic sur un souvenir remplit le champ, sans lancer l'analyse

const PAR_GROUPE = 3;

// Le libellé court : au plus MOTS_MAX mots du début du souvenir
const MOTS_MAX = 5;
// Un mot qui ouvre une précision (« La fête foraine quand j'étais petit ») :
// le libellé s'arrête avant
const COUPURES = new Set([
  'quand',
  'où',
  'qui',
  'que',
  'après',
  'avant',
  'pendant',
]);
// Un libellé coupé ne finit pas sur un mot outil (« Une plage en Bretagne au »)
const MOTS_OUTILS = new Set([
  'un',
  'une',
  'le',
  'la',
  'les',
  "l'",
  "d'",
  'de',
  'du',
  'des',
  'au',
  'aux',
  'à',
  'en',
  'dans',
  'chez',
  'sur',
  'sous',
  'par',
  'pour',
  'avec',
  'et',
  'ma',
  'mon',
  'mes',
  'sa',
  'son',
  'ses',
]);

// Le texte jusqu'à la première virgule (sans point final), arrêté avant un
// mot de COUPURES, puis réduit à MOTS_MAX mots sans mot outil à la fin.
// Le texte complet reste dans l'infobulle du bouton
function libelle(texte: string): string {
  const virgule = texte.indexOf(',');
  const debut = (virgule === -1 ? texte : texte.slice(0, virgule))
    .trim()
    .replace(/[.…!?]+$/, '');
  let mots = debut.split(/\s+/);
  const coupure = mots.findIndex(
    (mot, i) => i > 0 && COUPURES.has(mot.toLowerCase()),
  );
  if (coupure !== -1) mots = mots.slice(0, coupure);
  if (mots.length > MOTS_MAX) {
    mots = mots.slice(0, MOTS_MAX);
    while (
      mots.length > 1 &&
      MOTS_OUTILS.has((mots.at(-1) ?? '').toLowerCase())
    ) {
      mots.pop();
    }
  }
  return mots.join(' ');
}

// Les souvenirs de démo, demandés à l'API à l'arrivée sur l'écran Raconter
// (maquette ou proto). Si l'appel échoue, aucune rangée : le champ reste
// utilisable
export function useSouvenirsDemo(): SouvenirDemo[] {
  const [souvenirsDemo, setSouvenirsDemo] = useState<SouvenirDemo[]>([]);

  useEffect(() => {
    let actif = true;
    getSouvenirsDemo()
      .then((liste) => {
        if (actif && Array.isArray(liste)) setSouvenirsDemo(liste);
      })
      .catch(() => {
        // Pas de souvenirs de démo : la rangée ne s'affiche pas
      });
    return () => {
      actif = false;
    };
  }, []);

  return souvenirsDemo;
}

type Props = {
  souvenirs: SouvenirDemo[];
  onChoisir: (texte: string) => void;
  disabled: boolean;
};

export function SouvenirsDemo({ souvenirs, onChoisir, disabled }: Props) {
  const [groupe, setGroupe] = useState(0);
  const nombreGroupes = Math.ceil(souvenirs.length / PAR_GROUPE);
  // La liste peut avoir raccourci : on reste dans les groupes existants
  const courant = groupe < nombreGroupes ? groupe : 0;
  const affiches = souvenirs.slice(
    courant * PAR_GROUPE,
    (courant + 1) * PAR_GROUPE,
  );
  const suivant = (courant + 1) % nombreGroupes;
  // Le nombre de souvenirs du groupe suivant (le dernier peut être plus court)
  const nombreSuivants = Math.min(
    PAR_GROUPE,
    souvenirs.length - suivant * PAR_GROUPE,
  );
  const plusieursGroupes = nombreGroupes > 1;

  if (souvenirs.length === 0) return null;

  return (
    <div className="souvenirs-demo">
      <span className="souvenirs-demo-titre">
        Souvenirs de démonstration&nbsp;:
      </span>
      <div className="souvenirs-demo-rangee">
        <ul aria-label="Souvenirs de démonstration">
          {affiches.map((s) => (
            <li key={s.texte}>
              <button
                type="button"
                className="exemple"
                title={s.texte}
                disabled={disabled}
                onClick={() => onChoisir(s.texte)}
              >
                {libelle(s.texte)}
              </button>
            </li>
          ))}
        </ul>
        {plusieursGroupes && (
          <button
            type="button"
            className="souvenirs-demo-fleche"
            aria-label={`Voir ${nombreSuivants} ${nombreSuivants > 1 ? 'autres souvenirs' : 'autre souvenir'} (groupe ${suivant + 1} sur ${nombreGroupes})`}
            onClick={() => setGroupe(suivant)}
          >
            →
          </button>
        )}
      </div>
      {plusieursGroupes && (
        <>
          <div className="souvenirs-demo-points">
            {Array.from({ length: nombreGroupes }, (_, i) => (
              <button
                key={i}
                type="button"
                className={i === courant ? 'point actif' : 'point'}
                aria-label={`Groupe ${i + 1} sur ${nombreGroupes}`}
                aria-current={i === courant ? 'true' : undefined}
                onClick={() => setGroupe(i)}
              />
            ))}
          </div>
          <span className="sr-only" aria-live="polite">
            Groupe {courant + 1} sur {nombreGroupes}
          </span>
        </>
      )}
    </div>
  );
}
