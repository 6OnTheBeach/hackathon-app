import {
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from 'react';
import { EchantillonsProto } from '../components/EchantillonsProto.tsx';
import { contenuDuPanier } from '../components/LignesPanierProto.tsx';
import type { PisteAffichee } from '../pistes.ts';
import { AFaire } from '../proto/AFaire.tsx';
import '../proto/proto.css';
import '../proto/echantillons-proto.css';
import '../proto/formulaire-proto.css';
import '../proto/identification-proto.css';
import { useReglagesProto } from '../proto/reglages.tsx';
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

const EMAIL = /^\S+@\S+\.\S+$/;
const PAS_DE_COMPTE = "Aucun compte n'est encore enregistré";

export const SAISIE_VIDE: CompteSaisie = {
  prenom: '',
  nom: '',
  societe: '',
  email: '',
  telephone: '',
  motDePasse: '',
  conditions: false,
  sms: false,
};

// Le compte fictif du bouton « Remplir pour la démo » : une adresse
// example.com (réservée, jamais livrée) et un mot de passe de démonstration
// qui respecte la règle (8 caractères, un chiffre). Rien n'est envoyé
const COMPTE_DEMO = {
  prenom: 'Camille',
  nom: 'Martin',
  email: 'camille.martin@example.com',
  motDePasse: 'Demo2026!',
} satisfies Partial<CompteSaisie>;

// La solidité du mot de passe (le prototype) : de 0 à 4
function solidite(mot: string): number {
  return Math.min(
    4,
    Number(mot.length >= 8) +
      Number(/\d/.test(mot)) +
      Number(/[A-Z]/.test(mot)) +
      Number(/[^\w]/.test(mot)) +
      Number(mot.length >= 12),
  );
}
const TEXTES_SOLIDITE = [
  '8 caractères minimum, avec un chiffre.',
  'Faible',
  'Correct',
  'Solide',
  'Excellent',
];
const COULEURS_SOLIDITE = ['#c9704a', '#c99a5a', '#c9a96e', '#a7c28e'];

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
  const { modifications } = useReglagesProto();
  const [mode, setMode] = useState<'creer' | 'connecter'>('creer');
  const [erreur, setErreur] = useState('');
  const champs = useRef<Record<string, HTMLInputElement | null>>({});
  const contenu = contenuDuPanier(pistes, commande);

  function changer<K extends keyof CompteSaisie>(
    cle: K,
    valeur: CompteSaisie[K],
  ) {
    onSaisieChange({ ...saisie, [cle]: valeur });
  }

  // Remplit le prénom, le nom, l'email et le mot de passe ; le reste de la
  // saisie (entreprise, consentement…) ne change pas
  function remplirDemo() {
    onSaisieChange({ ...saisie, ...COMPTE_DEMO });
    setErreur('');
  }

  // Un message à la fois, le focus sur le champ en cause (le prototype)
  function refuser(message: string, champ?: string) {
    setErreur(message);
    if (champ) champs.current[champ]?.focus();
  }

  function creer(event: FormEvent) {
    event.preventDefault();
    if (!EMAIL.test(saisie.email.trim())) {
      return refuser("Vérifiez l'adresse email.", 'email');
    }
    if (saisie.prenom.trim() === '' || saisie.nom.trim() === '') {
      return refuser(
        'Indiquez votre prénom et votre nom.',
        saisie.prenom.trim() === '' ? 'prenom' : 'nom',
      );
    }
    if (saisie.motDePasse.length < 8 || !/\d/.test(saisie.motDePasse)) {
      return refuser(
        'Le mot de passe doit faire 8 caractères et contenir un chiffre.',
        'motDePasse',
      );
    }
    if (!saisie.conditions) {
      return refuser(
        "Merci d'accepter la conservation de vos données.",
        'conditions',
      );
    }
    setErreur('');
    onCompteCree(true);
  }

  // « J'ai déjà un compte », comme le prototype : n'importe quel email
  // « connecte », le prénom tiré de l'adresse. Le mot de passe n'est lu que
  // pour vérifier qu'il n'est pas vide, puis oublié
  function connecter(event: FormEvent) {
    event.preventDefault();
    const email = (champs.current.emailConnexion?.value ?? '').trim();
    const motDePasse = champs.current.motDePasseConnexion?.value ?? '';
    if (!EMAIL.test(email)) {
      return refuser("Vérifiez l'adresse email.", 'emailConnexion');
    }
    if (motDePasse === '') {
      return refuser('Indiquez votre mot de passe.', 'motDePasseConnexion');
    }
    if (!(saisie.email === email && saisie.prenom !== '')) {
      const debut = email.split('@')[0] ?? '';
      onSaisieChange({
        ...SAISIE_VIDE,
        prenom: debut.charAt(0).toUpperCase() + debut.slice(1),
        email,
      });
    }
    setErreur('');
    onCompteCree(true);
  }

  // « Ce n'est pas moi » : retour à un formulaire vide
  function deconnecter() {
    onSaisieChange(SAISIE_VIDE);
    onCompteCree(false);
    setMode('creer');
    setErreur('');
  }

  function choisirMode(m: 'creer' | 'connecter') {
    setMode(m);
    setErreur('');
  }

  const score = solidite(saisie.motDePasse);
  const ref = (cle: string) => (el: HTMLInputElement | null) => {
    champs.current[cle] = el;
  };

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
                <>
                  <div className="proto-seg2" role="group" aria-label="Compte">
                    <button
                      type="button"
                      aria-pressed={mode === 'creer'}
                      onClick={() => choisirMode('creer')}
                    >
                      Créer un compte
                    </button>
                    <AFaire raison={PAS_DE_COMPTE}>
                      <button
                        type="button"
                        aria-pressed={mode === 'connecter'}
                        onClick={() => choisirMode('connecter')}
                      >
                        J'ai déjà un compte
                      </button>
                    </AFaire>
                  </div>

                  {mode === 'creer' ? (
                    <form className="proto-form" noValidate onSubmit={creer}>
                      <button
                        type="button"
                        className="proto-lien proto-remplir-demo"
                        onClick={remplirDemo}
                      >
                        Remplir pour la démo
                      </button>
                      <div className="proto-f2">
                        <Champ etiquette="Prénom" id="proto-id-prenom">
                          <input
                            id="proto-id-prenom"
                            ref={ref('prenom')}
                            className="proto-champ"
                            autoComplete="given-name"
                            value={saisie.prenom}
                            onChange={(e) => changer('prenom', e.target.value)}
                          />
                        </Champ>
                        <Champ etiquette="Nom" id="proto-id-nom">
                          <input
                            id="proto-id-nom"
                            ref={ref('nom')}
                            className="proto-champ"
                            autoComplete="family-name"
                            value={saisie.nom}
                            onChange={(e) => changer('nom', e.target.value)}
                          />
                        </Champ>
                      </div>
                      <Champ etiquette="Email" id="proto-id-email">
                        <input
                          id="proto-id-email"
                          ref={ref('email')}
                          className="proto-champ"
                          type="email"
                          autoComplete="email"
                          value={saisie.email}
                          onChange={(e) => changer('email', e.target.value)}
                        />
                      </Champ>
                      {/* « Mes modifications » : le téléphone de la maquette */}
                      {modifications && (
                        <Champ
                          etiquette="Téléphone (facultatif)"
                          id="proto-id-telephone"
                        >
                          <input
                            id="proto-id-telephone"
                            className="proto-champ"
                            type="tel"
                            autoComplete="tel"
                            value={saisie.telephone}
                            onChange={(e) =>
                              changer('telephone', e.target.value)
                            }
                          />
                        </Champ>
                      )}
                      <Champ etiquette="Mot de passe" id="proto-id-mdp">
                        <input
                          id="proto-id-mdp"
                          ref={ref('motDePasse')}
                          className="proto-champ"
                          type="password"
                          autoComplete="new-password"
                          aria-describedby="proto-id-solidite"
                          value={saisie.motDePasse}
                          onChange={(e) =>
                            changer('motDePasse', e.target.value)
                          }
                        />
                        <div className="proto-strength" aria-hidden="true">
                          {[0, 1, 2, 3].map((k) => (
                            <i
                              key={k}
                              style={
                                k < score
                                  ? {
                                      background: COULEURS_SOLIDITE[score - 1],
                                    }
                                  : undefined
                              }
                            />
                          ))}
                        </div>
                        <small className="proto-help" id="proto-id-solidite">
                          {TEXTES_SOLIDITE[score]}
                        </small>
                      </Champ>
                      <Champ
                        etiquette="Entreprise (facultatif)"
                        id="proto-id-entreprise"
                      >
                        <input
                          id="proto-id-entreprise"
                          className="proto-champ"
                          autoComplete="organization"
                          value={saisie.societe}
                          onChange={(e) => changer('societe', e.target.value)}
                        />
                      </Champ>
                      <label className="proto-cons">
                        <input
                          type="checkbox"
                          ref={ref('conditions')}
                          checked={saisie.conditions}
                          onChange={(e) =>
                            changer('conditions', e.target.checked)
                          }
                        />
                        J'accepte que Givaudan conserve mon souvenir et mes
                        réponses pour formuler mes pistes et suivre ma commande.
                      </label>
                      {/* « Mes modifications » : l'option SMS de la maquette */}
                      {modifications && (
                        <label className="proto-cons">
                          <input
                            type="checkbox"
                            checked={saisie.sms}
                            onChange={(e) => changer('sms', e.target.checked)}
                          />
                          Me prévenir par SMS à chaque étape de la livraison.
                        </label>
                      )}
                      <p className="proto-err" role="alert">
                        {erreur}
                      </p>
                      <button type="submit" className="proto-btn">
                        Créer mon compte
                      </button>
                      <p className="proto-help">
                        Démonstration&nbsp;: rien n'est envoyé, le mot de passe
                        n'est pas conservé.
                      </p>
                    </form>
                  ) : (
                    <AFaire raison={PAS_DE_COMPTE} bloc>
                      <form
                        className="proto-form"
                        noValidate
                        onSubmit={connecter}
                      >
                        <Champ etiquette="Email" id="proto-id-email-cx">
                          <input
                            id="proto-id-email-cx"
                            ref={ref('emailConnexion')}
                            className="proto-champ"
                            type="email"
                            autoComplete="email"
                            defaultValue={saisie.email}
                          />
                        </Champ>
                        {/* Non contrôlé : le mot de passe n'est gardé nulle
                            part */}
                        <Champ etiquette="Mot de passe" id="proto-id-mdp-cx">
                          <input
                            id="proto-id-mdp-cx"
                            ref={ref('motDePasseConnexion')}
                            className="proto-champ"
                            type="password"
                            autoComplete="current-password"
                          />
                        </Champ>
                        <p className="proto-err" role="alert">
                          {erreur}
                        </p>
                        <button type="submit" className="proto-btn">
                          Me connecter
                        </button>
                        <p className="proto-help">
                          Démonstration&nbsp;: rien n'est envoyé, le mot de
                          passe n'est pas conservé.
                        </p>
                      </form>
                    </AFaire>
                  )}
                </>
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

function Champ({
  etiquette,
  id,
  children,
}: {
  etiquette: string;
  id: string;
  children: ReactNode;
}) {
  return (
    <div className="proto-field">
      <label htmlFor={id}>{etiquette}</label>
      {children}
    </div>
  );
}
