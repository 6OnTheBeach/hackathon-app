import { useEffect, useRef, useState } from 'react';
import { ambianceActive, basculerAmbiance } from '../proto/ambiance.ts';
import '../proto/proto.css';
import '../proto/header-proto.css';
import { MODIFICATIONS, useReglagesProto } from '../proto/reglages.tsx';

// L'en-tête du front proto (VITE_FRONT=proto), d'après la barre « .top » de
// docs/prototype/scent-journey-proto.html et sa barre de progression. Mêmes
// props que Header (la maquette) : panier, le nombre d'échantillons ;
// onAccueil, la marque ramène à l'accueil. etape : l'étape courante du
// parcours (0 à 4), null sur l'accueil (pas d'étapes, comme dans le
// prototype). Porte aussi les interrupteurs des réglages proto et le bouton de
// l'ambiance sonore

// Les étapes du parcours, par défaut ; la commande passe les siennes
// (Panier, Identification, Livraison)
const ETAPES_PARCOURS = [
  'Raconter',
  'Explorer',
  'Ressentir',
  'Projet',
  'Envoi',
];

export function HeaderProto({
  panier: nombre = 0,
  onAccueil,
  etape,
  etapes = ETAPES_PARCOURS,
  libelleEtapes = 'Étapes du parcours',
  onPanier,
  onCompte,
}: {
  panier?: number;
  onAccueil: () => void;
  etape: number | null;
  etapes?: string[];
  libelleEtapes?: string;
  // L'icône panier ouvre le panneau du panier (PanierProto) ; sans
  // onPanier, une simple icône
  onPanier?: () => void;
  // L'icône compte ouvre le panneau « Mon compte » (CompteProto) ; sans
  // onCompte, une simple icône
  onCompte?: () => void;
}) {
  const { modifications, setModifications, aFaire, setAFaire } =
    useReglagesProto();
  const progression = etape === null ? 0 : ((etape + 1) / etapes.length) * 100;

  // L'ambiance sonore (proto/ambiance.ts) : son état est relu à chaque
  // nouvel en-tête, la nappe continuant d'un écran à l'autre
  const [son, setSon] = useState(ambianceActive);
  // Le message affiché quelques secondes en bas de l'écran (le « toast » du
  // prototype) ; null : aucun
  const [message, setMessage] = useState<string | null>(null);
  const minuterie = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(minuterie.current), []);

  function afficher(texte: string) {
    setMessage(texte);
    window.clearTimeout(minuterie.current);
    minuterie.current = window.setTimeout(() => setMessage(null), 2600);
  }

  async function basculerSon() {
    try {
      setSon(await basculerAmbiance());
    } catch {
      afficher("Le son n'est pas disponible ici.");
    }
  }

  return (
    <div className="proto proto-entete">
      <header className="proto-top">
        <button
          type="button"
          className="proto-brand"
          aria-label="Givaudan Scent Journey, retour à l'accueil"
          onClick={onAccueil}
        >
          Givaudan<small>Scent Journey</small>
        </button>

        {etape !== null && (
          <ol className="proto-steps" aria-label={libelleEtapes}>
            {etapes.map((nom, i) => (
              <li
                key={nom}
                className={i < etape ? 'done' : i === etape ? 'now' : undefined}
                aria-current={i === etape ? 'step' : undefined}
              >
                <i aria-hidden="true">{i < etape ? '✓' : i + 1}</i>
                <span>{nom}</span>
                {i < etape && <span className="sr-only"> (faite)</span>}
              </li>
            ))}
          </ol>
        )}

        <nav className="proto-tools" aria-label="Outils">
          <div className="proto-reglages">
            <Interrupteur
              actif={aFaire}
              onChange={setAFaire}
              titre="Contours rouges autour de ce qui reste à faire"
            >
              À faire
            </Interrupteur>
            <Interrupteur
              actif={modifications}
              onChange={setModifications}
              titre={`Activé : ${MODIFICATIONS.join(' ; ')}`}
            >
              Mes modifications
            </Interrupteur>
          </div>

          <button
            type="button"
            aria-label="Ambiance sonore"
            aria-pressed={son}
            onClick={() => void basculerSon()}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              aria-hidden="true"
            >
              <path d="M4 9v6h4l5 4V5L8 9z" />
              <path d="M16 9c1.5 1.5 1.5 4.5 0 6" opacity={son ? 1 : 0.25} />
            </svg>
          </button>

          {/* Le panier : un bouton qui ouvre le panneau du panier (sans
              onPanier, une icône). Le compte : un bouton qui ouvre le
              panneau « Mon compte » (sans onCompte, une icône) */}
          {(() => {
            const libelle =
              nombre > 0
                ? `Panier\u00A0: ${nombre} échantillon${nombre > 1 ? 's' : ''}`
                : 'Panier vide';
            const contenu = (
              <>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  aria-hidden="true"
                >
                  <path d="M5 8h14l-1 13H6z" />
                  <path d="M9 8V6a3 3 0 0 1 6 0v2" />
                </svg>
                {nombre > 0 && (
                  <span className="proto-tool-n" aria-hidden="true">
                    {nombre}
                  </span>
                )}
              </>
            );
            return onPanier ? (
              <button
                type="button"
                className="proto-tool"
                aria-label={libelle}
                aria-haspopup="dialog"
                onClick={onPanier}
              >
                {contenu}
              </button>
            ) : (
              <span className="proto-tool" role="img" aria-label={libelle}>
                {contenu}
              </span>
            );
          })()}
          {(() => {
            const icone = (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                aria-hidden="true"
              >
                <circle cx="12" cy="9" r="3.6" />
                <path d="M5 20c1-3.4 3.6-5 7-5s6 1.6 7 5" />
              </svg>
            );
            return onCompte ? (
              <button
                type="button"
                className="proto-tool proto-compte"
                aria-label="Mon compte"
                aria-haspopup="dialog"
                onClick={onCompte}
              >
                {icone}
              </button>
            ) : (
              <span
                className="proto-tool proto-compte"
                role="img"
                aria-label="Mon compte"
              >
                {icone}
              </span>
            );
          })()}
        </nav>
      </header>
      <p className={message ? 'proto-toast on' : 'proto-toast'} role="status">
        {message}
      </p>
      <div className="proto-mprog" aria-hidden="true">
        <i style={{ width: `${progression}%` }} />
      </div>
    </div>
  );
}

function Interrupteur({
  actif,
  onChange,
  titre,
  children,
}: {
  actif: boolean;
  onChange: (actif: boolean) => void;
  titre: string;
  children: string;
}) {
  return (
    <button
      type="button"
      className="proto-interrupteur"
      aria-pressed={actif}
      title={titre}
      onClick={() => onChange(!actif)}
    >
      <span className="proto-interrupteur-piste" aria-hidden="true" />
      {children}
    </button>
  );
}
