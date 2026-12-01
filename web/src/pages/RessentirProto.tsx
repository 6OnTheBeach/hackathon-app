import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import type { Analysis, Message, ProfilNote } from '../api.ts';
import { MentionSource } from '../components/MentionSource.tsx';
import { AFaire } from '../proto/AFaire.tsx';
import {
  caractere,
  EAU_DE_PARFUM,
  partsDesNiveaux,
  PRODUITS,
  type Niveaux,
} from '../proto/estimations.ts';
import { FAMILLES, familleDeLApi } from '../proto/familles.ts';
import '../proto/proto.css';
import '../proto/ressentir-proto.css';

// Écran « 3 · Ressentez » du prototype (docs/prototype/scent-journey-proto.html),
// affiché avec VITE_FRONT=proto. Les mêmes données que Ressentir (la
// maquette) : la signature, la roue et le profil de l'analyse, la première
// image choisie dans Explorer, la mention de la source. Ce que l'API ne
// fournit pas (pourcentages de la pyramide, origine des matières, caractère,
// rendu par produit) est dans <AFaire>. Les étapes sont dans l'en-tête proto

// L'ordre d'apparition d'un bloc (animation .ln du prototype)
const ordre = (i: number) => ({ '--i': i }) as CSSProperties;

type Props = {
  analysis: Analysis;
  // L'origine de l'analyse et le modèle qui l'a produite (réponse de l'API)
  source: Message['source'];
  model: string;
  // La première image choisie à l'étape Explorer ; sans image, un fond uni
  image?: string;
  // Le texte du souvenir analysé : sa première phrase est citée
  souvenir: string;
  onRetour: () => void;
  onSuivant: () => void;
};

const ONGLETS = [
  { cle: 'roue', nom: 'La roue' },
  { cle: 'pyramide', nom: 'La pyramide' },
  { cle: 'caractere', nom: 'Le caractère' },
  { cle: 'produit', nom: 'Dans votre produit' },
] as const;

type Onglet = (typeof ONGLETS)[number]['cle'];

const ESTIMATION = "Estimation du prototype, pas fournie par l'IA";

// La première phrase du souvenir, coupée à 110 caractères (le prototype)
function citation(souvenir: string): string {
  const texte = souvenir.trim();
  const premiere = (texte.match(/^[^.!?]+[.!?]?/)?.[0] ?? texte).trim();
  return premiere.length > 110 ? `${premiere.slice(0, 108)}…` : premiere;
}

export function RessentirProto({
  analysis,
  source,
  model,
  image,
  souvenir,
  onRetour,
  onSuivant,
}: Props) {
  const { signature } = analysis;
  const [onglet, setOnglet] = useState<Onglet>('roue');
  // Le produit de l'onglet « Dans votre produit », gardé d'un onglet à
  // l'autre
  const [produit, setProduit] = useState(EAU_DE_PARFUM.id);
  const onglets = useRef<(HTMLButtonElement | null)[]>([]);
  const phrase = citation(souvenir);

  // Les flèches passent d'un onglet à l'autre (motif ARIA des onglets)
  function clavierOnglets(event: KeyboardEvent, i: number) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const n = ONGLETS.length;
    const j = (i + (event.key === 'ArrowRight' ? 1 : n - 1)) % n;
    setOnglet(ONGLETS[j]?.cle ?? 'roue');
    onglets.current[j]?.focus();
  }

  return (
    <div className="proto proto-page proto-ressentir">
      <div className="proto-body">
        <div className="proto-wrap">
          <section
            className="proto-sig-hero ln"
            aria-labelledby="proto-sig-nom"
          >
            {image && <img src={image} alt="" />}
            <div className="proto-sig-hero-in">
              <span className="proto-badge">
                Votre signature olfactive est prête
              </span>
              <NomAnime id="proto-sig-nom" nom={signature.nom} />
              {phrase && <p className="proto-hand">« {phrase} »</p>}
            </div>
          </section>

          <div className="proto-feelhead ln" style={ordre(2)}>
            <div>
              <h2>Votre souvenir, traduit en parfum</h2>
              <p>{signature.description}</p>
              <MentionSource source={source} model={model} />
            </div>
            <div
              className="proto-ftabs"
              role="tablist"
              aria-label="Lire votre fragrance"
            >
              {ONGLETS.map((o, i) => (
                <button
                  key={o.cle}
                  ref={(b) => {
                    onglets.current[i] = b;
                  }}
                  type="button"
                  role="tab"
                  id={`proto-ftab-${o.cle}`}
                  aria-selected={onglet === o.cle}
                  aria-controls="proto-fpane"
                  tabIndex={onglet === o.cle ? 0 : -1}
                  onClick={() => setOnglet(o.cle)}
                  onKeyDown={(e) => clavierOnglets(e, i)}
                >
                  {o.nom}
                </button>
              ))}
            </div>
          </div>

          <div
            className="proto-fpane ln"
            style={ordre(3)}
            id="proto-fpane"
            role="tabpanel"
            aria-labelledby={`proto-ftab-${onglet}`}
          >
            {onglet === 'roue' && <Roue roue={analysis.roue} />}
            {onglet === 'pyramide' && <Pyramide profil={analysis.profil} />}
            {onglet === 'caractere' && (
              <AFaire raison={ESTIMATION} bloc>
                <Caractere roue={analysis.roue} />
              </AFaire>
            )}
            {onglet === 'produit' && (
              <AFaire raison={ESTIMATION} bloc>
                <DansVotreProduit produit={produit} onProduit={setProduit} />
              </AFaire>
            )}
          </div>
        </div>
      </div>

      <div className="proto-bar">
        <button type="button" className="proto-back" onClick={onRetour}>
          ← Mes images
        </button>
        <span className="proto-hint">Étape 3 sur 5</span>
        <div className="proto-bar-droite">
          <button type="button" className="proto-btn" onClick={onSuivant}>
            Préciser mon projet →
          </button>
        </div>
      </div>
    </div>
  );
}

// Le nom de la signature, en serif italique : les lettres apparaissent une à
// une, dans un ordre mélangé (le prototype). Les lecteurs d'écran lisent le
// nom entier
function NomAnime({ id, nom }: { id: string; nom: string }) {
  let k = 0;
  return (
    <h1 id={id} className="proto-signame">
      <span className="sr-only">{nom}</span>
      <span aria-hidden="true">
        {nom.split(' ').map((mot, i) => (
          <span key={i} className="proto-signame-mot">
            {i > 0 && ' '}
            {[...mot].map((lettre, j) => {
              const delai = 250 + ((k++ * 7) % 13) * 85;
              return (
                <span
                  key={j}
                  className="proto-lt"
                  style={{ '--d': `${delai}ms` } as CSSProperties}
                >
                  {lettre}
                </span>
              );
            })}
          </span>
        ))}
      </span>
    </h1>
  );
}

// Un secteur d'anneau, de r0 à r1, entre les angles a0 et a1 (radians)
function arc(r0: number, r1: number, a0: number, a1: number): string {
  const p = (r: number, a: number) =>
    `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  const l = a1 - a0 > Math.PI ? 1 : 0;
  return `M${p(r1, a0)}A${r1} ${r1} 0 ${l} 1 ${p(r1, a1)}L${p(r0, a1)}A${r0} ${r0} 0 ${l} 0 ${p(r0, a0)}Z`;
}

const PAS = 360 / FAMILLES.length;
const GRIS = '#9a9d9a';

type Bulle = { api: string; x: number; y: number };

// La roue du prototype : les 13 familles, celles de l'analyse en couleur
// pleine avec leur pourcentage. Elle tourne au glisser et aux flèches ; une
// infobulle par famille ; la légende la fait tourner jusqu'à une famille
function Roue({ roue }: { roue: Analysis['roue'] }) {
  const [rotation, setRotation] = useState(0);
  const [anime, setAnime] = useState(false);
  const [bulle, setBulle] = useState<Bulle | null>(null);
  const boite = useRef<HTMLDivElement>(null);
  const glisse = useRef<{ angle: number; rotation: number } | null>(null);

  const part = (api: string) =>
    roue.find((r) => r.famille === api)?.pourcentage ?? 0;
  const legende = [...roue].sort((a, b) => b.pourcentage - a.pourcentage);
  const dominante = legende[0];
  const nomDominante = dominante
    ? (familleDeLApi(dominante.famille)?.nom ?? dominante.famille)
    : '';

  function angle(e: PointerEvent) {
    const r = boite.current?.getBoundingClientRect();
    if (!r) return 0;
    return (
      (Math.atan2(
        e.clientY - r.top - r.height / 2,
        e.clientX - r.left - r.width / 2,
      ) *
        180) /
      Math.PI
    );
  }

  function placerBulle(api: string, x: number, y: number) {
    const b = boite.current;
    if (!b) return;
    setBulle({
      api,
      x: Math.max(0, Math.min(x - 110, b.clientWidth - 220)),
      y: Math.max(0, Math.min(y + 14, b.clientHeight - 90)),
    });
  }

  function debut(e: PointerEvent<HTMLDivElement>) {
    glisse.current = { angle: angle(e), rotation };
    e.currentTarget.setPointerCapture(e.pointerId);
    setAnime(false);
  }

  function mouvement(e: PointerEvent<HTMLDivElement>) {
    if (glisse.current) {
      setRotation(glisse.current.rotation + angle(e) - glisse.current.angle);
      setBulle(null);
      return;
    }
    const cible = (e.target as Element).closest?.('[data-f]');
    const api = cible?.getAttribute('data-f');
    const r = e.currentTarget.getBoundingClientRect();
    if (api) placerBulle(api, e.clientX - r.left, e.clientY - r.top);
    else setBulle(null);
  }

  function fin() {
    glisse.current = null;
  }

  function clavier(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    setAnime(false);
    setRotation((r) => r + (e.key === 'ArrowRight' ? 15 : -15));
  }

  // La légende : la roue tourne jusqu'à la famille, son infobulle s'ouvre
  function versFamille(api: string) {
    const i = FAMILLES.findIndex((f) => f.api === api);
    if (i === -1) return;
    setAnime(true);
    setRotation(-(i + 0.5) * PAS);
    const b = boite.current;
    if (b) placerBulle(api, b.clientWidth / 2, b.clientHeight * 0.1);
  }

  const familleBulle = bulle ? familleDeLApi(bulle.api) : undefined;

  return (
    <>
      <p className="proto-help proto-pane-intro">
        Chaque couleur est une famille de parfum. Le pourcentage indique sa
        place dans votre fragrance.
      </p>
      <div className="proto-wheelwrap">
        <div
          ref={boite}
          className="proto-wheelbox"
          tabIndex={0}
          aria-label="Roue olfactive : glissez ou utilisez les flèches pour la faire tourner"
          onPointerDown={debut}
          onPointerMove={mouvement}
          onPointerUp={fin}
          onPointerLeave={() => {
            fin();
            setBulle(null);
          }}
          onKeyDown={clavier}
        >
          <svg
            viewBox="-200 -200 400 400"
            role="img"
            aria-label="Roue olfactive"
          >
            <g
              transform={`rotate(${rotation})`}
              className={anime ? 'proto-wrot anime' : 'proto-wrot'}
            >
              {FAMILLES.map((f, i) => {
                const a0 = (i * PAS * Math.PI) / 180 - Math.PI / 2;
                const pas = (PAS * Math.PI) / 180;
                const present = part(f.api) > 0;
                return (
                  <g key={f.api} data-f={f.api}>
                    <path
                      d={arc(56, 132, a0 + 0.008, a0 + pas - 0.008)}
                      fill={f.couleur}
                      fillOpacity={present ? 0.88 : 0.12}
                    />
                    {[0, 1].map((j) => (
                      <path
                        key={j}
                        d={arc(
                          137,
                          166,
                          a0 + (j * pas) / 2 + 0.008,
                          a0 + ((j + 1) * pas) / 2 - 0.008,
                        )}
                        fill={f.couleur}
                        fillOpacity={present ? 0.35 : 0.05}
                      />
                    ))}
                  </g>
                );
              })}
            </g>
            {/* Les pourcentages, hors du groupe qui tourne : toujours droits */}
            <g>
              {FAMILLES.map((f, i) => {
                const p = part(f.api);
                if (!p) return null;
                const a = (((i + 0.5) * PAS + rotation - 90) * Math.PI) / 180;
                return (
                  <text
                    key={f.api}
                    x={(95 * Math.cos(a)).toFixed(1)}
                    y={(95 * Math.sin(a) + 4).toFixed(1)}
                    textAnchor="middle"
                    className="proto-wlabel"
                  >
                    {p}%
                  </text>
                );
              })}
            </g>
            <circle r="52" fill="#f8f5f0" stroke="rgba(28,25,22,.12)" />
            <text y="-6" textAnchor="middle" className="proto-wdom">
              DOMINANTE
            </text>
            <text y="16" textAnchor="middle" className="proto-wdom-nom">
              {nomDominante}
            </text>
          </svg>
          {bulle && (
            <div
              className="proto-wtip"
              style={{ left: bulle.x, top: bulle.y }}
              aria-hidden="true"
            >
              <b style={{ color: familleBulle?.couleur }}>
                {familleBulle?.nom ?? bulle.api}
                {part(bulle.api) > 0 && ` · ${part(bulle.api)} %`}
              </b>
              {familleBulle && (
                <span>{familleBulle.sousFamilles.join(' · ')}</span>
              )}
            </div>
          )}
        </div>
        <div className="proto-legend">
          {legende.map((r) => {
            const f = familleDeLApi(r.famille);
            return (
              <button
                key={r.famille}
                type="button"
                onClick={() => versFamille(r.famille)}
              >
                <i style={{ background: f?.couleur ?? GRIS }} />
                {f?.nom ?? r.famille}
                <b>{r.pourcentage} %</b>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

const NIVEAUX = [
  {
    cle: 'tete',
    nom: 'Tête',
    duree: 'Les premières minutes',
    titre: 'Notes de tête',
    role: 'Ouvre le parfum\u00A0: ce qu’on sent dans les premières minutes.',
  },
  {
    cle: 'coeur',
    nom: 'Cœur',
    duree: 'Quelques heures',
    titre: 'Notes de cœur',
    role: 'Donne son caractère au parfum pendant plusieurs heures.',
  },
  {
    cle: 'fond',
    nom: 'Fond',
    duree: 'Ce qui reste',
    titre: 'Notes de fond',
    role: 'Reste le plus longtemps\u00A0: la trace qu’on garde.',
  },
] as const;

type Niveau = (typeof NIVEAUX)[number];
type Fiche = { note: ProfilNote; niveau: Niveau };

const NON_FOURNI = "Non fourni par l'API";

// La pyramide : tête, cœur, fond, avec les notes du profil de l'analyse. Les
// pourcentages (répartition du prototype pour une eau de parfum, partagée à
// parts égales entre les notes) et l'origine ne viennent pas de l'API. Un
// clic sur une note ouvre sa fiche
function Pyramide({ profil }: { profil: Analysis['profil'] }) {
  const fenetre = useRef<HTMLDialogElement>(null);
  const [fiche, setFiche] = useState<Fiche | null>(null);
  const parts: Niveaux = partsDesNiveaux(EAU_DE_PARFUM);
  const vide = !profil || NIVEAUX.every(({ cle }) => profil[cle].length === 0);

  function ouvrir(f: Fiche) {
    setFiche(f);
    fenetre.current?.showModal();
  }

  return (
    <>
      <p className="proto-help proto-pane-intro">
        Une fragrance se sent en trois temps&nbsp;: la tête (ce qu’on sent
        d’abord), le cœur, puis le fond (ce qui reste).
      </p>
      {vide ? (
        <p className="proto-pyramide-vide">
          Aucune matière du catalogue Givaudan ne correspond encore précisément
          à votre souvenir. Nos parfumeurs composeront votre pyramide à partir
          de votre roue olfactive.
        </p>
      ) : (
        <div className="proto-strata">
          {NIVEAUX.map((niveau) => {
            const notes = profil[niveau.cle];
            if (notes.length === 0) return null;
            const pct = parts[niveau.cle];
            const pctNote = Math.max(2, Math.round(pct / notes.length));
            return (
              <div key={niveau.cle} className="proto-stratum">
                <span className="proto-lbl">
                  {niveau.nom} · <AFaire raison={NON_FOURNI}>{pct} %</AFaire>
                  <b>{niveau.duree}</b>
                </span>
                <div className="proto-notes">
                  {notes.map((note) => (
                    <button
                      key={`${note.reference}-${note.ingredient}`}
                      type="button"
                      className="proto-note"
                      aria-haspopup="dialog"
                      onClick={() => ouvrir({ note, niveau })}
                    >
                      <i aria-hidden="true" />
                      <span>
                        <b>
                          {note.ingredient} ·{' '}
                          <AFaire raison={NON_FOURNI}>{pctNote} %</AFaire>
                        </b>
                        <small>
                          <AFaire raison={NON_FOURNI}>
                            Origine à préciser
                          </AFaire>
                        </small>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <dialog
        ref={fenetre}
        className="proto-modal"
        aria-labelledby="proto-fiche-titre"
        onClick={(e) => {
          if (e.target === e.currentTarget) fenetre.current?.close();
        }}
      >
        {fiche && (
          <div className="proto-modal-corps">
            <span className="proto-eyebrow">{fiche.niveau.titre}</span>
            <h2 id="proto-fiche-titre" className="proto-fiche-nom">
              {fiche.note.ingredient}
            </h2>
            <p className="proto-fiche-raison">{fiche.note.raison}</p>
            <dl className="proto-det">
              <div>
                <dt>Origine</dt>
                <dd>
                  <AFaire raison={NON_FOURNI}>à préciser</AFaire>
                </dd>
              </div>
              <div>
                <dt>Référence</dt>
                <dd>{fiche.note.reference}</dd>
              </div>
              <div>
                <dt>Son rôle</dt>
                <dd>{fiche.niveau.role}</dd>
              </div>
            </dl>
            <button
              type="button"
              className="proto-btn ghost"
              onClick={() => fenetre.current?.close()}
            >
              Fermer
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}

// Le caractère : 4 axes, un point qui glisse du milieu vers sa position
function Caractere({ roue }: { roue: Analysis['roue'] }) {
  const [pret, setPret] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setPret(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <>
      <p className="proto-help proto-pane-intro">
        Le point montre de quel côté penche votre fragrance. Exemple&nbsp;: plus
        il est à droite, plus elle est fraîche.
      </p>
      <div className="proto-poles">
        {caractere(roue).map(([a, b, v]) => (
          <div key={a} className="proto-pole">
            <span>{a}</span>
            <div
              className="proto-pole-tr"
              role="meter"
              aria-label={`${a} ou ${b}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(v)}
            >
              <i style={{ left: `${pret ? v : 50}%` }} />
            </div>
            <span>{b}</span>
          </div>
        ))}
      </div>
    </>
  );
}

// Dans votre produit : la tête, le cœur et le fond selon le support
function DansVotreProduit({
  produit,
  onProduit,
}: {
  produit: string;
  onProduit: (id: string) => void;
}) {
  const choisi = PRODUITS.find((p) => p.id === produit) ?? EAU_DE_PARFUM;
  const parts = partsDesNiveaux(choisi);
  return (
    <>
      <p className="proto-help proto-pane-intro">
        Un parfum ne se sent pas pareil dans une bougie ou une lessive.
        Choisissez un produit pour voir comment le vôtre évolue.
      </p>
      <div className="proto-row">
        {PRODUITS.map((p) => (
          <button
            key={p.id}
            type="button"
            className="proto-chip"
            aria-pressed={p.id === choisi.id}
            onClick={() => onProduit(p.id)}
          >
            {p.nom}
          </button>
        ))}
      </div>
      <p className="proto-prodtxt">{choisi.texte}</p>
      <div className="proto-bars">
        {NIVEAUX.map((n) => (
          <div key={n.cle} className="proto-bar2">
            <span>{n.nom}</span>
            <div className="proto-meter-fin">
              <i style={{ width: `${parts[n.cle] * 1.6}%` }} />
            </div>
            <b>{parts[n.cle]} %</b>
          </div>
        ))}
      </div>
    </>
  );
}
