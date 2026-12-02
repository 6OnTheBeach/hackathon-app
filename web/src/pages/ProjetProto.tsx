import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Analysis, Message } from '../api.ts';
import { MentionSource } from '../components/MentionSource.tsx';
import { AFaire } from '../proto/AFaire.tsx';
import { familleDeLApi } from '../proto/familles.ts';
import '../proto/proto.css';
import '../proto/projet-proto.css';
import { basculer, MARCHES, PRODUITS, type ProjetReponses } from './Projet.tsx';

// Écran « 4 · Précisez votre projet » du prototype
// (docs/prototype/scent-journey-proto.html), affiché avec VITE_FRONT=proto.
// Mêmes props et même fonctionnement que Projet (la maquette) : les mêmes
// listes de produits et de marchés, les réponses gardées dans App, la même
// photo du brief, le même calcul d'avancement. Une question à la fois, comme
// dans le prototype ; la question courante est gardée dans App. Ce que la
// maquette ne demande pas (canal, lancement, volume, projet, cible, genre,
// budget) est dans <AFaire> : ces réponses restent dans la page

// L'ordre d'apparition d'un bloc (animation .ln du prototype)
const ordre = (i: number) => ({ '--i': i }) as CSSProperties;

const NON_UTILISEE = "Réponse non utilisée pour l'instant";
const NB_QUESTIONS = 4;

// La carte du monde en points du prototype : ses ellipses (marché, centre
// en longitude et latitude, rayons), regroupées en marchés de la maquette.
// France et Europe : Europe ; Amériques : Amérique du Nord, et Amérique
// latine pour le Mexique, l'Amérique centrale et du Sud ; Asie et Océanie :
// Asie-Pacifique
const ELLIPSES: [string, number, number, number, number][] = [
  ['Europe', 2, 46.5, 5, 4],
  ['Europe', 14, 50, 17, 9],
  ['Europe', 25, 62, 12, 6],
  ['Moyen-Orient', 46, 27, 11, 8],
  ['Afrique', 19, 4, 17, 24],
  ['Afrique', 5, 22, 14, 8],
  ['Amérique du Nord', -100, 46, 28, 15],
  ['Amérique du Nord', -110, 62, 30, 8],
  ['Amérique latine', -95, 22, 10, 7],
  ['Amérique latine', -60, -14, 14, 20],
  ['Asie-Pacifique', 95, 47, 38, 15],
  ['Asie-Pacifique', 80, 22, 9, 8],
  ['Asie-Pacifique', 105, 16, 12, 10],
  ['Asie-Pacifique', 138, 38, 6, 7],
  ['Asie-Pacifique', 134, -25, 15, 9],
  ['Asie-Pacifique', 172, -42, 3, 5],
];

// Un point tous les 4 degrés, rattaché au marché de la première ellipse qui
// le contient (calculé une fois)
const POINTS: { x: number; y: number; marche: string }[] = [];
for (let lat = 78; lat >= -56; lat -= 4) {
  for (let lon = -170; lon <= 180; lon += 4) {
    const e = ELLIPSES.find(
      ([, cx, cy, rx, ry]) =>
        ((lon - cx) / rx) ** 2 + ((lat - cy) / ry) ** 2 <= 1,
    );
    if (e) POINTS.push({ x: lon + 180, y: 85 - lat, marche: e[0] });
  }
}

const CANAUX = [
  'Boutique',
  'E-commerce',
  'Grande distribution',
  'Usage personnel ou cadeau',
];
const AGES = [
  '18–25 ans',
  '25–40 ans',
  '40–60 ans',
  '60 ans et plus',
  'Tous âges',
];
const GENRES = ['Féminin', 'Masculin', 'Non genré'];
const BUDGETS = [
  'Moins de 10 k€',
  '10 à 50 k€',
  '50 à 200 k€',
  'Plus de 200 k€',
];

// Les réponses que la maquette ne demande pas : gardées dans la page
// seulement, jamais envoyées
type Complements = {
  canaux: string[];
  lancement: number;
  // Le curseur du lancement a été touché : avant, le résumé affiche
  // « à choisir », comme pour les produits et les marchés
  lancementChoisi: boolean;
  volume: number;
  texte: string;
  age: string;
  genre: string;
  budget: string;
};

const COMPLEMENTS: Complements = {
  canaux: [],
  lancement: 9,
  lancementChoisi: false,
  volume: 40,
  texte: '',
  age: '25–40 ans',
  genre: 'Non genré',
  budget: '',
};

// La date de lancement : dans n mois, en « mois année »
function dateDeLancement(mois: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + mois);
  return d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
}

// Le volume : de 1 000 à 1 000 000 unités, sur une échelle logarithmique
function volume(v: number): string {
  const n = Math.round(10 ** (3 + (v / 100) * 3) / 100) * 100;
  return `${n.toLocaleString('fr-FR')} unités`;
}

type Props = {
  analysis: Analysis;
  // L'origine de l'analyse et le modèle qui l'a produite (réponse de l'API)
  source: Message['source'];
  model: string;
  reponses: ProjetReponses;
  onReponsesChange: (reponses: ProjetReponses) => void;
  // La photo du brief : la première image choisie à l'étape Explorer ;
  // sans image, un fond uni
  image?: string;
  // La question affichée (1 à 4), gardée dans App
  question: number;
  onQuestionChange: (question: number) => void;
  onRetour: () => void;
  onSuivant: () => void;
};

export function ProjetProto({
  analysis,
  source,
  model,
  reponses,
  onReponsesChange,
  image,
  question,
  onQuestionChange,
  onRetour,
  onSuivant,
}: Props) {
  const { produits, marches } = reponses;
  const [complements, setComplements] = useState(COMPLEMENTS);
  const titre = useRef<HTMLHeadingElement>(null);
  const premierRendu = useRef(true);

  // Une nouvelle question : le focus va sur son titre (pas à l'arrivée sur
  // l'écran)
  useEffect(() => {
    if (premierRendu.current) {
      premierRendu.current = false;
      return;
    }
    titre.current?.focus({ preventScroll: true });
  }, [question]);

  function changer(partiel: Partial<Complements>) {
    setComplements((c) => ({ ...c, ...partiel }));
  }

  function choisirMarche(m: string) {
    onReponsesChange({ ...reponses, marches: basculer(marches, m, MARCHES) });
  }

  function precedente() {
    if (question <= 1) onRetour();
    else onQuestionChange(question - 1);
  }

  function suivante() {
    if (question >= NB_QUESTIONS) onSuivant();
    else onQuestionChange(question + 1);
  }

  const entete = (texte: string, aide?: string) => (
    <>
      <span className="proto-lbl">
        Question {question} sur {NB_QUESTIONS}
      </span>
      <h1 ref={titre} tabIndex={-1}>
        {texte}
      </h1>
      {aide && <p className="proto-help">{aide}</p>}
    </>
  );

  return (
    <div className="proto proto-page proto-projet">
      <div className="proto-body">
        <div className="proto-wrap proto-projet-two">
          <div>
            <span className="proto-eyebrow ln">
              Étape 4 · Précisez votre projet
            </span>
            <p className="proto-help proto-projet-intro ln" style={ordre(1)}>
              Quatre questions rapides pour adapter la fragrance à vos produits.
            </p>

            {/* key : la question réapparaît en fondu à chaque changement */}
            <div key={question} className="proto-qbox ln" style={ordre(2)}>
              {question === 1 && (
                <>
                  {entete(
                    'Dans quels produits l’imaginez-vous\u00A0?',
                    'Plusieurs choix possibles.',
                  )}
                  <div className="proto-prods">
                    {PRODUITS.map((p) => {
                      const coche = produits.includes(p.nom);
                      return (
                        <button
                          key={p.nom}
                          type="button"
                          className="proto-prod"
                          aria-pressed={coche}
                          onClick={() =>
                            onReponsesChange({
                              ...reponses,
                              produits: basculer(
                                produits,
                                p.nom,
                                PRODUITS.map((x) => x.nom),
                              ),
                            })
                          }
                        >
                          <img
                            src={p.src}
                            alt=""
                            style={{ backgroundColor: p.fond }}
                          />
                          <span>{p.nom}</span>
                          <i className="proto-cb" aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {question === 2 && (
                <>
                  {entete(
                    'Où sera-t-elle vendue\u00A0?',
                    'Plusieurs choix possibles. Touchez une zone de la carte ou un nom.',
                  )}
                  {/* La carte : à la souris ou au doigt ; au clavier, les
                      noms en dessous font la même chose */}
                  <div className="proto-map" aria-hidden="true">
                    <svg viewBox="0 0 360 150">
                      {POINTS.map((pt, i) => {
                        const choisi = marches.includes(pt.marche);
                        return (
                          <circle
                            key={i}
                            cx={pt.x.toFixed(1)}
                            cy={pt.y.toFixed(1)}
                            r={choisi ? 1.6 : 1.2}
                            className={choisi ? 'choisi' : undefined}
                            onClick={() => choisirMarche(pt.marche)}
                          />
                        );
                      })}
                    </svg>
                  </div>
                  <div className="proto-row proto-marches">
                    {MARCHES.map((m) => (
                      <button
                        key={m}
                        type="button"
                        className="proto-chip"
                        aria-pressed={marches.includes(m)}
                        onClick={() => choisirMarche(m)}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                  <AFaire raison={NON_UTILISEE} bloc>
                    <span className="proto-lbl proto-sous-titre">
                      Canal de vente
                    </span>
                    <Pastilles
                      choix={CANAUX}
                      choisis={complements.canaux}
                      onChoix={(c) =>
                        changer({
                          canaux: complements.canaux.includes(c)
                            ? complements.canaux.filter((x) => x !== c)
                            : [...complements.canaux, c],
                        })
                      }
                    />
                  </AFaire>
                </>
              )}

              {question === 3 && (
                <>
                  {entete('Quand aimeriez-vous la lancer\u00A0?')}
                  <AFaire raison={NON_UTILISEE} bloc>
                    <div className="proto-reglage">
                      <span className="proto-lbl">Lancement</span>
                      <p className="proto-readout">
                        {dateDeLancement(complements.lancement)} · dans{' '}
                        {complements.lancement} mois
                      </p>
                      <input
                        type="range"
                        min={3}
                        max={24}
                        value={complements.lancement}
                        aria-label="Lancement dans combien de mois"
                        onChange={(e) =>
                          changer({
                            lancement: Number(e.target.value),
                            lancementChoisi: true,
                          })
                        }
                      />
                    </div>
                    <div className="proto-reglage">
                      <span className="proto-lbl">Volume envisagé</span>
                      <p className="proto-readout">
                        {volume(complements.volume)}
                      </p>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={complements.volume}
                        aria-label="Volume envisagé"
                        onChange={(e) =>
                          changer({ volume: Number(e.target.value) })
                        }
                      />
                    </div>
                  </AFaire>
                </>
              )}

              {question === 4 && (
                <>
                  {entete(
                    'Racontez-nous votre projet (facultatif)',
                    'Votre marque, votre cible, ce qui compte pour vous.',
                  )}
                  <AFaire raison={NON_UTILISEE} bloc>
                    <textarea
                      className="proto-inp"
                      aria-label="Votre projet"
                      value={complements.texte}
                      onChange={(e) => changer({ texte: e.target.value })}
                    />
                    <span className="proto-lbl proto-sous-titre">Cible</span>
                    <Pastilles
                      choix={AGES}
                      choisis={[complements.age]}
                      onChoix={(c) =>
                        changer({ age: complements.age === c ? '' : c })
                      }
                    />
                    <Pastilles
                      choix={GENRES}
                      choisis={[complements.genre]}
                      onChoix={(c) =>
                        changer({ genre: complements.genre === c ? '' : c })
                      }
                    />
                    <span className="proto-lbl proto-sous-titre">
                      Budget indicatif
                    </span>
                    <Pastilles
                      choix={BUDGETS}
                      choisis={[complements.budget]}
                      onChoix={(c) =>
                        changer({ budget: complements.budget === c ? '' : c })
                      }
                    />
                  </AFaire>
                </>
              )}
            </div>
          </div>

          <Brief
            analysis={analysis}
            source={source}
            model={model}
            reponses={reponses}
            image={image}
            lancement={
              complements.lancementChoisi ? complements.lancement : null
            }
          />
        </div>
      </div>

      <div className="proto-bar">
        <button type="button" className="proto-back" onClick={precedente}>
          {question <= 1 ? '← Ma fragrance' : '← Question précédente'}
        </button>
        <div className="proto-qdots" aria-hidden="true">
          {Array.from({ length: NB_QUESTIONS }, (_, i) => (
            <i key={i} className={i < question ? 'on' : undefined} />
          ))}
        </div>
        <div className="proto-bar-droite">
          <button type="button" className="proto-btn" onClick={suivante}>
            {question >= NB_QUESTIONS
              ? 'Voir mes pistes →'
              : 'Question suivante →'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Pastilles({
  choix,
  choisis,
  onChoix,
}: {
  choix: string[];
  choisis: string[];
  onChoix: (choix: string) => void;
}) {
  return (
    <div className="proto-row proto-pastilles">
      {choix.map((c) => (
        <button
          key={c}
          type="button"
          className="proto-chip"
          aria-pressed={choisis.includes(c)}
          onClick={() => onChoix(c)}
        >
          {c}
        </button>
      ))}
    </div>
  );
}

// Le panneau du brief : photo, nom de la signature, avancement et résumé.
// L'avancement est celui de la maquette : la signature compte pour moitié,
// les produits et les marchés pour un quart chacun
function Brief({
  analysis,
  source,
  model,
  reponses,
  image,
  lancement,
}: {
  analysis: Analysis;
  source: Message['source'];
  model: string;
  reponses: ProjetReponses;
  image?: string;
  // Dans combien de mois ; null : pas encore choisi
  lancement: number | null;
}) {
  const { produits, marches } = reponses;
  const avancement =
    50 + (produits.length > 0 ? 25 : 0) + (marches.length > 0 ? 25 : 0);
  const univers = [...analysis.roue]
    .sort((a, b) => b.pourcentage - a.pourcentage)
    .map((f) => familleDeLApi(f.famille)?.nom ?? f.famille)
    .join(', ');
  const aChoisir = <em>à choisir</em>;

  return (
    <aside className="proto-brief ln" style={ordre(3)} aria-live="polite">
      <div className="proto-bh">
        {image && <img src={image} alt="" />}
        <small>Votre demande</small>
        <b>{analysis.signature.nom}</b>
      </div>
      <div className="proto-bb">
        <div className="proto-ringrow">
          <span
            className="proto-ring"
            style={{ '--p': avancement } as CSSProperties}
            aria-hidden="true"
          />
          <div>
            <div className="proto-big">{avancement} %</div>
            <p className="proto-help">
              {avancement < 100
                ? 'Votre brief est presque prêt. Quelques mots sur votre projet aideront nos parfumeurs.'
                : 'Votre brief est prêt pour nos parfumeurs.'}
            </p>
          </div>
        </div>
        <div
          className="proto-brief-meter"
          role="meter"
          aria-label="Avancement de votre brief"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={avancement}
        >
          <i style={{ width: `${avancement}%` }} />
        </div>
        <dl className="proto-det">
          <div>
            <dt>Univers</dt>
            <dd>{univers || '—'}</dd>
          </div>
          <div>
            <dt>Produits</dt>
            <dd>{produits.join(', ') || aChoisir}</dd>
          </div>
          <div>
            <dt>Marchés</dt>
            <dd>{marches.join(', ') || aChoisir}</dd>
          </div>
          <div>
            <dt>Lancement</dt>
            <dd>
              <AFaire raison={NON_UTILISEE}>
                {lancement === null ? aChoisir : dateDeLancement(lancement)}
              </AFaire>
            </dd>
          </div>
        </dl>
        <MentionSource source={source} model={model} />
      </div>
    </aside>
  );
}
