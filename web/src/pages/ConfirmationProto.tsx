import type { CSSProperties } from 'react';
import { SuiviProto, DUREE_ETAPE_S } from '../components/SuiviProto.tsx';
import { ADRESSES, libelleAdresse, ligneAdresse } from '../mocks/adresses.ts';
import type { PisteAffichee } from '../pistes.ts';
import '../proto/proto.css';
import '../proto/accueil-proto.css';
import '../proto/confirmation-proto.css';
import { useReglagesProto } from '../proto/reglages.tsx';
import type { CompteSaisie } from './Compte.tsx';
import type { ConfirmationCommande } from './Confirmation.tsx';
import { MODES, type LivraisonChoix } from './Livraison.tsx';
import type { AdresseProto } from './LivraisonProto.tsx';
import { nombreEchantillons, type Commande } from './Pistes.tsx';

// Écran « Confirmation » du front proto (VITE_FRONT=proto) : l'écran
// « confirmation » du prototype (docs/prototype/scent-journey-proto.html,
// renderOk et trackHTML). Les mêmes données que Confirmation.tsx (pistes,
// commande, compte, livraison, numéro et date de la confirmation, date de
// livraison estimée de livraison-dates.ts) ; rien n'est enregistré. Pas de
// retour vers la commande : elle est passée. « Nouveau souvenir » remet le
// parcours à zéro (voir nouveauSouvenir dans App.tsx)

// L'ordre d'apparition d'un bloc (animation .ln du prototype)
const ordre = (i: number) => ({ '--i': i }) as CSSProperties;

type Props = {
  // La signature du souvenir analysé
  signature: string;
  // Les pistes du souvenir (pistes.ts) : la commande dit lesquelles
  pistes: PisteAffichee[];
  commande: Commande;
  compte: CompteSaisie;
  livraison: LivraisonChoix;
  // L'adresse saisie dans le formulaire du prototype (Livraison proto)
  adresse: AdresseProto;
  confirmation: ConfirmationCommande;
  // « Suivre dans mon compte » : le panneau « Mon compte », onglet Commandes
  onSuivreCompte: () => void;
  // Remet le parcours à zéro, puis Raconter
  onNouveauSouvenir: () => void;
};

// La ligne de livraison : la remise en main propre, sinon le mode et
// l'adresse réellement choisie (le formulaire du prototype, ou les adresses
// de la maquette avec « Mes modifications »)
function ligneLivraison(
  livraison: LivraisonChoix,
  adresse: AdresseProto,
  societe: string,
  modifications: boolean,
): string {
  if (livraison.mode === 'main-propre') {
    return 'Remise en main propre par votre interlocuteur';
  }
  const mode = `Livraison ${MODES[livraison.mode].titre.toLowerCase()}`;
  if (modifications) {
    const choisie = ADRESSES[livraison.adresse];
    return `${mode} · ${libelleAdresse(choisie, societe)}, ${ligneAdresse(choisie)}`;
  }
  const ville = `${adresse.codePostal.trim()} ${adresse.ville.trim()}`.trim();
  const morceaux = [adresse.adresse.trim(), ville, adresse.pays].filter(
    (m) => m !== '',
  );
  return `${mode} · ${morceaux.join(', ')}`;
}

export function ConfirmationProto({
  signature,
  pistes: toutes,
  commande,
  compte,
  livraison,
  adresse,
  confirmation,
  onSuivreCompte,
  onNouveauSouvenir,
}: Props) {
  const { modifications } = useReglagesProto();
  const pistes = toutes.filter((p) => p.id in commande.pistes);
  // Les pistes du souvenir affiché seulement, comme le compteur du panier
  const echantillons = nombreEchantillons({
    pistes: Object.fromEntries(
      pistes.map((p) => [p.id, commande.pistes[p.id] ?? 0]),
    ),
    formats: commande.formats,
  });
  const prenom = compte.prenom.trim();

  return (
    <div className="proto proto-page proto-confirmation">
      <div className="proto-body">
        <div className="proto-wrap proto-ok">
          {/* Les photos des pistes commandées : décoratives */}
          <div className="proto-ok-photos" aria-hidden="true">
            {pistes.slice(0, 3).map((p) => (
              <figure key={p.id}>
                {p.image && <img src={p.image} alt="" />}
                <figcaption>
                  Piste {p.lettre} · {p.nom}
                </figcaption>
              </figure>
            ))}
          </div>

          <div>
            <span className="proto-eyebrow ln">Commande confirmée</span>
            <h1 className="ln" style={ordre(1)}>
              {prenom !== '' ? `Merci, ${prenom}.` : 'Merci.'}
            </h1>
            <p className="proto-lead ln" style={ordre(2)}>
              Nos parfumeurs préparent {echantillons} échantillon
              {echantillons > 1 ? 's' : ''} inspirés de « {signature} ».
            </p>

            <div className="ln" style={ordre(3)}>
              <SuiviProto
                confirmation={confirmation}
                modeLivraison={livraison.mode}
              >
                <p className="proto-lead">
                  Démonstration : le suivi avance d'une étape toutes les{' '}
                  {DUREE_ETAPE_S} secondes.
                </p>
              </SuiviProto>

              <p className="proto-help proto-ok-livraison">
                {ligneLivraison(
                  livraison,
                  adresse,
                  compte.societe.trim(),
                  modifications,
                )}
              </p>
            </div>

            <div className="proto-row proto-ok-actions ln" style={ordre(4)}>
              <button
                type="button"
                className="proto-btn"
                aria-haspopup="dialog"
                onClick={onSuivreCompte}
              >
                Suivre dans mon compte
              </button>
              <button
                type="button"
                className="proto-link"
                onClick={onNouveauSouvenir}
              >
                Nouveau souvenir
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
