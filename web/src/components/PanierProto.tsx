import { useEffect, useRef } from 'react';
import type { Commande } from '../pages/Pistes.tsx';
import type { PisteAffichee } from '../pistes.ts';
import { AFaire } from '../proto/AFaire.tsx';
import { prix } from '../proto/estimations.ts';
import '../proto/proto.css';
import '../proto/tiroir-proto.css';
import '../proto/panier-proto.css';
import {
  contenuDuPanier,
  LignesPanierProto,
  TARIFS,
} from './LignesPanierProto.tsx';

// Le panneau « Votre panier » du front proto, d'après « cartOv » de
// docs/prototype/scent-journey-proto.html : il glisse depuis la droite,
// ouvert par l'icône panier de l'en-tête proto. Il affiche la commande
// gardée dans App (la même que la page Pistes), avec les lignes partagées
// de LignesPanierProto. « Commander mes échantillons » fait comme la page
// Pistes : il mène à l'écran « Votre sélection »

type Props = {
  ouvert: boolean;
  onFermer: () => void;
  // Les pistes du souvenir affiché (pistes.ts) : une piste de la commande
  // qui n'en fait pas partie (souvenir précédent) n'est pas affichée
  pistes: PisteAffichee[];
  commande: Commande;
  onCommandeChange: (commande: Commande) => void;
  // « Commander mes échantillons » : vers l'écran « Votre sélection »
  onCommander: () => void;
};

export function PanierProto({
  ouvert,
  onFermer,
  pistes,
  commande,
  onCommandeChange,
  onCommander,
}: Props) {
  const fenetre = useRef<HTMLDialogElement>(null);

  // <dialog> natif : showModal() gère Échap, le fond inerte et rend le focus
  // à l'icône panier à la fermeture
  useEffect(() => {
    const d = fenetre.current;
    if (!d) return;
    if (ouvert && !d.open) d.showModal();
    if (!ouvert && d.open) d.close();
  }, [ouvert]);

  const { lignes, echantillons, total } = contenuDuPanier(pistes, commande);

  function commander() {
    if (lignes.length === 0) return;
    onFermer();
    onCommander();
  }

  return (
    <dialog
      ref={fenetre}
      className="proto proto-tiroir proto-panier"
      aria-labelledby="proto-panier-titre"
      onClose={onFermer}
    >
      {/* Le fond assombri, comme dans le prototype : un bloc sous le
          tiroir (le ::backdrop reste transparent) ; un clic le ferme */}
      <div className="proto-scrim" aria-hidden="true" onClick={onFermer} />
      <div className="proto-drawer">
        <div className="proto-dhead">
          <h2 id="proto-panier-titre">Votre panier</h2>
          <button
            type="button"
            className="proto-x"
            aria-label="Fermer"
            onClick={onFermer}
          >
            ✕
          </button>
        </div>

        <div className="proto-panier-lignes" aria-live="polite">
          <LignesPanierProto
            lignes={lignes}
            commande={commande}
            onCommandeChange={onCommandeChange}
          />
        </div>

        <div className="proto-panier-bas">
          {lignes.length > 0 && (
            <div className="proto-sum">
              <span>
                {echantillons} échantillon{echantillons > 1 ? 's' : ''}
              </span>
            </div>
          )}
          {lignes.length > 0 && total !== undefined && (
            <div className="proto-sum t">
              <span>Total</span>
              <AFaire raison={TARIFS}>
                <span>{prix(total)}</span>
              </AFaire>
            </div>
          )}
          <button
            type="button"
            className="proto-btn proto-panier-commander"
            disabled={lignes.length === 0}
            onClick={commander}
          >
            Commander mes échantillons
          </button>
          <p className="proto-help">
            Vous créerez votre compte à l'étape suivante pour suivre la
            livraison.
          </p>
        </div>
      </div>
    </dialog>
  );
}
