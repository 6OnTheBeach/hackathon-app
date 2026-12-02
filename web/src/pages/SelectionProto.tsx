import type { CSSProperties } from 'react';
import {
  contenuDuPanier,
  LignesPanierProto,
  TARIFS,
} from '../components/LignesPanierProto.tsx';
import type { PisteAffichee } from '../pistes.ts';
import { AFaire } from '../proto/AFaire.tsx';
import { prix } from '../proto/estimations.ts';
import '../proto/proto.css';
import '../proto/selection-proto.css';
import { MODES, type ModeLivraison } from './Livraison.tsx';
import type { Commande } from './Pistes.tsx';

// Écran « Votre sélection » du front proto (VITE_FRONT=proto) : la première
// étape (« panier ») de l'écran Commande du prototype
// (docs/prototype/scent-journey-proto.html). La même commande que la page
// Pistes et le panneau panier, avec les mêmes lignes (LignesPanierProto).
// « Continuer » fait ce que faisait « Commander » : ajout au panier, puis
// écran Compte. Les étapes de la commande sont dans l'en-tête proto

// L'ordre d'apparition d'un bloc (animation .ln du prototype)
const ordre = (i: number) => ({ '--i': i }) as CSSProperties;

// Le prix indicatif de l'envoi selon le mode de l'écran Livraison, repris du
// prototype : Standard et En main propre (son « Retrait ») offerts,
// Express 12 €
const PRIX_ENVOI: Record<ModeLivraison, number> = {
  standard: 0,
  express: 12,
  'main-propre': 0,
};

type Props = {
  // Les pistes du souvenir (pistes.ts)
  pistes: PisteAffichee[];
  commande: Commande;
  onCommandeChange: (commande: Commande) => void;
  // Le mode d'envoi choisi sur l'écran Livraison (Standard par défaut)
  modeLivraison: ModeLivraison;
  onRetour: () => void;
  // Ajout au panier, puis écran Compte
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
  const { lignes, echantillons, total } = contenuDuPanier(pistes, commande);
  const envoi = PRIX_ENVOI[modeLivraison];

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

          <aside className="proto-panel proto-co-panel ln" style={ordre(3)}>
            <span className="proto-lbl">Vos échantillons</span>
            {lignes.length === 0 ? (
              <p className="proto-help">Aucun échantillon.</p>
            ) : (
              <div className="proto-labs">
                {lignes.map((l) => (
                  <div key={`${l.piste.id}-${l.format}`} className="proto-lab">
                    {l.piste.image ? (
                      <img src={l.piste.image} alt="" />
                    ) : (
                      <span className="proto-lab-vide" aria-hidden="true" />
                    )}
                    Piste {l.piste.lettre}
                    <b>{l.piste.nom}</b>
                    {l.format}
                    <br />× {l.quantite}
                  </div>
                ))}
              </div>
            )}

            {/* Le récapitulatif ; les prix seulement si tous les formats en
                ont (pas ceux de la maquette, avec « Mes modifications ») */}
            {total === undefined ? (
              <div className="proto-sum">
                <span>Échantillons</span>
                <span>{echantillons}</span>
              </div>
            ) : (
              <>
                <div className="proto-sum">
                  <span>Échantillons</span>
                  <AFaire raison={TARIFS}>
                    <span>{prix(total)}</span>
                  </AFaire>
                </div>
                <div className="proto-sum">
                  <span>Envoi · {MODES[modeLivraison].titre}</span>
                  <AFaire raison={TARIFS}>
                    <span>{prix(envoi)}</span>
                  </AFaire>
                </div>
                <div className="proto-sum t">
                  <span>Total</span>
                  <AFaire raison={TARIFS}>
                    <span>{prix(total + envoi)}</span>
                  </AFaire>
                </div>
              </>
            )}
          </aside>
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
