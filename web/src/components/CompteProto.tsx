import { useEffect, useRef, type KeyboardEvent } from 'react';
import type { CompteSaisie } from '../pages/Compte.tsx';
import type { ConfirmationCommande } from '../pages/Confirmation.tsx';
import type { ModeLivraison } from '../pages/Livraison.tsx';
import type { AdresseProto } from '../pages/LivraisonProto.tsx';
import type { PisteAffichee } from '../pistes.ts';
import { AFaire } from '../proto/AFaire.tsx';
import '../proto/proto.css';
import '../proto/tiroir-proto.css';
import '../proto/compte-proto.css';
import { FormulaireCompteProto } from './FormulaireCompteProto.tsx';
import { SuiviProto } from './SuiviProto.tsx';

// Le panneau « Mon compte » du front proto (VITE_FRONT=proto), d'après
// « accOv » et renderAccount de docs/prototype/scent-journey-proto.html : il
// glisse depuis la droite, ouvert par l'icône compte de l'en-tête proto ou
// par « Suivre dans mon compte » de la Confirmation. Il lit et écrit la même
// saisie du compte que l'écran Identification (gardée dans App). Sans
// compte : le formulaire partagé (FormulaireCompteProto) ; avec : les
// onglets du prototype. Rien n'est envoyé ni enregistré

export type OngletCompte =
  'commandes' | 'souvenirs' | 'favoris' | 'adresses' | 'infos' | 'deconnexion';

const ONGLETS: { id: OngletCompte; nom: string }[] = [
  { id: 'commandes', nom: 'Commandes' },
  { id: 'souvenirs', nom: 'Souvenirs' },
  { id: 'favoris', nom: 'Favoris' },
  { id: 'adresses', nom: 'Adresses' },
  { id: 'infos', nom: 'Informations' },
  { id: 'deconnexion', nom: 'Déconnexion' },
];

// L'avis sur une piste (le prototype)
export const AVIS = ["J'adore", 'Plutôt oui', 'Pas pour moi'] as const;
export type Avis = (typeof AVIS)[number];

// La longueur du souvenir affiché, comme dans le prototype
const LONGUEUR_SOUVENIR = 160;

const DATE = new Intl.DateTimeFormat('fr-FR');

type Props = {
  ouvert: boolean;
  onFermer: () => void;
  onglet: OngletCompte;
  onOngletChange: (onglet: OngletCompte) => void;
  saisie: CompteSaisie;
  onSaisieChange: (saisie: CompteSaisie) => void;
  compteCree: boolean;
  onCompteCree: (cree: boolean) => void;
  // « Me déconnecter » : App vide la saisie (et quitte la Livraison proto)
  onDeconnecter: () => void;
  // La commande confirmée (null : aucune), ses pistes et son mode d'envoi
  confirmation: ConfirmationCommande | null;
  pistesCommandees: PisteAffichee[];
  modeLivraison: ModeLivraison;
  // L'avis choisi pour chaque piste (par id), et s'ils ont été « envoyés »
  avis: Record<string, Avis>;
  onAvisChange: (avis: Record<string, Avis>) => void;
  avisEnvoye: boolean;
  onEnvoyerAvis: () => void;
  // Le souvenir analysé en cours (null : aucun)
  souvenir: { signature: string; texte: string } | null;
  // L'adresse saisie sur la Livraison proto
  adresse: AdresseProto;
};

export function CompteProto({
  ouvert,
  onFermer,
  onglet,
  onOngletChange,
  saisie,
  onSaisieChange,
  compteCree,
  onCompteCree,
  onDeconnecter,
  confirmation,
  pistesCommandees,
  modeLivraison,
  avis,
  onAvisChange,
  avisEnvoye,
  onEnvoyerAvis,
  souvenir,
  adresse,
}: Props) {
  const fenetre = useRef<HTMLDialogElement>(null);
  const boutonsOnglets = useRef<Partial<Record<OngletCompte, HTMLElement>>>({});

  // <dialog> natif, comme le panier : showModal() gère Échap, le fond inerte
  // et rend le focus à ce qui l'a ouvert à la fermeture
  useEffect(() => {
    const d = fenetre.current;
    if (!d) return;
    if (ouvert && !d.open) d.showModal();
    if (!ouvert && d.open) d.close();
  }, [ouvert]);

  // Les flèches passent d'un onglet à l'autre (onglets ARIA)
  function clavierOnglets(event: KeyboardEvent) {
    const sens =
      event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (sens === 0) return;
    event.preventDefault();
    const i = ONGLETS.findIndex((o) => o.id === onglet);
    const suivant = ONGLETS[(i + sens + ONGLETS.length) % ONGLETS.length];
    if (!suivant) return;
    onOngletChange(suivant.id);
    boutonsOnglets.current[suivant.id]?.focus();
  }

  function contenu() {
    switch (onglet) {
      case 'commandes':
        return confirmation ? (
          <div className="proto-moncompte-li">
            <span className="proto-lbl proto-moncompte-date">
              {DATE.format(confirmation.date)} · {confirmation.numero}
            </span>
            <SuiviProto
              confirmation={confirmation}
              modeLivraison={modeLivraison}
            />
            <AFaire raison="Avis non transmis aux parfumeurs" bloc>
              <div className="proto-moncompte-avis">
                <span className="proto-lbl">
                  Sentez, puis donnez votre avis
                </span>
                {pistesCommandees.map((p) => (
                  <div key={p.id} className="proto-moncompte-piste">
                    <b id={`proto-moncompte-avis-${p.id}`}>{p.nom}</b>
                    <div
                      className="proto-row proto-moncompte-chips"
                      role="group"
                      aria-labelledby={`proto-moncompte-avis-${p.id}`}
                    >
                      {AVIS.map((v) => (
                        <button
                          key={v}
                          type="button"
                          className="proto-chip"
                          aria-pressed={avis[p.id] === v}
                          onClick={() => onAvisChange({ ...avis, [p.id]: v })}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="proto-btn ghost"
                  onClick={onEnvoyerAvis}
                >
                  Envoyer mon avis
                </button>
                <p className="proto-help" role="status">
                  {avisEnvoye
                    ? 'Merci. Votre brief olfactif final vous sera envoyé par email en PDF.'
                    : 'Une fois vos échantillons reçus.'}
                </p>
              </div>
            </AFaire>
          </div>
        ) : (
          <p className="proto-help">Aucune commande pour l'instant.</p>
        );
      case 'souvenirs':
        return (
          <AFaire raison="Seul le souvenir en cours est gardé" bloc>
            {souvenir ? (
              <div className="proto-moncompte-li">
                <b className="proto-moncompte-signature">
                  {souvenir.signature}
                </b>
                <p className="proto-moncompte-souvenir">
                  « {souvenir.texte.slice(0, LONGUEUR_SOUVENIR)}
                  {souvenir.texte.length > LONGUEUR_SOUVENIR ? '…' : ''} »
                </p>
              </div>
            ) : (
              <p className="proto-help">
                Aucun souvenir distillé pour l'instant.
              </p>
            )}
          </AFaire>
        );
      case 'favoris':
        return (
          <AFaire raison="Les favoris ne sont pas encore gardés" bloc>
            <p className="proto-help">
              Touchez ♡ sur une piste pour la retrouver ici.
            </p>
          </AFaire>
        );
      case 'adresses': {
        const rue = adresse.adresse.trim();
        return rue !== '' ? (
          <div className="proto-moncompte-li">
            {rue}
            <small>
              {adresse.codePostal.trim()} {adresse.ville.trim()} ·{' '}
              {adresse.pays}
            </small>
          </div>
        ) : (
          <p className="proto-help">
            Votre adresse sera enregistrée à la première commande.
          </p>
        );
      }
      case 'infos':
        return (
          <dl className="proto-det">
            <div>
              <dt>Prénom</dt>
              <dd>{saisie.prenom.trim() || '—'}</dd>
            </div>
            <div>
              <dt>Nom</dt>
              <dd>{saisie.nom.trim() || '—'}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{saisie.email.trim() || '—'}</dd>
            </div>
            <div>
              <dt>Entreprise</dt>
              <dd>{saisie.societe.trim() || '—'}</dd>
            </div>
          </dl>
        );
      case 'deconnexion':
        return (
          <>
            <p>
              Vous déconnecter de ce navigateur&nbsp;? Vos souvenirs et
              commandes restent enregistrés ici.
            </p>
            <button
              type="button"
              className="proto-btn proto-moncompte-sortir"
              onClick={onDeconnecter}
            >
              Me déconnecter
            </button>
          </>
        );
    }
  }

  return (
    <dialog
      ref={fenetre}
      className="proto proto-tiroir proto-moncompte"
      aria-labelledby="proto-moncompte-titre"
      onClose={onFermer}
    >
      {/* Le fond assombri, comme le panier : un clic le ferme */}
      <div className="proto-scrim" aria-hidden="true" onClick={onFermer} />
      <div className="proto-drawer">
        <div className="proto-dhead">
          <h2 id="proto-moncompte-titre">Mon compte</h2>
          <button
            type="button"
            className="proto-x"
            aria-label="Fermer"
            onClick={onFermer}
          >
            ✕
          </button>
        </div>

        {/* Rien n'est affiché fermé : pas d'horloge qui tourne pour rien */}
        {ouvert &&
          (compteCree ? (
            <>
              <p className="proto-help proto-moncompte-qui">
                {saisie.prenom} · {saisie.email}
              </p>
              <div
                className="proto-moncompte-onglets"
                role="tablist"
                aria-label="Mon compte"
                onKeyDown={clavierOnglets}
              >
                {ONGLETS.map((o) => (
                  <button
                    key={o.id}
                    ref={(el) => {
                      if (el) boutonsOnglets.current[o.id] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`proto-moncompte-onglet-${o.id}`}
                    aria-selected={onglet === o.id}
                    aria-controls="proto-moncompte-panneau"
                    tabIndex={onglet === o.id ? 0 : -1}
                    onClick={() => onOngletChange(o.id)}
                  >
                    {o.nom}
                  </button>
                ))}
              </div>
              <div
                id="proto-moncompte-panneau"
                role="tabpanel"
                aria-labelledby={`proto-moncompte-onglet-${onglet}`}
              >
                {contenu()}
              </div>
            </>
          ) : (
            <>
              <p className="proto-help proto-moncompte-intro">
                Retrouvez vos souvenirs, vos pistes favorites et le suivi de vos
                échantillons.
              </p>
              <FormulaireCompteProto
                saisie={saisie}
                onSaisieChange={onSaisieChange}
                onCompteCree={onCompteCree}
                prefixe="proto-moncompte"
              />
            </>
          ))}
      </div>
    </dialog>
  );
}
