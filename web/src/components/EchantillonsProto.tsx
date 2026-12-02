import type { CSSProperties } from 'react';
import { MODES, type ModeLivraison } from '../pages/Livraison.tsx';
import { AFaire } from '../proto/AFaire.tsx';
import { prix } from '../proto/estimations.ts';
import '../proto/proto.css';
import '../proto/echantillons-proto.css';
import { TARIFS, type ContenuPanier } from './LignesPanierProto.tsx';

// Le panneau « Vos échantillons » de l'écran Commande du prototype
// (docs/prototype/scent-journey-proto.html : coLabs, coSum), partagé par
// les écrans « Votre sélection » et « Identification » du front proto : une
// étiquette par ligne du panier, puis le récapitulatif

// Le prix indicatif de l'envoi selon le mode de l'écran Livraison, repris du
// prototype : Standard et En main propre (son « Retrait ») offerts,
// Express 12 €
const PRIX_ENVOI: Record<ModeLivraison, number> = {
  standard: 0,
  express: 12,
  'main-propre': 0,
};

export function EchantillonsProto({
  contenu,
  modeLivraison,
  style,
}: {
  contenu: ContenuPanier;
  // Le mode d'envoi choisi sur l'écran Livraison (Standard par défaut)
  modeLivraison: ModeLivraison;
  // L'ordre d'apparition du panneau (animation .ln)
  style?: CSSProperties;
}) {
  const { lignes, echantillons, total } = contenu;
  const envoi = PRIX_ENVOI[modeLivraison];

  return (
    <aside className="proto-panel proto-co-panel ln" style={style}>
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

      {/* Le récapitulatif ; les prix seulement si tous les formats en ont
          (pas ceux de la maquette, avec « Mes modifications ») */}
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
  );
}
