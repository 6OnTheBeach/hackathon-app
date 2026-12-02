import type { CSSProperties } from 'react';
import { EchantillonsProto } from '../components/EchantillonsProto.tsx';
import {
  contenuDuPanier,
  LignesPanierProto,
} from '../components/LignesPanierProto.tsx';
import type { PisteAffichee } from '../pistes.ts';
import '../proto/proto.css';
import '../proto/selection-proto.css';
import type { ModeLivraison } from './Livraison.tsx';
import type { Commande } from './Pistes.tsx';

// Écran « Votre sélection » du front proto (VITE_FRONT=proto) : la première
// étape (« panier ») de l'écran Commande du prototype
// (docs/prototype/scent-journey-proto.html). La même commande que la page
// Pistes et le panneau panier, avec les mêmes lignes (LignesPanierProto).
// « Continuer » ajoute au panier, puis mène à l'écran « Identification ».
// Les étapes de la commande sont dans l'en-tête proto

// L'ordre d'apparition d'un bloc (animation .ln du prototype)
const ordre = (i: number) => ({ '--i': i }) as CSSProperties;

type Props = {
  // Les pistes du souvenir (pistes.ts)
  pistes: PisteAffichee[];
  commande: Commande;
  onCommandeChange: (commande: Commande) => void;
  // Le mode d'envoi choisi sur l'écran Livraison (Standard par défaut)
  modeLivraison: ModeLivraison;
  onRetour: () => void;
  // Ajout au panier, puis écran « Identification »
  onContinuer: () => void;
};

export function SelectionProto({
  pistes,
  commande,
  onCommandeChange,
  modeLivraison,
  onRetour,
  onContinuer,
}: Props) {
  const contenu = contenuDuPanier(pistes, commande);
  const { lignes } = contenu;

  return (
    <div className="proto proto-page proto-selection">
      <div className="proto-body">
        <div className="proto-wrap proto-co">
          <div>
            <span className="proto-eyebrow ln">Commande · 1 sur 3</span>
            <h1 className="ln" style={ordre(1)}>
              Votre sélection
            </h1>
            <div className="proto-co-lignes ln" style={ordre(2)}>
              <LignesPanierProto
                lignes={lignes}
                commande={commande}
                onCommandeChange={onCommandeChange}
              />
            </div>
          </div>

          <EchantillonsProto
            contenu={contenu}
            modeLivraison={modeLivraison}
            style={ordre(3)}
          />
        </div>
      </div>

      <div className="proto-bar">
        <button type="button" className="proto-back" onClick={onRetour}>
          ← Mes pistes
        </button>
        <span className="proto-hint">
          Vous créerez votre compte à l'étape suivante pour suivre la livraison.
        </span>
        <div className="proto-bar-droite">
          <button
            type="button"
            className="proto-btn"
            disabled={lignes.length === 0}
            onClick={onContinuer}
          >
            Continuer →
          </button>
        </div>
      </div>
    </div>
  );
}
