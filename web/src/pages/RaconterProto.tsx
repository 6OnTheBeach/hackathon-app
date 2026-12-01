import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import type { AnalyseState } from '../App.tsx';
import type { Analysis } from '../api.ts';
import { IconeInfo } from '../components/BandeauDemo.tsx';
import { MentionSource } from '../components/MentionSource.tsx';
import {
  SouvenirsDemo,
  useSouvenirsDemo,
} from '../components/SouvenirsDemo.tsx';
import { MODIFICATIONS, useMesModifications } from '../proto/modifications.ts';
import '../proto/proto.css';
import '../proto/raconter-proto.css';
import { richesse as calculerRichesse } from '../richesse.ts';
import { imagesDesPhotos } from './Explorer.tsx';
import { parts } from './Ressentir.tsx';

// Écran « 1 · Racontez » du prototype (docs/prototype/scent-journey-proto.html),
// affiché avec VITE_FRONT=proto. Mêmes props, mêmes appels à l'API et même
// logique que Raconter (la maquette) : seule l'interface change. Le panneau
// « Ce que l'IA comprend » est rempli par l'analyse de l'API, pas par le
// lexique local du prototype

// L'ordre d'apparition d'un bloc (animation .ln du prototype)
const ordre = (i: number) => ({ '--i': i }) as CSSProperties;

type Props = {
  text: string;
  onTextChange: (text: string) => void;
  state: AnalyseState;
  // Le souvenir a changé depuis la dernière analyse : elle n'est plus à jour
  perime: boolean;
  onAnalyser: () => void;
  onSuivant: () => void;
  onAccueil: () => void;
};

export function RaconterProto({
  text,
  onTextChange,
  state,
  perime,
  onAnalyser,
  onSuivant,
  onAccueil,
}: Props) {
  const [modifications, setModifications] = useMesModifications();
  const loading = state.kind === 'loading';
  const analysis = state.kind === 'done' ? state.analysis : null;
  // Les mêmes conditions que la maquette
  const peutAnalyser =
    text.trim() !== '' && !loading && (state.kind !== 'done' || perime);
  const peutContinuer = state.kind === 'done' && !perime;
  const souvenirsDemo = useSouvenirsDemo();

  // Sans « Mes modifications », comme dans le prototype : « Voir mon
  // univers » lance l'analyse si elle n'est pas à jour, puis passe à
  // Explorer dès qu'elle a réussi. enchainer : une analyse lancée par ce
  // bouton est en cours
  const [enchainer, setEnchainer] = useState(false);

  useEffect(() => {
    if (!enchainer || state.kind === 'loading') return;
    setEnchainer(false);
    // Erreur ou souvenir hors démo : on reste, le panneau affiche le message
    if (state.kind === 'done' && !perime) onSuivant();
  }, [enchainer, state.kind, perime, onSuivant]);

  function voirMonUnivers() {
    if (peutContinuer) return onSuivant();
    if (modifications || !peutAnalyser) return;
    setEnchainer(true);
    onAnalyser();
  }

  // Avec « Mes modifications », « Voir mon univers » attend l'analyse,
  // lancée par « Analyser mon souvenir », comme Suivant dans la maquette
  const voirActif = modifications
    ? peutContinuer
    : peutContinuer || peutAnalyser;

  // Ajoute un mot proposé par l'assistant à la fin du souvenir
  function ajouterMot(mot: string) {
    const debut = text.trimEnd();
    if (debut === '') return onTextChange(mot);
    onTextChange(`${debut}${/[.!?…]$/.test(debut) ? ' ' : ', '}${mot}`);
  }

  return (
    <div className="proto proto-raconter">
      <div className="proto-body">
        <div className="proto-wrap proto-two">
          <div>
            <span className="proto-eyebrow ln">Étape 1 · Racontez</span>
            <h1 className="ln" style={ordre(1)}>
              Racontez votre souvenir
            </h1>
            <p className="proto-lead ln" style={ordre(3)}>
              Écrivez, dictez ou ajoutez une photo. Vous pouvez combiner les
              trois.
            </p>

            <div
              className="proto-tabs ln"
              style={ordre(4)}
              role="tablist"
              aria-label="Façon de raconter"
            >
              <Onglet
                titre="Écrire"
                description="Décrivez librement, en quelques phrases."
                actif
              >
                <path d="M4 20h4L19 9l-4-4L4 16z" />
              </Onglet>
              <Onglet
                titre="Dicter"
                description="Racontez à voix haute, nous transcrivons."
              >
                <rect x="9" y="3" width="6" height="11" rx="3" />
                <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
              </Onglet>
              <Onglet
                titre="Importer une photo"
                description="Un lieu, une matière, une ambiance."
              >
                <rect x="3" y="5" width="18" height="14" rx="3" />
                <circle cx="9" cy="10" r="2" />
                <path d="M21 16l-5-5-8 8" />
              </Onglet>
            </div>

            <div className="ln" style={ordre(5)}>
              <div
                role="tabpanel"
                id="proto-pn-txt"
                aria-labelledby="proto-tb-ecrire"
              >
                <div className="proto-tacard">
                  <textarea
                    aria-label="Votre souvenir"
                    value={text}
                    onChange={(e) => onTextChange(e.target.value)}
                    placeholder="Ex. : Un hôtel en Thaïlande, juste après la pluie. L'air était chaud et humide..."
                    maxLength={5000}
                    disabled={loading}
                  />
                  <div className="proto-hints">
                    <Rappel ok={!!analysis?.comprehension.lieu}>le lieu</Rappel>
                    <Rappel ok={!!analysis?.comprehension.moment}>
                      le moment
                    </Rappel>
                    <Rappel ok={!!analysis?.comprehension.elements.length}>
                      ce que vous sentiez
                    </Rappel>
                    <Rappel ok={!!analysis?.comprehension.emotion}>
                      ce que vous ressentiez
                    </Rappel>
                  </div>
                </div>
              </div>
              <SouvenirsDemo
                souvenirs={souvenirsDemo}
                onChoisir={onTextChange}
                disabled={loading}
              />
            </div>
          </div>

          <Comprend
            state={state}
            perime={perime}
            modifications={modifications}
            onAjouterMot={ajouterMot}
          />
        </div>
      </div>

      <div className="proto-bar">
        <button type="button" className="proto-back" onClick={onAccueil}>
          ← Accueil
        </button>
        <div className="proto-bar-milieu">
          <span className="proto-hint">Étape 1 sur 5</span>
          <button
            type="button"
            className="proto-interrupteur"
            aria-pressed={modifications}
            title={`Activé : ${MODIFICATIONS.join(' ; ')}`}
            onClick={() => setModifications(!modifications)}
          >
            <span className="proto-interrupteur-piste" aria-hidden="true" />
            Mes modifications
          </button>
        </div>
        <div className="proto-bar-droite">
          {modifications && (
            <button
              type="button"
              className="proto-btn ghost"
              disabled={!peutAnalyser}
              onClick={onAnalyser}
            >
              {loading ? 'Analyse en cours…' : 'Analyser mon souvenir'}
            </button>
          )}
          <button
            type="button"
            className="proto-btn"
            disabled={!voirActif}
            title={
              modifications && !peutContinuer
                ? "Analysez d'abord votre souvenir"
                : undefined
            }
            onClick={voirMonUnivers}
          >
            {!modifications && loading
              ? 'Analyse en cours…'
              : 'Voir mon univers →'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Seul « Écrire » est disponible, comme dans la maquette : dicter et importer
// une photo viendront
function Onglet(props: {
  titre: string;
  description: string;
  actif?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      id={props.actif ? 'proto-tb-ecrire' : undefined}
      aria-selected={!!props.actif}
      aria-controls={props.actif ? 'proto-pn-txt' : undefined}
      disabled={!props.actif}
      title={props.actif ? undefined : 'Bientôt disponible'}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {props.children}
      </svg>
      {props.titre}
      <small>{props.description}</small>
    </button>
  );
}

function Rappel({ ok, children }: { ok: boolean; children: string }) {
  return <span className={ok ? 'ok' : undefined}>{children}</span>;
}

// Le panneau « Ce que l'IA comprend », construit à partir de l'analyse
// renvoyée par l'API (l'IA met de 20 à 120 s : pas de mise à jour à chaque
// mot, contrairement au prototype)
function Comprend({
  state,
  perime,
  modifications,
  onAjouterMot,
}: {
  state: AnalyseState;
  perime: boolean;
  modifications: boolean;
  onAjouterMot: (mot: string) => void;
}) {
  const bouton = modifications
    ? '« Analyser mon souvenir »'
    : '« Voir mon univers »';
  return (
    <aside
      className="proto-panel proto-ai ln"
      style={ordre(4)}
      aria-live="polite"
    >
      <h2>Ce que l'IA comprend</h2>
      <p className="proto-help">
        Plus votre souvenir est riche, plus les fragrances proposées seront
        justes.
      </p>
      {state.kind === 'done' && (
        <MentionSource source={state.source} model={state.model} />
      )}

      {state.kind === 'done' ? (
        <Comprehension
          state={state}
          perime={perime}
          bouton={bouton}
          onAjouterMot={onAjouterMot}
        />
      ) : (
        <>
          <Details analysis={null} />
          <Richesse pourcentage={0} />
          {state.kind === 'idle' && (
            <p className="proto-help">
              Racontez votre souvenir puis cliquez sur {bouton}&nbsp;: l’IA en
              tirera le lieu, le moment, les sensations et l’émotion.
            </p>
          )}
          {state.kind === 'loading' && (
            <p className="proto-help proto-status">
              <span className="spinner" aria-hidden="true" />
              J’analyse votre souvenir… (de 20 s à 2 min)
            </p>
          )}
          {state.kind === 'error' && (
            <p className="proto-erreur" role="alert">
              {state.message}
            </p>
          )}
          {state.kind === 'hors-demo' && (
            <p className="info-demo">
              <IconeInfo />
              <span>
                Cette demande ne fait pas partie de la démo. En production, l’IA
                analyserait votre souvenir en direct. Essayez l’un des souvenirs
                proposés sous le champ.
              </span>
            </p>
          )}
        </>
      )}
    </aside>
  );
}

const QUESTION_PAR_DEFAUT =
  'Qu’est-ce qui vous a le plus marqué dans ce souvenir\u00A0?';

function Comprehension({
  state,
  perime,
  bouton,
  onAjouterMot,
}: {
  state: Extract<AnalyseState, { kind: 'done' }>;
  perime: boolean;
  bouton: string;
  onAjouterMot: (mot: string) => void;
}) {
  const { analysis } = state;
  const c = analysis.comprehension;
  const vignettes = imagesDesPhotos(state.photos).slice(0, 3);
  const familles = parts(analysis.roue).slice(0, 4);
  const { pourcentage } = calculerRichesse(c);
  const question = analysis.informations_manquantes[0] ?? QUESTION_PAR_DEFAUT;
  const suggestions = c.elements.slice(0, 3);

  return (
    <>
      {vignettes.length > 0 && (
        <div className="proto-rthumbs" aria-hidden="true">
          {vignettes.map((v) => (
            <figure key={v.id}>
              <img src={v.src} alt="" />
              {v.nom && <figcaption>{v.nom}</figcaption>}
            </figure>
          ))}
        </div>
      )}
      <Details analysis={analysis} />
      {familles.length > 0 && (
        <div className="proto-fams">
          {familles.map((f) => (
            <span
              key={f.famille}
              style={{ '--fc': f.couleur } as CSSProperties}
            >
              <i style={{ background: f.couleur }} />
              {f.famille} {Math.round(f.part * 100)} %
            </span>
          ))}
        </div>
      )}
      <Richesse pourcentage={pourcentage} />
      <p className="proto-help">
        {perime
          ? `Votre souvenir a changé\u00A0: cliquez sur ${bouton} pour mettre à jour l’analyse.`
          : `Pour affiner\u00A0: ${question}`}
      </p>
      {suggestions.length > 0 && (
        <div className="proto-suggestions">
          {suggestions.map((mot) => (
            <button
              key={mot}
              type="button"
              className="proto-chip"
              title="Ajouter ce mot à votre souvenir"
              onClick={() => onAjouterMot(mot)}
            >
              {mot}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

// Lieu, Moment, Sensations, Émotion : « à préciser » tant que l'analyse ne
// les donne pas
function Details({ analysis }: { analysis: Analysis | null }) {
  const c = analysis?.comprehension;
  const lignes = [
    { nom: 'Lieu', valeurs: [c?.lieu ?? ''] },
    { nom: 'Moment', valeurs: [c?.moment ?? '', c?.meteo ?? ''] },
    { nom: 'Sensations', valeurs: c?.elements ?? [] },
    { nom: 'Émotion', valeurs: [c?.emotion ?? ''] },
  ];
  return (
    <dl className="proto-det">
      {lignes.map((l) => {
        const valeurs = l.valeurs.map((v) => v.trim()).filter((v) => v !== '');
        return (
          <div key={l.nom}>
            <dt>{l.nom}</dt>
            <dd>
              {valeurs.length > 0 ? valeurs.join(', ') : <em>à préciser</em>}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function Richesse({ pourcentage }: { pourcentage: number }) {
  return (
    <>
      <span className="proto-lbl">
        Richesse de votre souvenir · {pourcentage} %
      </span>
      <div
        className="proto-meter"
        role="meter"
        aria-label="Richesse de votre souvenir"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pourcentage}
      >
        <i style={{ width: `${pourcentage}%` }} />
      </div>
    </>
  );
}
