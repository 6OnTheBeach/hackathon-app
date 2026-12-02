import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { CompteSaisie } from '../pages/Compte.tsx';
import { AFaire } from '../proto/AFaire.tsx';
import '../proto/proto.css';
import '../proto/formulaire-proto.css';
import '../proto/formulaire-compte-proto.css';
import { useReglagesProto } from '../proto/reglages.tsx';

// Le formulaire de compte du front proto (VITE_FRONT=proto), d'après
// authForm de docs/prototype/scent-journey-proto.html : « Créer un compte »
// et « J'ai déjà un compte » (simulé). Partagé par l'écran Identification et
// le panneau « Mon compte » (CompteProto) : la même saisie, gardée dans App.
// Rien n'est envoyé ni enregistré, et le mot de passe n'est gardé que dans
// cette saisie

const EMAIL = /^\S+@\S+\.\S+$/;
export const PAS_DE_COMPTE = "Aucun compte n'est encore enregistré";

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
  // Le compte est créé (ou « connecté ») : passe à true
  onCompteCree: (cree: boolean) => void;
  // Le début des id des champs : l'écran Identification et le panneau
  // « Mon compte » peuvent être affichés ensemble
  prefixe: string;
};

export function FormulaireCompteProto({
  saisie,
  onSaisieChange,
  onCompteCree,
  prefixe,
}: Props) {
  const { modifications } = useReglagesProto();
  const [mode, setMode] = useState<'creer' | 'connecter'>('creer');
  const [erreur, setErreur] = useState('');
  const champs = useRef<Record<string, HTMLInputElement | null>>({});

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

  function choisirMode(m: 'creer' | 'connecter') {
    setMode(m);
    setErreur('');
  }

  const score = solidite(saisie.motDePasse);
  const ref = (cle: string) => (el: HTMLInputElement | null) => {
    champs.current[cle] = el;
  };

  return (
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
            <Champ etiquette="Prénom" id={`${prefixe}-prenom`}>
              <input
                id={`${prefixe}-prenom`}
                ref={ref('prenom')}
                className="proto-champ"
                autoComplete="given-name"
                value={saisie.prenom}
                onChange={(e) => changer('prenom', e.target.value)}
              />
            </Champ>
            <Champ etiquette="Nom" id={`${prefixe}-nom`}>
              <input
                id={`${prefixe}-nom`}
                ref={ref('nom')}
                className="proto-champ"
                autoComplete="family-name"
                value={saisie.nom}
                onChange={(e) => changer('nom', e.target.value)}
              />
            </Champ>
          </div>
          <Champ etiquette="Email" id={`${prefixe}-email`}>
            <input
              id={`${prefixe}-email`}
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
              id={`${prefixe}-telephone`}
            >
              <input
                id={`${prefixe}-telephone`}
                className="proto-champ"
                type="tel"
                autoComplete="tel"
                value={saisie.telephone}
                onChange={(e) => changer('telephone', e.target.value)}
              />
            </Champ>
          )}
          <Champ etiquette="Mot de passe" id={`${prefixe}-mdp`}>
            <input
              id={`${prefixe}-mdp`}
              ref={ref('motDePasse')}
              className="proto-champ"
              type="password"
              autoComplete="new-password"
              aria-describedby={`${prefixe}-solidite`}
              value={saisie.motDePasse}
              onChange={(e) => changer('motDePasse', e.target.value)}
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
            <small className="proto-help" id={`${prefixe}-solidite`}>
              {TEXTES_SOLIDITE[score]}
            </small>
          </Champ>
          <Champ
            etiquette="Entreprise (facultatif)"
            id={`${prefixe}-entreprise`}
          >
            <input
              id={`${prefixe}-entreprise`}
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
              onChange={(e) => changer('conditions', e.target.checked)}
            />
            J'accepte que Givaudan conserve mon souvenir et mes réponses pour
            formuler mes pistes et suivre ma commande.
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
            Démonstration&nbsp;: rien n'est envoyé, le mot de passe n'est pas
            conservé.
          </p>
        </form>
      ) : (
        <AFaire raison={PAS_DE_COMPTE} bloc>
          <form className="proto-form" noValidate onSubmit={connecter}>
            <Champ etiquette="Email" id={`${prefixe}-email-cx`}>
              <input
                id={`${prefixe}-email-cx`}
                ref={ref('emailConnexion')}
                className="proto-champ"
                type="email"
                autoComplete="email"
                defaultValue={saisie.email}
              />
            </Champ>
            {/* Non contrôlé : le mot de passe n'est gardé nulle
                            part */}
            <Champ etiquette="Mot de passe" id={`${prefixe}-mdp-cx`}>
              <input
                id={`${prefixe}-mdp-cx`}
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
              Démonstration&nbsp;: rien n'est envoyé, le mot de passe n'est pas
              conservé.
            </p>
          </form>
        </AFaire>
      )}
    </>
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
