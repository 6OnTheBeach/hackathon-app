import fleursBlanches from '../assets/explorer-fleurs-blanches.png';
import mouillettes from '../assets/format-mouillettes.png';
import interieur from '../assets/produit-interieur.png';
import { IconeInfo } from '../components/BandeauDemo.tsx';
import {
  formatsChoisis,
  FORMATS_ECHANTILLON,
  LignesPanier,
  type FormatEchantillon,
} from '../components/LignesPanier.tsx';
import { COULEURS_FAMILLES } from '../mocks/pistes.ts';
import type { PisteAffichee } from '../pistes.ts';

// Écran « 07 · Vos pistes et panier » de la maquette Figma : les pistes
// imaginées par les parfumeurs, la forme des échantillons, et le panier

// Les pistes viennent de pistes.ts : celles de l'IA (API), ou celles de
// démonstration en mode mock (simulees)

const NOMBRES = ['aucune', 'une', 'deux', 'trois', 'quatre', 'cinq'];

// La description et la photo de chaque format ; leur ordre est celui de
// FORMATS_ECHANTILLON, partagé avec le récapitulatif de l'écran 09
export const DETAILS_FORMATS: Record<
  FormatEchantillon,
  { description: string; photo: string }
> = {
  'Mouillettes parfumées': {
    description: 'Des touches papier, pour sentir tout de suite.',
    photo: mouillettes,
  },
  'Flacon 5 ml': {
    description: 'L’huile parfumée, pour tester à votre rythme.',
    photo: fleursBlanches,
  },
  'Dans vos produits': {
    description: 'Intégrée à une base soin et une bougie test.',
    photo: interieur,
  },
};

const FORMATS = FORMATS_ECHANTILLON.map((nom) => ({
  nom,
  ...DETAILS_FORMATS[nom],
}));

const QUANTITE_MAX = 5;

export type Commande = {
  // Quantité par piste choisie (identifiant de piste → quantité)
  pistes: Record<string, number>;
  formats: string[];
};

// Un échantillon par piste, par format et par unité
export function nombreEchantillons(commande: Commande): number {
  const unites = Object.values(commande.pistes).reduce((s, q) => s + q, 0);
  return unites * commande.formats.length;
}

type Props = {
  signature: string;
  // Les pistes du souvenir (pistes.ts)
  pistes: PisteAffichee[];
  // Pistes de démonstration (mode mock) : l'écran le signale
  simulees: boolean;
  commande: Commande;
  onCommandeChange: (commande: Commande) => void;
  // Le nombre d'échantillons déjà mis au panier (null : rien d'ajouté)
  auPanier: number | null;
  onAjouter: () => void;
  onRetour: () => void;
  // Vers l'écran 08 · Créer un compte, une fois l'échantillon au panier
  onSuivant: () => void;
};

export function Pistes({
  signature,
  pistes,
  simulees,
  commande,
  onCommandeChange,
  auPanier,
  onAjouter,
  onRetour,
  onSuivant,
}: Props) {
  const choisies = pistes.filter((p) => p.id in commande.pistes);
  const nombre = NOMBRES[pistes.length] ?? String(pistes.length);
  const echantillons = nombreEchantillons(commande);
  const formatsTexte = formatsChoisis(commande.formats)
    .join(', ')
    .toLowerCase();
  const dejaAjoute = auPanier !== null && auPanier === echantillons;

  function basculerPiste(id: string) {
    const pistes = { ...commande.pistes };
    if (id in pistes) delete pistes[id];
    else pistes[id] = 1;
    onCommandeChange({ ...commande, pistes });
  }

  function changerQuantite(id: string, quantite: number) {
    onCommandeChange({
      ...commande,
      pistes: { ...commande.pistes, [id]: quantite },
    });
  }

  function basculerFormat(nom: string) {
    const suivants = commande.formats.includes(nom)
      ? commande.formats.filter((f) => f !== nom)
      : [...commande.formats, nom];
    onCommandeChange({ ...commande, formats: suivants });
  }

  return (
    <div className="pistes-page">
      <div className="pistes-contenu">
        <div className="pistes-gauche">
          <div className="pistes-titre">
            {pistes.length > 0 && (
              <span className="pistes-nouveau">
                <span aria-hidden="true" />
                Nouveau&nbsp;: {pistes.length} piste
                {pistes.length > 1 ? 's' : ''} disponible
                {pistes.length > 1 ? 's' : ''}
              </span>
            )}
            <h1>
              {pistes.length === 0
                ? 'Nos parfumeurs préparent vos pistes'
                : `Nos parfumeurs ont imaginé ${nombre} piste${pistes.length > 1 ? 's' : ''}`}
            </h1>
            <p>
              {pistes.length === 0
                ? `Nous n'avons pas trouvé assez de matières du catalogue Givaudan pour composer des pistes fidèles à votre souvenir « ${signature} ». Nos parfumeurs vous en proposeront.`
                : `${pistes.length > 1 ? 'Toutes partent' : 'Elle part'} de votre souvenir « ${signature} ». Choisissez celles que vous voulez sentir\u00A0: elles s’ajoutent à votre panier, à droite.`}
            </p>
            {simulees && pistes.length > 0 && (
              <p className="pistes-demo info-demo">
                <IconeInfo />
                <span>
                  Pistes de démonstration&nbsp;: simulées, pas encore proposées
                  par nos parfumeurs.
                </span>
              </p>
            )}
          </div>

          <ul className="pistes" aria-label="Pistes">
            {pistes.map((piste) => {
              const choisie = piste.id in commande.pistes;
              const quantite = commande.pistes[piste.id] ?? 1;
              return (
                <li
                  key={piste.id}
                  className={choisie ? 'piste choisie' : 'piste'}
                >
                  {/* Sans photo : le fond de couleur de .piste-photo */}
                  <div
                    className="piste-photo"
                    style={
                      piste.image
                        ? { backgroundImage: `url(${piste.image})` }
                        : undefined
                    }
                  >
                    <span className="piste-lettre">Piste {piste.lettre}</span>
                    <button
                      type="button"
                      className="piste-choix"
                      aria-pressed={choisie}
                      aria-label={`Choisir la piste ${piste.lettre}, ${piste.nom}`}
                      onClick={() => basculerPiste(piste.id)}
                    >
                      {choisie ? '✓' : '+'}
                    </button>
                  </div>
                  <div className="piste-corps">
                    {piste.credit && (
                      <a
                        className="image-credit piste-credit"
                        href={piste.credit.lien}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {piste.credit.texte}
                      </a>
                    )}
                    <h2>{piste.nom}</h2>
                    <p className="piste-citation">« {piste.citation} »</p>
                    <div className="piste-composition">
                      <span className="piste-barre" aria-hidden="true">
                        {piste.composition.map((f) => (
                          <span
                            key={f.famille}
                            style={{
                              width: `${f.pourcentage}%`,
                              background:
                                COULEURS_FAMILLES[f.famille] ?? '#5d6b66',
                            }}
                          />
                        ))}
                      </span>
                      <span>
                        {piste.composition
                          .map((f) => `${f.famille} ${f.pourcentage} %`)
                          .join(', ')}
                      </span>
                    </div>
                    <p className="piste-matieres">
                      {piste.matieres.join(', ')}
                    </p>
                    <div className="piste-quantite">
                      <span>Quantité</span>
                      <span className="compteur">
                        <button
                          type="button"
                          aria-label={`Une de moins, piste ${piste.lettre}`}
                          disabled={!choisie || quantite <= 1}
                          onClick={() =>
                            changerQuantite(piste.id, quantite - 1)
                          }
                        >
                          −
                        </button>
                        <output aria-live="polite">{quantite}</output>
                        <button
                          type="button"
                          aria-label={`Une de plus, piste ${piste.lettre}`}
                          disabled={!choisie || quantite >= QUANTITE_MAX}
                          onClick={() =>
                            changerQuantite(piste.id, quantite + 1)
                          }
                        >
                          +
                        </button>
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <fieldset className="formats">
            <legend>Sous quelle forme voulez-vous les sentir&nbsp;?</legend>
            <div className="formats-liste">
              {FORMATS.map((f) => {
                const coche = commande.formats.includes(f.nom);
                return (
                  <label
                    key={f.nom}
                    className={coche ? 'format coche' : 'format'}
                  >
                    <img src={f.photo} alt="" />
                    <span className="format-texte">
                      <strong>{f.nom}</strong>
                      <span>{f.description}</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={coche}
                      onChange={() => basculerFormat(f.nom)}
                    />
                    <span className="case" aria-hidden="true">
                      {coche ? '✓' : ''}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>

        <aside className="panier" aria-live="polite">
          <div className="panier-haut">
            <h2>Votre panier</h2>
            <span>
              {echantillons} échantillon{echantillons > 1 ? 's' : ''}
            </span>
          </div>

          {choisies.length === 0 ? (
            <p className="panier-vide">Choisissez une piste pour la sentir.</p>
          ) : (
            <LignesPanier
              pistes={choisies}
              quantites={commande.pistes}
              formats={commande.formats}
            />
          )}

          <dl className="panier-infos">
            <div>
              <dt>Formats</dt>
              <dd>{formatsTexte || '—'}</dd>
            </div>
            <div>
              <dt>Livraison estimée</dt>
              <dd>5 jours ouvrés</dd>
            </div>
            <div>
              <dt>Conditions</dt>
              <dd>Selon votre accord Givaudan</dd>
            </div>
          </dl>

          <button
            type="button"
            className="bouton panier-ajouter"
            disabled={echantillons === 0 || dejaAjoute}
            onClick={onAjouter}
          >
            {dejaAjoute ? 'Ajouté au panier ✓' : 'Ajouter au panier'}
          </button>
          <p className="panier-note">
            Vous créerez votre compte à l’étape suivante pour suivre la
            livraison.
          </p>
        </aside>
      </div>

      <div className="barre">
        <button type="button" className="bouton secondaire" onClick={onRetour}>
          ← Retour
        </button>
        {auPanier !== null && (
          <button type="button" className="bouton" onClick={onSuivant}>
            Suivant →
          </button>
        )}
      </div>
    </div>
  );
}
