import type { CSSProperties } from 'react';
import { EchantillonsProto } from '../components/EchantillonsProto.tsx';
import {
  FormulaireCompteProto,
  SAISIE_VIDE,
} from '../components/FormulaireCompteProto.tsx';
import { contenuDuPanier } from '../components/LignesPanierProto.tsx';
import type { PisteAffichee } from '../pistes.ts';
import '../proto/proto.css';
import '../proto/echantillons-proto.css';
import '../proto/formulaire-proto.css';
import '../proto/identification-proto.css';
import type { CompteSaisie } from './Compte.tsx';
import type { ModeLivraison } from './Livraison.tsx';
import type { Commande } from './Pistes.tsx';

// Écran « Identification » du front proto (VITE_FRONT=proto) : l'étape
// « id » de l'écran Commande du prototype (docs/prototype/scent-journey-
// proto.html, authForm et renderCo). La même saisie du compte que l'écran
// Compte de la maquette, gardée dans App : rien n'est envoyé ni enregistré,
// et le mot de passe n'est gardé que dans cette saisie. « Continuer » mène
// à l'écran Livraison, une fois le compte créé. Les étapes de la commande
// sont dans l'en-tête proto

// L'ordre d'apparition d'un bloc (animation .ln du prototype)
const ordre = (i: number) => ({ '--i': i }) as CSSProperties;

type Props = {
  saisie: CompteSaisie;
  onSaisieChange: (saisie: CompteSaisie) => void;
  // Le compte a été créé (ou « connecté ») sur cet écran
  compteCree: boolean;
  onCompteCree: (cree: boolean) => void;
  pistes: PisteAffichee[];
  commande: Commande;
  modeLivraison: ModeLivraison;
  // Vers « Votre sélection »
  onRetour: () => void;
  // Vers l'écran « Livraison » proto
  onContinuer: () => void;
};

export function IdentificationProto({
  saisie,
  onSaisieChange,
  compteCree,
  onCompteCree,
  pistes,
  commande,
  modeLivraison,
  onRetour,
  onContinuer,
}: Props) {
  const contenu = contenuDuPanier(pistes, commande);

  // « Ce n'est pas moi » : retour à un formulaire vide
  function deconnecter() {
    onSaisieChange(SAISIE_VIDE);
    onCompteCree(false);
  }

  return (
    <div className="proto proto-page proto-identification">
      <div className="proto-body">
        <div className="proto-wrap proto-co">
          <div>
            <span className="proto-eyebrow ln">Commande · 2 sur 3</span>
            <h1 className="ln" style={ordre(1)}>
              {compteCree ? `Bonjour ${saisie.prenom}` : 'Votre compte'}
            </h1>

            <div className="proto-co-corps ln" style={ordre(2)}>
              {compteCree ? (
                <>
                  <p className="proto-lead proto-connecte">
                    Vous êtes connecté avec {saisie.email}.
                  </p>
                  <button
                    type="button"
                    className="proto-lien"
                    onClick={deconnecter}
                  >
                    Ce n'est pas moi
                  </button>
                </>
              ) : (
                <FormulaireCompteProto
                  saisie={saisie}
                  onSaisieChange={onSaisieChange}
                  onCompteCree={onCompteCree}
                  prefixe="proto-id"
                />
              )}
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
          ← Panier
        </button>
        <span className="proto-hint">
          Pour suivre la livraison et retrouver vos souvenirs.
        </span>
        <div className="proto-bar-droite">
          <button
            type="button"
            className="proto-btn"
            disabled={!compteCree}
            title={compteCree ? undefined : "Créez d'abord votre compte"}
            onClick={onContinuer}
          >
            Continuer →
          </button>
        </div>
      </div>
    </div>
  );
}
