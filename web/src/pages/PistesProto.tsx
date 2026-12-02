import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import type { MatiereDetail } from '../api.ts';
import { IconeInfo } from '../components/BandeauDemo.tsx';
import { FORMATS_ECHANTILLON } from '../components/LignesPanier.tsx';
import type { PisteAffichee } from '../pistes.ts';
import { AFaire } from '../proto/AFaire.tsx';
import {
  ajusterComposition,
  FORMATS_PROTO,
  jauges,
  motDeJauge,
  prix,
  SANS_AJUSTEMENT,
  type Ajustement,
} from '../proto/estimations.ts';
import { familleDeLApi } from '../proto/familles.ts';
import '../proto/proto.css';
import '../proto/pistes-proto.css';
import { useReglagesProto } from '../proto/reglages.tsx';
import {
  DETAILS_FORMATS,
  nombreEchantillons,
  type Commande,
} from './Pistes.tsx';

// Écran « 5 · Vos pistes » du prototype (docs/prototype/scent-journey-proto.html),
// affiché avec VITE_FRONT=proto. Mêmes props et même commande que Pistes (la
// maquette) : les mêmes pistes (API, ou démonstration en mode mock), les
// mêmes formats, la commande gardée dans App. L'enchaînement suit le
// prototype : « Je veux la sentir » coche une piste, « Commander mes
// échantillons » ajoute au panier (onAjouter) puis passe à Compte
// (onSuivant). Les étapes sont dans l'en-tête proto

// L'ordre d'apparition d'un bloc (animation .ln du prototype)
const ordre = (i: number) => ({ '--i': i }) as CSSProperties;

const QUANTITE_MAX = 5;

// Les formats proposés : ceux du prototype (avec leurs tarifs) sans « Mes
// modifications », ceux de la maquette avec. Le premier est commun aux deux
const NOMS_PROTO = FORMATS_PROTO.map((f) => f.nom);
const NOMS_MAQUETTE: string[] = [...FORMATS_ECHANTILLON];
const FORMAT_PAR_DEFAUT = NOMS_PROTO[0] ?? 'Mouillettes parfumées';
const SIMULATION = "Simulation locale, pas encore l'IA";

// Les curseurs de « Ajuster » (le prototype)
const CURSEURS: [keyof Ajustement, string, string][] = [
  ['fr', 'Plus chaude', 'Plus fraîche'],
  ['in', 'Plus légère', 'Plus intense'],
  ['dx', 'Plus vive', 'Plus douce'],
];
const NOMBRES = ['Aucune', 'Une', 'Deux', 'Trois', 'Quatre', 'Cinq'];
const GRIS = '#9a9d9a';

// Le type de piste du prototype, fixe selon la lettre (non fourni par l'IA)
const TYPES: Record<string, string> = {
  A: 'Fidèle au souvenir',
  B: 'Plus lumineuse',
  C: 'Plus audacieuse',
};

const NIVEAUX = [
  { cle: 'tete', nom: 'Tête' },
  { cle: 'coeur', nom: 'Cœur' },
  { cle: 'fond', nom: 'Fond' },
] as const;

type Props = {
  signature: string;
  // Les pistes du souvenir (pistes.ts)
  pistes: PisteAffichee[];
  // Pistes de démonstration (mode mock) : l'écran le signale
  simulees: boolean;
  commande: Commande;
  onCommandeChange: (commande: Commande) => void;
  // Le nombre d'échantillons déjà mis au panier (null : rien d'ajouté) :
  // non utilisé ici, « Commander » ajoute au panier à chaque fois
  auPanier: number | null;
  onAjouter: () => void;
  onRetour: () => void;
  // Vers l'écran Compte, une fois les échantillons au panier
  onSuivant: () => void;
};

export function PistesProto({
  signature,
  pistes,
  simulees,
  commande,
  onCommandeChange,
  onAjouter,
  onRetour,
  onSuivant,
}: Props) {
  const { modifications } = useReglagesProto();
  const echantillons = nombreEchantillons(commande);

  // La commande suit la version affichée : sans « Mes modifications »,
  // comme dans le prototype, une piste cochée compte pour 1 et il reste au
  // moins un format ; à chaque bascule, les formats cochés absents de
  // l'autre liste sont décochés
  useEffect(() => {
    const permis = modifications ? NOMS_MAQUETTE : NOMS_PROTO;
    let formats = commande.formats.filter((f) => permis.includes(f));
    if (!modifications && formats.length === 0) formats = [FORMAT_PAR_DEFAUT];
    const quantitesAUn =
      !modifications && Object.values(commande.pistes).some((q) => q !== 1);
    const formatsChanges =
      formats.length !== commande.formats.length ||
      formats.some((f, i) => f !== commande.formats[i]);
    if (!quantitesAUn && !formatsChanges) return;
    onCommandeChange({
      pistes: quantitesAUn
        ? Object.fromEntries(Object.keys(commande.pistes).map((id) => [id, 1]))
        : commande.pistes,
      formats,
    });
  }, [modifications, commande, onCommandeChange]);
  const nombre = NOMBRES[pistes.length] ?? String(pistes.length);
  const pluriel = pistes.length > 1 ? 's' : '';

  // Les mêmes changements de commande que la maquette
  function basculerPiste(id: string) {
    const suivantes = { ...commande.pistes };
    if (id in suivantes) delete suivantes[id];
    else suivantes[id] = 1;
    onCommandeChange({ ...commande, pistes: suivantes });
  }

  function changerQuantite(id: string, quantite: number) {
    onCommandeChange({
      ...commande,
      pistes: { ...commande.pistes, [id]: quantite },
    });
  }

  function basculerFormat(nom: string) {
    let suivants = commande.formats.includes(nom)
      ? commande.formats.filter((f) => f !== nom)
      : [...commande.formats, nom];
    // Le prototype garde toujours au moins un format : les mouillettes
    if (!modifications && suivants.length === 0) {
      suivants = [FORMAT_PAR_DEFAUT];
    }
    onCommandeChange({ ...commande, formats: suivants });
  }

  // En un clic : au panier (le compteur de l'en-tête), puis Compte
  function commander() {
    if (echantillons === 0) return;
    onAjouter();
    onSuivant();
  }

  return (
    <div className="proto proto-page proto-pistes">
      <div className="proto-body">
        <div className="proto-wrap">
          {pistes.length > 0 && (
            <span className="proto-eyebrow ln">
              Nouveau&nbsp;: {pistes.length} piste{pluriel} prête{pluriel}
            </span>
          )}
          <h1 className="ln" style={ordre(1)}>
            {pistes.length === 0
              ? 'Nos parfumeurs préparent vos pistes'
              : `${nombre} piste${pluriel} pour votre souvenir`}
          </h1>
          <p className="proto-lead ln" style={ordre(3)}>
            {pistes.length === 0
              ? `Nous n'avons pas trouvé assez de matières du catalogue Givaudan pour composer des pistes fidèles à votre souvenir « ${signature} ». Nos parfumeurs vous en proposeront.`
              : `${pistes.length > 1 ? 'Chacune interprète' : 'Elle interprète'} « ${signature} » à sa façon. Cochez celles que vous voulez sentir\u00A0: elles s'ajoutent à votre commande.`}
          </p>
          {simulees && pistes.length > 0 && (
            <p className="info-demo proto-pistes-demo ln" style={ordre(3)}>
              <IconeInfo />
              <span>
                Pistes de démonstration&nbsp;: simulées, pas encore proposées
                par nos parfumeurs.
              </span>
            </p>
          )}

          {pistes.length > 0 && (
            <ul className="proto-rail ln" style={ordre(4)} aria-label="Pistes">
              {pistes.map((piste) => (
                <CartePiste
                  key={piste.id}
                  piste={piste}
                  quantite={commande.pistes[piste.id]}
                  avecQuantite={modifications}
                  onBasculer={() => basculerPiste(piste.id)}
                  onQuantite={(q) => changerQuantite(piste.id, q)}
                />
              ))}
            </ul>
          )}

          <fieldset className="proto-formats ln" style={ordre(5)}>
            <legend>
              Sous quelle forme voulez-vous les sentir&nbsp;?{' '}
              <span className="proto-help">Plusieurs choix possibles.</span>
            </legend>
            {/* Sans « Mes modifications » : les formats du prototype, en
                cartes à cocher avec leur tarif */}
            {!modifications && (
              <div className="proto-formats-proto">
                {FORMATS_PROTO.map((f) => (
                  <button
                    key={f.nom}
                    type="button"
                    className="proto-format-proto"
                    aria-pressed={commande.formats.includes(f.nom)}
                    onClick={() => basculerFormat(f.nom)}
                  >
                    <span>
                      {f.nom} ·{' '}
                      <AFaire raison="Tarifs indicatifs, non validés">
                        {prix(f.prix)}
                      </AFaire>
                    </span>
                  </button>
                ))}
              </div>
            )}
            {modifications && (
              <div className="proto-formats-liste">
                {FORMATS_ECHANTILLON.map((nom) => {
                  const coche = commande.formats.includes(nom);
                  const { description, photo } = DETAILS_FORMATS[nom];
                  return (
                    <button
                      key={nom}
                      type="button"
                      className="proto-format"
                      aria-pressed={coche}
                      onClick={() => basculerFormat(nom)}
                    >
                      <img src={photo} alt="" />
                      <span className="proto-format-texte">
                        <b>{nom}</b>
                        <small>{description}</small>
                      </span>
                      <i className="proto-format-cb" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            )}
          </fieldset>
        </div>
      </div>

      <div className="proto-bar">
        <button type="button" className="proto-back" onClick={onRetour}>
          ← Mon projet
        </button>
        <span className="proto-hint" aria-live="polite">
          {echantillons > 0
            ? `${echantillons} échantillon${echantillons > 1 ? 's' : ''}`
            : 'Cochez au moins une piste'}
        </span>
        <div className="proto-bar-droite">
          <button
            type="button"
            className="proto-btn"
            disabled={echantillons === 0}
            onClick={commander}
          >
            Commander mes échantillons
          </button>
        </div>
      </div>
    </div>
  );
}

// Une carte de piste. quantite : undefined si la piste n'est pas choisie ;
// avecQuantite (« Mes modifications ») : le compteur de quantité, absent du
// prototype
function CartePiste({
  piste,
  quantite,
  avecQuantite,
  onBasculer,
  onQuantite,
}: {
  piste: PisteAffichee;
  quantite: number | undefined;
  avecQuantite: boolean;
  onBasculer: () => void;
  onQuantite: (quantite: number) => void;
}) {
  // Le cœur des favoris : il change d'aspect, rien n'est gardé
  const [favori, setFavori] = useState(false);
  const choisie = quantite !== undefined;
  const type = TYPES[piste.lettre];
  // « Ajuster » : une simulation locale, propre à la carte ; rien n'est
  // gardé dans la commande
  const [ajustement, setAjustement] = useState<Ajustement>(SANS_AJUSTEMENT);
  const fenetre = useRef<HTMLDialogElement>(null);
  const ajustee =
    ajustement.fr !== 0 || ajustement.in !== 0 || ajustement.dx !== 0;
  const brute = ajusterComposition(piste.composition, ajustement);
  const composition = brute.map((c) => {
    const f = familleDeLApi(c.famille);
    return { ...c, nom: f?.nom ?? c.famille, couleur: f?.couleur ?? GRIS };
  });
  const j = jauges(brute);
  const detail: MatiereDetail[] = piste.detail_matieres ?? [];

  return (
    <li
      className={choisie ? 'proto-piste choisie' : 'proto-piste'}
      aria-label={`Piste ${piste.lettre}, ${piste.nom}`}
    >
      {/* Sans photo : le fond de couleur de .proto-pph */}
      <div className="proto-pph">
        {piste.image && <img src={piste.image} alt="" />}
        <span className="proto-pill">Piste {piste.lettre}</span>
        <AFaire raison="Pas encore disponible">
          <button
            type="button"
            className="proto-fav"
            aria-pressed={favori}
            aria-label={`Favori, piste ${piste.lettre}`}
            onClick={() => setFavori(!favori)}
          >
            {favori ? '♥' : '♡'}
          </button>
        </AFaire>
      </div>
      {piste.credit && (
        <a
          className="proto-piste-credit"
          href={piste.credit.lien}
          target="_blank"
          rel="noopener noreferrer"
        >
          {piste.credit.texte}
        </a>
      )}

      <div className="proto-pbody">
        {type && (
          <AFaire raison="Non fourni par l'IA">
            <span className="proto-ptype">{type}</span>
          </AFaire>
        )}
        <h2>{piste.nom}</h2>
        <p className="proto-cit">« {piste.citation} »</p>

        {/* Après « Ajuster », la composition est simulée : dans <AFaire> */}
        <SiAjustee ajustee={ajustee}>
          <div className="proto-comp" aria-hidden="true">
            {composition.map((c) => (
              <i
                key={c.famille}
                style={{ width: `${c.pourcentage}%`, background: c.couleur }}
              />
            ))}
          </div>
          <p className="proto-compt">
            {composition
              .slice(0, 3)
              .map((c) => `${c.nom} ${c.pourcentage} %`)
              .join(', ')}
          </p>
        </SiAjustee>

        {/* Tête, cœur, fond : depuis detail_matieres ; sans détail (pistes
            de démonstration), les matières à plat, comme la maquette */}
        {detail.length > 0 ? (
          <div className="proto-mini">
            {NIVEAUX.map(({ cle, nom }) => {
              const noms = detail
                .filter((m) => m.niveau === cle)
                .map((m) => m.nom);
              if (noms.length === 0) return null;
              return (
                <span key={cle}>
                  <b>{nom}</b> · {noms.join(', ')}
                </span>
              );
            })}
          </div>
        ) : (
          <p className="proto-mini">{piste.matieres.join(', ')}</p>
        )}

        <AFaire raison="Non fourni par l'IA" bloc>
          <div className="proto-gz">
            <Jauge nom="Intensité" valeur={j.intensite} />
            <Jauge nom="Sillage" valeur={j.sillage} />
            <Jauge nom="Tenue" valeur={j.tenue} />
          </div>
        </AFaire>

        <div className="proto-pact">
          <button
            type="button"
            className="proto-check"
            role="checkbox"
            aria-checked={choisie}
            onClick={onBasculer}
          >
            <i aria-hidden="true" />
            Je veux la sentir
          </button>
          <AFaire raison={SIMULATION}>
            <button
              type="button"
              className="proto-adj"
              aria-haspopup="dialog"
              onClick={() => fenetre.current?.showModal()}
            >
              Ajuster
            </button>
          </AFaire>
        </div>

        {/* La fenêtre « Ajuster » du prototype : la composition de la
            carte se recalcule à chaque curseur */}
        <dialog
          ref={fenetre}
          className="proto-modal"
          aria-labelledby={`proto-ajuster-${piste.id}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) fenetre.current?.close();
          }}
        >
          <div className="proto-modal-corps">
            <AFaire raison={SIMULATION} bloc>
              <span className="proto-eyebrow">
                Piste {piste.lettre}
                {type ? ` · ${type}` : ''}
              </span>
              <h2
                id={`proto-ajuster-${piste.id}`}
                className="proto-ajuster-nom"
              >
                {piste.nom}
              </h2>
              <p className="proto-help">
                Déplacez les curseurs&nbsp;: la composition se recalcule
                aussitôt.
              </p>
              <div className="proto-curseurs">
                {CURSEURS.map(([cle, gauche, droite]) => (
                  <div key={cle} className="proto-sl">
                    <span>{gauche}</span>
                    <input
                      type="range"
                      min={-2}
                      max={2}
                      step={1}
                      value={ajustement[cle]}
                      aria-label={`${gauche} ou ${droite}`}
                      onChange={(e) =>
                        setAjustement({
                          ...ajustement,
                          [cle]: Number(e.target.value),
                        })
                      }
                    />
                    <span>{droite}</span>
                  </div>
                ))}
              </div>
              <div className="proto-row proto-ajuster-actions">
                <button
                  type="button"
                  className="proto-btn"
                  onClick={() => fenetre.current?.close()}
                >
                  Valider
                </button>
                <button
                  type="button"
                  className="proto-ajuster-reset"
                  onClick={() => setAjustement(SANS_AJUSTEMENT)}
                >
                  Revenir à l'original
                </button>
              </div>
            </AFaire>
          </div>
        </dialog>

        {avecQuantite && choisie && (
          <div className="proto-qty">
            <span>Quantité</span>
            <span className="proto-qty-compteur">
              <button
                type="button"
                aria-label={`Une de moins, piste ${piste.lettre}`}
                disabled={quantite <= 1}
                onClick={() => onQuantite(quantite - 1)}
              >
                −
              </button>
              <output aria-live="polite">{quantite}</output>
              <button
                type="button"
                aria-label={`Une de plus, piste ${piste.lettre}`}
                disabled={quantite >= QUANTITE_MAX}
                onClick={() => onQuantite(quantite + 1)}
              >
                +
              </button>
            </span>
          </div>
        )}
      </div>
    </li>
  );
}

function Jauge({ nom, valeur }: { nom: string; valeur: number }) {
  const pleins = Math.round(valeur);
  return (
    <div>
      {nom}
      <b>{motDeJauge(valeur)}</b>
      <span className="proto-dots5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => (
          <i key={i} className={i <= pleins ? 'f' : undefined} />
        ))}
      </span>
    </div>
  );
}

// Le contour « À faire » seulement si la composition a été ajustée
function SiAjustee({
  ajustee,
  children,
}: {
  ajustee: boolean;
  children: ReactNode;
}) {
  if (!ajustee) return <>{children}</>;
  return (
    <AFaire raison={SIMULATION} bloc>
      {children}
    </AFaire>
  );
}
