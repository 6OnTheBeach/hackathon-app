import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { EchantillonsProto } from '../components/EchantillonsProto.tsx';
import { contenuDuPanier } from '../components/LignesPanierProto.tsx';
import { ADRESSES, libelleAdresse, ligneAdresse } from '../mocks/adresses.ts';
import type { PisteAffichee } from '../pistes.ts';
import { AFaire } from '../proto/AFaire.tsx';
import { prix, PRIX_ENVOI } from '../proto/estimations.ts';
import '../proto/proto.css';
import '../proto/echantillons-proto.css';
import '../proto/formulaire-proto.css';
import '../proto/livraison-proto.css';
import { useReglagesProto } from '../proto/reglages.tsx';
import type { CompteSaisie } from './Compte.tsx';
import { MODES, type LivraisonChoix } from './Livraison.tsx';
import type { Commande } from './Pistes.tsx';

// Écran « Livraison » du front proto (VITE_FRONT=proto) : l'étape
// « livraison » de l'écran Commande du prototype (docs/prototype/scent-
// journey-proto.html, renderCo et « Confirmer l'envoi »). La même commande,
// le même compte et les mêmes choix de livraison que l'écran Livraison de la
// maquette (gardés dans App) ; « Confirmer l'envoi » appelle le même
// onConfirmer. Sans « Mes modifications » : le formulaire d'adresse du
// prototype ; avec : les adresses, la note et les conditions de la maquette.
// Les étapes de la commande sont dans l'en-tête proto

// L'ordre d'apparition d'un bloc (animation .ln du prototype)
const ordre = (i: number) => ({ '--i': i }) as CSSProperties;

// L'adresse saisie dans le formulaire du prototype, gardée dans App
export type AdresseProto = {
  adresse: string;
  codePostal: string;
  ville: string;
  pays: string;
};

export const ADRESSE_PROTO_VIDE: AdresseProto = {
  adresse: '',
  codePostal: '',
  ville: '',
  pays: 'France',
};

// L'adresse fictive du bouton « Remplir pour la démo »
const ADRESSE_DEMO: AdresseProto = {
  adresse: '12 rue des Lilas',
  codePostal: '75011',
  ville: 'Paris',
  pays: 'France',
};

const PAYS = [
  'France',
  'Belgique',
  'Suisse',
  'Luxembourg',
  'Allemagne',
  'Italie',
  'Espagne',
  'Royaume-Uni',
  'Émirats arabes unis',
  'États-Unis',
];

const TARIFS = 'Tarifs indicatifs, non validés';

type Props = {
  pistes: PisteAffichee[];
  commande: Commande;
  compte: CompteSaisie;
  choix: LivraisonChoix;
  onChoixChange: (choix: LivraisonChoix) => void;
  adresse: AdresseProto;
  onAdresseChange: (adresse: AdresseProto) => void;
  // Vers « Identification »
  onRetour: () => void;
  // Le même que la maquette : la commande est passée, puis Confirmation
  onConfirmer: () => void;
};

export function LivraisonProto({
  pistes,
  commande,
  compte,
  choix,
  onChoixChange,
  adresse,
  onAdresseChange,
  onRetour,
  onConfirmer,
}: Props) {
  const { modifications } = useReglagesProto();
  const [erreur, setErreur] = useState('');
  const champs = useRef<Record<string, HTMLElement | null>>({});
  const contenu = contenuDuPanier(pistes, commande);

  function changerChoix<K extends keyof LivraisonChoix>(
    cle: K,
    valeur: LivraisonChoix[K],
  ) {
    onChoixChange({ ...choix, [cle]: valeur });
    if (cle === 'conditions' && valeur) setErreur('');
  }

  function changerAdresse(cle: keyof AdresseProto, valeur: string) {
    onAdresseChange({ ...adresse, [cle]: valeur });
  }

  // Remplit l'adresse, le code postal, la ville et le pays
  function remplirDemo() {
    onAdresseChange(ADRESSE_DEMO);
    setErreur('');
  }

  function confirmer() {
    if (modifications) {
      // Les règles de Livraison.tsx : les conditions à cocher
      if (!choix.conditions) {
        setErreur('Cochez cette case pour confirmer votre commande.');
        champs.current.conditions?.focus();
        return;
      }
    } else if (choix.mode !== 'main-propre') {
      // Le prototype : adresse, code postal et ville, sauf sans expédition
      const manquant = (['adresse', 'codePostal', 'ville'] as const).find(
        (c) => adresse[c].trim() === '',
      );
      if (manquant) {
        setErreur("Complétez l'adresse, le code postal et la ville.");
        champs.current[manquant]?.focus();
        return;
      }
    }
    setErreur('');
    onConfirmer();
  }

  const ref = (cle: string) => (el: HTMLElement | null) => {
    champs.current[cle] = el;
  };

  return (
    <div className="proto proto-page proto-livraison">
      <div className="proto-body">
        <div className="proto-wrap proto-co">
          <div>
            <span className="proto-eyebrow ln">Commande · 3 sur 3</span>
            <h1 className="ln" style={ordre(1)}>
              Livraison
            </h1>

            <div className="proto-form proto-co-corps ln" style={ordre(2)}>
              {modifications ? (
                <fieldset className="proto-groupe">
                  <legend className="proto-lbl">Adresse de livraison</legend>
                  <div className="proto-modes">
                    {Object.values(ADRESSES).map((a) => (
                      <Option
                        key={a.id}
                        nom="proto-livraison-adresse"
                        coche={choix.adresse === a.id}
                        onChoisir={() => changerChoix('adresse', a.id)}
                        titre={libelleAdresse(a, compte.societe.trim())}
                        detail={ligneAdresse(a)}
                      />
                    ))}
                    {/* Comme dans la maquette : pas encore de saisie */}
                    <Option
                      nom="proto-livraison-adresse"
                      coche={false}
                      desactive
                      titre="Nouvelle adresse"
                      detail="Livrer ailleurs"
                    />
                  </div>
                </fieldset>
              ) : (
                <>
                  <button
                    type="button"
                    className="proto-lien proto-remplir-demo"
                    onClick={remplirDemo}
                  >
                    Remplir pour la démo
                  </button>
                  <Champ etiquette="Adresse" id="proto-liv-adresse">
                    <input
                      id="proto-liv-adresse"
                      ref={ref('adresse')}
                      className="proto-champ"
                      autoComplete="street-address"
                      value={adresse.adresse}
                      onChange={(e) =>
                        changerAdresse('adresse', e.target.value)
                      }
                    />
                  </Champ>
                  <div className="proto-f2">
                    <Champ etiquette="Code postal" id="proto-liv-cp">
                      <input
                        id="proto-liv-cp"
                        ref={ref('codePostal')}
                        className="proto-champ"
                        inputMode="numeric"
                        autoComplete="postal-code"
                        value={adresse.codePostal}
                        onChange={(e) =>
                          changerAdresse('codePostal', e.target.value)
                        }
                      />
                    </Champ>
                    <Champ etiquette="Ville" id="proto-liv-ville">
                      <input
                        id="proto-liv-ville"
                        ref={ref('ville')}
                        className="proto-champ"
                        autoComplete="address-level2"
                        value={adresse.ville}
                        onChange={(e) =>
                          changerAdresse('ville', e.target.value)
                        }
                      />
                    </Champ>
                  </div>
                  <Champ etiquette="Pays" id="proto-liv-pays">
                    <select
                      id="proto-liv-pays"
                      className="proto-champ"
                      value={adresse.pays}
                      onChange={(e) => changerAdresse('pays', e.target.value)}
                    >
                      {PAYS.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </Champ>
                </>
              )}

              <fieldset className="proto-groupe">
                <legend className="proto-lbl">Mode d'envoi</legend>
                <div className="proto-modes">
                  {Object.values(MODES).map((m) => (
                    <Option
                      key={m.id}
                      nom="proto-livraison-mode"
                      coche={choix.mode === m.id}
                      onChoisir={() => changerChoix('mode', m.id)}
                      titre={m.titre}
                      detail={m.detail}
                      prix={
                        <AFaire raison={TARIFS}>
                          {prix(PRIX_ENVOI[m.id])}
                        </AFaire>
                      }
                    />
                  ))}
                </div>
              </fieldset>

              {/* « Mes modifications » : la note et les conditions de la
                  maquette */}
              {modifications && (
                <>
                  <Champ
                    etiquette="Un mot pour nos équipes (facultatif)"
                    id="proto-liv-note"
                  >
                    <textarea
                      id="proto-liv-note"
                      className="proto-champ proto-note-livraison"
                      rows={4}
                      value={choix.note}
                      onChange={(e) => changerChoix('note', e.target.value)}
                      placeholder="Par exemple : livraison au laboratoire R&D, à l'attention de l'équipe formulation."
                    />
                  </Champ>
                  <label className="proto-cons">
                    <input
                      type="checkbox"
                      ref={ref('conditions')}
                      checked={choix.conditions}
                      onChange={(e) =>
                        changerChoix('conditions', e.target.checked)
                      }
                    />
                    J’ai lu les conditions d’échantillonnage et de
                    confidentialité du projet.
                  </label>
                </>
              )}

              <p className="proto-err" role="alert">
                {erreur}
              </p>
            </div>
          </div>

          <EchantillonsProto
            contenu={contenu}
            modeLivraison={choix.mode}
            style={ordre(3)}
          />
        </div>
      </div>

      <div className="proto-bar">
        <button type="button" className="proto-back" onClick={onRetour}>
          ← Compte
        </button>
        <div className="proto-bar-droite">
          <button type="button" className="proto-btn" onClick={confirmer}>
            Confirmer l'envoi
          </button>
        </div>
      </div>
    </div>
  );
}

// Une carte à choix unique (le prototype, .mode) : bouton radio, nom en
// serif, détail, prix à droite
function Option({
  nom,
  coche,
  onChoisir,
  titre,
  detail,
  prix,
  desactive = false,
}: {
  nom: string;
  coche: boolean;
  onChoisir?: () => void;
  titre: string;
  detail: string;
  prix?: ReactNode;
  desactive?: boolean;
}) {
  return (
    <label
      className={desactive ? 'proto-mode desactive' : 'proto-mode'}
      title={desactive ? 'Bientôt disponible' : undefined}
    >
      <input
        type="radio"
        name={nom}
        checked={coche}
        disabled={desactive}
        onChange={() => onChoisir?.()}
      />
      <span>
        <span className="proto-mode-nom">{titre}</span>
        <small>{detail}</small>
      </span>
      {prix && <span className="proto-mode-prix">{prix}</span>}
    </label>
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
