import type { ReactNode } from 'react';
import './afaire.css';
import { useReglagesProto } from './reglages.tsx';

// Ce qui reste à faire dans le front proto. Contours « À faire » activés
// (interrupteur de l'en-tête proto) : le contenu est entouré d'un contour
// rouge en pointillés, et la raison s'affiche au survol et au focus.
// Désactivés : le contenu seul. À placer dans une page proto (sous .proto).
// bloc : autour d'un bloc entier (un <div>, sur toute la largeur) plutôt
// que d'un texte (un <span>)
export function AFaire({
  raison,
  bloc = false,
  children,
}: {
  raison: string;
  bloc?: boolean;
  children: ReactNode;
}) {
  const { aFaire } = useReglagesProto();
  if (!aFaire) return <>{children}</>;
  const Balise = bloc ? 'div' : 'span';
  return (
    <Balise className={bloc ? 'proto-afaire bloc' : 'proto-afaire'}>
      {children}
      <span className="proto-afaire-raison" role="note">
        À faire&nbsp;: {raison}
      </span>
    </Balise>
  );
}
