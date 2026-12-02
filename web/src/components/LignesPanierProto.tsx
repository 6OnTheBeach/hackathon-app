import { nombreEchantillons, type Commande } from '../pages/Pistes.tsx';
import type { PisteAffichee } from '../pistes.ts';
import { AFaire } from '../proto/AFaire.tsx';
import { FORMATS_PROTO, prix } from '../proto/estimations.ts';
import '../proto/proto.css';
import '../proto/lignes-panier-proto.css';

// Les lignes du panier du front proto (cartLines du prototype), partagées
// par le panneau panier (PanierProto) et l'écran « Votre sélection »
// (SelectionProto) : une ligne par piste et par format. La commande garde
// une quantité par piste : le compteur d'une ligne change celle de sa
// piste, donc toutes les lignes de la piste ; à 0, la piste est retirée

const QUANTITE_MAX = 5;
export const TARIFS = 'Tarifs indicatifs, non validés';

export type LignePanier = {
  piste: PisteAffichee;
  format: string;
  quantite: number;
  // Le tarif indicatif du format ; undefined pour un format de la maquette
  // (« Mes modifications »), qui n'en a pas
  prix: number | undefined;
};

export type ContenuPanier = {
  lignes: LignePanier[];
  echantillons: number;
  // Le prix des échantillons, seulement si tous les formats ont un tarif
  total: number | undefined;
};

// Le contenu du panier : seulement les pistes du souvenir affiché (une
// piste d'un souvenir précédent n'est pas comptée)
export function contenuDuPanier(
  pistes: PisteAffichee[],
  commande: Commande,
): ContenuPanier {
  const choisies = pistes.filter((p) => p.id in commande.pistes);
  const lignes = choisies.flatMap((piste) =>
    commande.formats.map((format) => ({
      piste,
      format,
      quantite: commande.pistes[piste.id] ?? 0,
      prix: FORMATS_PROTO.find((f) => f.nom === format)?.prix,
    })),
  );
  const echantillons = nombreEchantillons({
    pistes: Object.fromEntries(
      choisies.map((p) => [p.id, commande.pistes[p.id] ?? 0]),
    ),
    formats: commande.formats,
  });
  const total = lignes.every((l) => l.prix !== undefined)
    ? lignes.reduce((s, l) => s + (l.prix ?? 0) * l.quantite, 0)
    : undefined;
  return { lignes, echantillons, total };
}

export function LignesPanierProto({
  lignes,
  commande,
  onCommandeChange,
}: {
  lignes: LignePanier[];
  commande: Commande;
  onCommandeChange: (commande: Commande) => void;
}) {
  function changerQuantite(id: string, quantite: number) {
    const suivantes = { ...commande.pistes };
    if (quantite <= 0) delete suivantes[id];
    else suivantes[id] = Math.min(QUANTITE_MAX, quantite);
    onCommandeChange({ ...commande, pistes: suivantes });
  }

  if (lignes.length === 0) {
    return (
      <p className="proto-help">
        Votre panier est vide. Cochez une piste pour la sentir.
      </p>
    );
  }

  return (
    <>
      {lignes.map((l) => (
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
      ))}
    </>
  );
}
