import type { ReactNode } from 'react';
import './afaire.css';
import { useReglagesProto } from './reglages.tsx';

// Ce qui reste à faire dans le front proto. Contours « À faire » activés
// (interrupteur de l'en-tête proto) : le contenu est entouré d'un contour
// rouge en pointillés, et la raison s'affiche au survol et au focus.
// Désactivés : le contenu seul. À placer dans une page proto (sous .proto)
export function AFaire({
  raison,
  children,
}: {
  raison: string;
  children: ReactNode;
}) {
  const { aFaire } = useReglagesProto();
  if (!aFaire) return <>{children}</>;
  return (
    <span className="proto-afaire">
      {children}
      <span className="proto-afaire-raison" role="note">
        À faire&nbsp;: {raison}
      </span>
    </span>
  );
}
