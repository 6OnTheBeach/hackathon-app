import { useEffect, useState, type ReactNode } from 'react';
import { cleJour, dateLongue, datesSuivi } from '../livraison-dates.ts';
import type { ConfirmationCommande } from '../pages/Confirmation.tsx';
import type { ModeLivraison } from '../pages/Livraison.tsx';
import { AFaire } from '../proto/AFaire.tsx';
import '../proto/proto.css';
import '../proto/suivi-proto.css';

// Le suivi d'une commande du front proto (VITE_FRONT=proto), d'après
// trackHTML de docs/prototype/scent-journey-proto.html : la frise en 6
// étapes, simulée (une étape de plus toutes les 40 secondes depuis la
// confirmation), puis les cases Commande, Livraison estimée (calculée comme
// dans la maquette, livraison-dates.ts) et Heure. Partagé par l'écran
// Confirmation et l'onglet Commandes du panneau « Mon compte »

// Les étapes du prototype (ETAPES) et la durée d'une étape de démonstration
// (CONFIG.DEMO_ETAPE_S)
const ETAPES = [
  'Souvenir reçu',
  'Formulation par nos parfumeurs',
  'Macération',
  'Mise en fiole',
  'Expédiée',
  'Livrée',
];
export const DUREE_ETAPE_S = 40;

type Props = {
  confirmation: ConfirmationCommande;
  modeLivraison: ModeLivraison;
  // Affiché au-dessus de la frise, dans le même <AFaire> (la phrase
  // « Démonstration : … » de l'écran Confirmation)
  children?: ReactNode;
};

// L'étape simulée, de 0 (Souvenir reçu) à 5 (Livrée)
function etapeSimulee(confirmation: Date, maintenant: Date): number {
  const secondes = (maintenant.getTime() - confirmation.getTime()) / 1000;
  return Math.min(
    ETAPES.length - 1,
    Math.max(0, Math.floor(secondes / DUREE_ETAPE_S)),
  );
}

const deuxChiffres = (n: number) => String(n).padStart(2, '0');

function heure(date: Date): string {
  return `${deuxChiffres(date.getHours())}:${deuxChiffres(date.getMinutes())}:${deuxChiffres(date.getSeconds())}`;
}

export function SuiviProto({ confirmation, modeLivraison, children }: Props) {
  const [maintenant, setMaintenant] = useState(() => new Date());

  // L'horloge et le suivi simulé avancent chaque seconde
  useEffect(() => {
    const minuteur = window.setInterval(() => setMaintenant(new Date()), 1000);
    return () => window.clearInterval(minuteur);
  }, []);

  const dates = datesSuivi(confirmation.date, modeLivraison);
  const etape = etapeSimulee(confirmation.date, maintenant);

  return (
    <>
      <AFaire raison="Simulation : aucun suivi réel" bloc>
        {children}
        <div className="proto-suivi">
          {/* Le trait qui relie l'étape 1 à l'étape en cours */}
          <span
            className="proto-suivi-progression"
            aria-hidden="true"
            style={{ width: `${(etape / (ETAPES.length - 1)) * 83.4}%` }}
          />
          <ol aria-label="Suivi de la commande">
            {ETAPES.map((nom, i) => (
              <li
                key={nom}
                className={i < etape ? 'done' : i === etape ? 'now' : undefined}
                aria-current={i === etape ? 'step' : undefined}
              >
                <i aria-hidden="true" />
                {nom}
                {i < etape && <span className="sr-only"> (faite)</span>}
              </li>
            ))}
          </ol>
        </div>
      </AFaire>

      <dl className="proto-suivi-reperes">
        <div>
          <dt className="proto-lbl">Commande</dt>
          <dd className="proto-suivi-chiffres">{confirmation.numero}</dd>
        </div>
        <div>
          <dt className="proto-lbl">Livraison estimée</dt>
          <dd>
            {dates.livree ? (
              <time dateTime={cleJour(dates.livree)}>
                {dateLongue(dates.livree)}
              </time>
            ) : (
              'À convenir avec votre interlocuteur'
            )}
          </dd>
        </div>
        <div>
          <dt className="proto-lbl">Heure</dt>
          <dd className="proto-suivi-chiffres">
            <time dateTime={maintenant.toISOString()}>{heure(maintenant)}</time>
          </dd>
        </div>
      </dl>
    </>
  );
}
