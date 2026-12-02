import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { AnalyseState } from '../App.tsx';
import pluie from '../assets/brief-pluie.png';
import { AFaire } from '../proto/AFaire.tsx';
import { familleDeLApi } from '../proto/familles.ts';
import '../proto/proto.css';
import '../proto/distillation-proto.css';
import { richesse } from '../richesse.ts';

// Écran « Distillation » du prototype (docs/prototype/scent-journey-proto.html),
// en front proto, sans « Mes modifications » : il occupe l'attente de
// l'analyse (de 20 s à 2 min), lancée par App.distiller au clic sur « Voir
// mon univers » (le même appel qu'aujourd'hui). Il ne fait aucun appel :
// - analyse réussie : « Votre signature est prête », puis onReussite
//   (Explorer) ;
// - erreur ou souvenir hors démo : onEchec (Raconter, qui affiche le
//   message comme aujourd'hui).
// La jauge « Précision » et les questions sont dans <AFaire>

type Props = {
  state: AnalyseState;
  // Le souvenir en cours d'analyse : ses mots volent vers le halo
  souvenir: string;
  onReussite: () => void;
  onEchec: () => void;
};

// Les messages qui défilent en boucle pendant l'attente (ceux du prototype,
// sans « Croisement avec 1 000 articles scientifiques… », faux pour notre
// RAG, ni « Lecture des couleurs de l'image… » : pas d'image chez nous)
const MESSAGES = [
  'Extraction des notes…',
  'Lecture de l’émotion…',
  'Recherche dans le catalogue de matières…',
  'Condensation des gouttes…',
];
const DUREE_MESSAGE = 2500;

// Le halo pendant l'attente : les beiges neutres du prototype
const NEUTRES = ['#dcb98a', '#b98758', '#dcb98a', '#b98758'];

// Les questions du prototype (les 4 premières : ses règles pour en sauter
// une viennent du lexique local). Les réponses ne vont nulle part
const QUESTIONS = [
  {
    q: 'Qu’est-ce qui vous a le plus marqué dans ce souvenir\u00A0?',
    choix: ['Une odeur précise', 'La lumière', 'Une matière', 'Une personne'],
  },
  { q: 'C’était plutôt dedans ou dehors\u00A0?', choix: ['Dedans', 'Dehors'] },
  {
    q: 'Quelle saison\u00A0?',
    choix: ['Printemps', 'Été', 'Automne', 'Hiver'],
  },
  {
    q: 'Une odeur plutôt fraîche, chaude, sucrée ou terreuse\u00A0?',
    choix: ['Fraîche', 'Chaude', 'Sucrée', 'Terreuse'],
  },
];
// La première question arrive après quelques messages, comme dans le
// prototype
const DELAI_QUESTIONS = 3000;

// Les mots qui volent : sans lexique local, les plus longs du souvenir,
// sans doublon, 10 au plus
function motsDuSouvenir(souvenir: string): string[] {
  const vus = new Set<string>();
  const mots: string[] = [];
  for (const mot of souvenir.match(/[\p{L}][\p{L}'’-]*/gu) ?? []) {
    const cle = mot.toLowerCase();
    if (vus.has(cle)) continue;
    vus.add(cle);
    mots.push(mot);
  }
  return mots.sort((a, b) => b.length - a.length).slice(0, 10);
}

type Vol = { mot: string; dx: string; dy: string; delai: string };

function prefereMoinsDAnimations(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

export function DistillationProto({
  state,
  souvenir,
  onReussite,
  onEchec,
}: Props) {
  const [reduit] = useState(prefereMoinsDAnimations);
  const [message, setMessage] = useState(0);
  const [question, setQuestion] = useState<number | null>(null);
  const premierChoix = useRef<HTMLButtonElement>(null);
  const pret = state.kind === 'done';

  // Chaque mot part d'un point au hasard autour du halo (tiré une fois)
  const [vols] = useState<Vol[]>(() =>
    reduit
      ? []
      : motsDuSouvenir(souvenir).map((mot, i) => {
          const a = Math.random() * Math.PI * 2;
          return {
            mot,
            dx: `${(Math.cos(a) * 44).toFixed(1)}vw`,
            dy: `${(Math.sin(a) * 40).toFixed(1)}vh`,
            delai: `${450 + i * 300}ms`,
          };
        }),
  );

  // Les rappels de la dernière version des props : l'effet ne dépend que de
  // l'état de l'analyse
  const rappels = useRef({ onReussite, onEchec });
  useEffect(() => {
    rappels.current = { onReussite, onEchec };
  });

  // La fin de l'attente : signature prête puis Explorer, ou retour à
  // Raconter
  useEffect(() => {
    if (state.kind === 'loading') return;
    if (state.kind !== 'done') {
      rappels.current.onEchec();
      return;
    }
    const id = window.setTimeout(
      () => rappels.current.onReussite(),
      reduit ? 250 : 2700,
    );
    return () => window.clearTimeout(id);
  }, [state.kind, reduit]);

  // Les messages en boucle, tant que la réponse n'est pas arrivée
  useEffect(() => {
    if (pret) return;
    const id = window.setInterval(
      () => setMessage((m) => (m + 1) % MESSAGES.length),
      DUREE_MESSAGE,
    );
    return () => window.clearInterval(id);
  }, [pret]);

  // La première question, après quelques messages
  useEffect(() => {
    const id = window.setTimeout(() => setQuestion(0), DELAI_QUESTIONS);
    return () => window.clearTimeout(id);
  }, []);

  // Le focus va au premier choix de chaque question, comme dans le prototype
  useEffect(() => {
    premierChoix.current?.focus();
  }, [question]);

  // Les couleurs du halo : neutres pendant l'attente, puis celles des
  // familles principales de la roue
  const couleurs = pret
    ? (() => {
        const roue = [...state.analysis.roue].sort(
          (a, b) => b.pourcentage - a.pourcentage,
        );
        const c = roue
          .map((r) => familleDeLApi(r.famille)?.couleur)
          .filter((x): x is string => !!x);
        return c.length > 0
          ? NEUTRES.map((n, i) => c[i % c.length] ?? n)
          : NEUTRES;
      })()
    : NEUTRES;

  const precision = pret
    ? richesse(state.analysis.comprehension).pourcentage
    : 0;
  const questionAffichee =
    !pret && question !== null && question < QUESTIONS.length
      ? QUESTIONS[question]
      : undefined;

  return (
    <div
      className={
        reduit ? 'proto proto-distillation reduit' : 'proto proto-distillation'
      }
    >
      <div className="proto-distillation-fond" aria-hidden="true">
        <img src={pluie} alt="" />
      </div>

      <div className="proto-distillation-corps">
        <div className="proto-slot" aria-hidden="true">
          <div className="proto-aura">
            {couleurs.map((c, i) => (
              <i key={i} style={{ '--c': c } as CSSProperties} />
            ))}
          </div>
          <div className="proto-vols">
            {vols.map((v) => (
              <span
                key={v.mot}
                className="proto-vol"
                style={
                  {
                    '--dx': v.dx,
                    '--dy': v.dy,
                    animationDelay: v.delai,
                  } as CSSProperties
                }
              >
                {v.mot}
              </span>
            ))}
          </div>
        </div>

        <h1 className="proto-badge">Distillation de votre souvenir</h1>
        <p className="proto-ticker" aria-hidden="true">
          {pret ? 'Votre signature est prête' : MESSAGES[message]}
        </p>
        <p className="sr-only" role="status">
          {pret
            ? 'Votre signature est prête'
            : 'Analyse de votre souvenir en cours, de 20 secondes à 2 minutes'}
        </p>

        <AFaire raison="Calcul local du prototype">
          <div className="proto-prec">
            <span className="proto-lbl">Précision · {precision} %</span>
            <div className="proto-prec-meter">
              <i style={{ width: `${precision}%` }} />
            </div>
          </div>
        </AFaire>
      </div>

      {questionAffichee && question !== null && (
        <div className="proto-qcard">
          <AFaire raison="Les réponses ne sont pas envoyées à l'IA" bloc>
            <div className="proto-qcard-panel">
              <span className="proto-lbl">
                Question {question + 1} · pour affiner
              </span>
              <h2>{questionAffichee.q}</h2>
              <div className="proto-row">
                {questionAffichee.choix.map((c, i) => (
                  <button
                    key={c}
                    ref={i === 0 ? premierChoix : undefined}
                    type="button"
                    className="proto-chip"
                    onClick={() => setQuestion(question + 1)}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="proto-qcard-passer"
                onClick={() => setQuestion(question + 1)}
              >
                Passer
              </button>
            </div>
          </AFaire>
        </div>
      )}
    </div>
  );
}
