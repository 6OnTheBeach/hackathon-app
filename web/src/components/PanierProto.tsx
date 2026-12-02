import { useEffect, useRef } from 'react';
import { nombreEchantillons, type Commande } from '../pages/Pistes.tsx';
import type { PisteAffichee } from '../pistes.ts';
import { AFaire } from '../proto/AFaire.tsx';
import { FORMATS_PROTO, prix } from '../proto/estimations.ts';
import '../proto/proto.css';
import '../proto/panier-proto.css';

// Le panneau « Votre panier » du front proto, d'après « cartOv » de
// docs/prototype/scent-journey-proto.html : il glisse depuis la droite,
// ouvert par l'icône panier de l'en-tête proto. Il affiche la commande
// gardée dans App (la même que la page Pistes) : une ligne par piste et par
// format. La commande garde une quantité par piste : le compteur d'une
// ligne change celle de sa piste, donc toutes les lignes de la piste ; à 0,
// la piste est retirée. « Commander mes échantillons » fait comme la page
// Pistes : ajout au panier, puis écran Compte

const QUANTITE_MAX = 5;
const TARIFS = 'Tarifs indicatifs, non validés';

type Props = {
  ouvert: boolean;
  onFermer: () => void;
  // Les pistes du souvenir affiché (pistes.ts) : une piste de la commande
  // qui n'en fait pas partie (souvenir précédent) n'est pas affichée
  pistes: PisteAffichee[];
  commande: Commande;
  onCommandeChange: (commande: Commande) => void;
  onCommander: () => void;
};

// Le tarif indicatif d'un format du prototype ; undefined pour un format
// de la maquette (« Mes modifications »), qui n'en a pas
function tarif(format: string): number | undefined {
  return FORMATS_PROTO.find((f) => f.nom === format)?.prix;
}

export function PanierProto({
  ouvert,
  onFermer,
  pistes,
  commande,
  onCommandeChange,
  onCommander,
}: Props) {
  const fenetre = useRef<HTMLDialogElement>(null);

  // <dialog> natif : showModal() gère Échap, le fond inerte et rend le focus
  // à l'icône panier à la fermeture
  useEffect(() => {
    const d = fenetre.current;
    if (!d) return;
    if (ouvert && !d.open) d.showModal();
    if (!ouvert && d.open) d.close();
  }, [ouvert]);

  const choisies = pistes.filter((p) => p.id in commande.pistes);
  const lignes = choisies.flatMap((piste) =>
    commande.formats.map((format) => ({
      piste,
      format,
      quantite: commande.pistes[piste.id] ?? 0,
      prix: tarif(format),
    })),
  );
  const echantillons = nombreEchantillons({
    pistes: Object.fromEntries(
      choisies.map((p) => [p.id, commande.pistes[p.id] ?? 0]),
    ),
    formats: commande.formats,
  });
  // Le total, seulement si tous les formats ont un tarif
  const total = lignes.every((l) => l.prix !== undefined)
    ? lignes.reduce((s, l) => s + (l.prix ?? 0) * l.quantite, 0)
    : undefined;

  function changerQuantite(id: string, quantite: number) {
    const suivantes = { ...commande.pistes };
    if (quantite <= 0) delete suivantes[id];
    else suivantes[id] = Math.min(QUANTITE_MAX, quantite);
    onCommandeChange({ ...commande, pistes: suivantes });
  }

  function commander() {
    if (lignes.length === 0) return;
    onFermer();
    onCommander();
  }

  return (
    <dialog
      ref={fenetre}
      className="proto proto-panier"
      aria-labelledby="proto-panier-titre"
      onClose={onFermer}
    >
      {/* Le fond assombri, comme dans le prototype : un bloc sous le
          tiroir (le ::backdrop reste transparent) ; un clic le ferme */}
      <div className="proto-scrim" aria-hidden="true" onClick={onFermer} />
      <div className="proto-drawer">
        <div className="proto-dhead">
          <h2 id="proto-panier-titre">Votre panier</h2>
          <button
            type="button"
            className="proto-x"
            aria-label="Fermer"
            onClick={onFermer}
          >
            ✕
          </button>
        </div>

        <div className="proto-panier-lignes" aria-live="polite">
          {lignes.length === 0 ? (
            <p className="proto-help">
              Votre panier est vide. Cochez une piste pour la sentir.
            </p>
          ) : (
            lignes.map((l) => (
              <div key={`${l.piste.id}-${l.format}`} className="proto-citem">
                {l.piste.image ? (
                  <img className="proto-vial" src={l.piste.image} alt="" />
                ) : (
                  <span className="proto-vial vide" aria-hidden="true" />
                )}
                <div>
                  <b>{l.piste.nom}</b>
                  <small>
                    Piste {l.piste.lettre} · {l.format}
                    {l.prix !== undefined && (
                      <>
                        {' · '}
                        <AFaire raison={TARIFS}>{prix(l.prix)}</AFaire>
                      </>
                    )}
                  </small>
                </div>
                <div className="proto-qty">
                  <button
                    type="button"
                    aria-label={`Retirer un, piste ${l.piste.lettre}`}
                    onClick={() => changerQuantite(l.piste.id, l.quantite - 1)}
                  >
                    −
                  </button>
                  <span>{l.quantite}</span>
                  <button
                    type="button"
                    aria-label={`Ajouter un, piste ${l.piste.lettre}`}
                    disabled={l.quantite >= QUANTITE_MAX}
                    onClick={() => changerQuantite(l.piste.id, l.quantite + 1)}
                  >
                    +
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="proto-panier-bas">
          {lignes.length > 0 && (
            <div className="proto-sum">
              <span>
                {echantillons} échantillon{echantillons > 1 ? 's' : ''}
              </span>
            </div>
          )}
          {lignes.length > 0 && total !== undefined && (
            <div className="proto-sum t">
              <span>Total</span>
              <AFaire raison={TARIFS}>
                <span>{prix(total)}</span>
              </AFaire>
            </div>
          )}
          <button
            type="button"
            className="proto-btn proto-panier-commander"
            disabled={lignes.length === 0}
            onClick={commander}
          >
            Commander mes échantillons
          </button>
          <p className="proto-help">
            Vous créerez votre compte à l'étape suivante pour suivre la
            livraison.
          </p>
        </div>
      </div>
    </dialog>
  );
}
