import type { CSSProperties } from 'react';
import fondNeutre from '../assets/produit-soin.png';
import { AFaire } from '../proto/AFaire.tsx';
import '../proto/proto.css';
import '../proto/explorer-proto.css';
import { useReglagesProto } from '../proto/reglages.tsx';
import type { ImageExplorer } from './Explorer.tsx';

// Écran « 2 · Explorez » du prototype (docs/prototype/scent-journey-proto.html),
// affiché avec VITE_FRONT=proto. Mêmes props et même fonctionnement
// qu'Explorer (la maquette) : les mêmes images (les photos de l'analyse,
// sinon les images fixes), la sélection dans l'ordre du clic, les crédits des
// photos avec leur lien. Les étapes sont dans l'en-tête proto

// L'ordre d'apparition d'un bloc (animation .ln du prototype)
const ordre = (i: number) => ({ '--i': i }) as CSSProperties;

// Les familles olfactives de la légende, que l'API ne fournit pas. Pour les
// images fixes d'Explorer (par identifiant) : les deux premières familles de
// la scène la plus proche du prototype (ses SCENES, écrites en dur, sans le
// lexique local). Pour les photos de l'analyse : aucune
const FAMILLES_DES_IMAGES_FIXES: Record<string, string> = {
  feuillage: 'Aromatique · Vert',
  frangipanier: 'Floral · Hespéridé',
  'fleurs-blanches': 'Floral · Vert',
  'bois-flotte': 'Boisé · Musqué',
  'foret-brume': 'Terreux · Boisé',
  'sous-l-eau': 'Aquatique · Musqué',
  agrumes: 'Fruité · Hespéridé',
  epices: 'Épicé · Ambré',
};

// La disposition de la grille selon le nombre d'images : jusqu'à 3, une
// seule rangée ; à partir de 4, au moins deux rangées et au plus 4 images
// par rangée, les colonnes équilibrées, la dernière rangée centrée si elle
// est plus courte. 4 : 2 + 2 ; 5 : 3 + 2 ; 6 : 3 + 3 ; 7 : 4 + 3 ;
// 8 : 4 + 4 ; 9 : 3 + 3 + 3 ; 10 : 4 + 4 + 2…
function disposition(n: number): { colonnes: number; rangees: number } {
  if (n <= 3) return { colonnes: Math.max(n, 1), rangees: 1 };
  const rangees = Math.max(2, Math.ceil(n / 4));
  return { colonnes: Math.ceil(n / rangees), rangees };
}

// « Mes modifications » : l'image de fond de l'écran. Une forêt si les
// images proposées en ont une (d'après leur nom), sinon la plus neutre des
// images de l'application (une texture de crème blanche)
const FORET = /for[eê]t|sous-bois|forest/i;

function imageDeFond(images: ImageExplorer[]): string {
  return images.find((i) => FORET.test(i.nom))?.src ?? fondNeutre;
}

type Props = {
  // Les images proposées : les photos du souvenir, sinon les images fixes
  images: ImageExplorer[];
  // Les identifiants des images choisies, dans l'ordre du choix
  selection: string[];
  onSelectionChange: (selection: string[]) => void;
  onRetour: () => void;
  onSuivant: () => void;
};

export function ExplorerProto({
  images,
  selection,
  onSelectionChange,
  onRetour,
  onSuivant,
}: Props) {
  // La même sélection que la maquette : un clic ajoute l'image à la fin, ou
  // la retire
  function basculer(id: string) {
    onSelectionChange(
      selection.includes(id)
        ? selection.filter((s) => s !== id)
        : [...selection, id],
    );
  }

  // Les photos de l'analyse ont un crédit, pas les images fixes
  const photosDuSouvenir = images.some((i) => i.credit);
  const { modifications } = useReglagesProto();
  const n = selection.length;
  const { colonnes, rangees } = disposition(images.length);

  return (
    <div className="proto proto-page proto-explorer">
      {/* Hors de la zone qui défile : le fond reste en place */}
      {modifications && (
        <div className="proto-explorer-fond" aria-hidden="true">
          <img src={imageDeFond(images)} alt="" />
        </div>
      )}
      <div className="proto-body">
        <div className="proto-wrap proto-center">
          <span className="proto-eyebrow ln">Étape 2 · Explorez</span>
          <h1 className="ln" style={ordre(1)}>
            Quelles images vous ramènent là-bas&nbsp;?
          </h1>
          <p className="proto-lead ln" style={ordre(3)}>
            Choisissez celles qui vous parlent, dans l'ordre. La première donne
            la direction principale de votre fragrance.
          </p>
          {photosDuSouvenir && (
            <p className="proto-help ln" style={ordre(3)}>
              Ces images ont été choisies à partir de votre souvenir.
            </p>
          )}

          <ul
            className="proto-tiles ln"
            style={
              {
                ...ordre(4),
                '--colonnes': colonnes,
                '--rangees': rangees,
              } as CSSProperties
            }
            aria-label="Choix d'images"
          >
            {images.map((image) => {
              const rang = selection.indexOf(image.id);
              const choisie = rang !== -1;
              const familles = FAMILLES_DES_IMAGES_FIXES[image.id] ?? '';
              return (
                <li key={image.id}>
                  <button
                    type="button"
                    className="proto-tile"
                    style={{ backgroundColor: image.fond }}
                    aria-pressed={choisie}
                    aria-label={
                      choisie
                        ? `${image.nom}, choisie en position ${rang + 1}`
                        : image.nom
                    }
                    onClick={() => basculer(image.id)}
                  >
                    <span className="proto-tile-ph">
                      <img src={image.src} alt="" loading="lazy" />
                    </span>
                    <span className="proto-tile-ord" aria-hidden="true">
                      {choisie ? rang + 1 : ''}
                    </span>
                    <span className="proto-tile-plus" aria-hidden="true" />
                    <span className="proto-tile-cap" aria-hidden="true">
                      <AFaire raison="Familles non fournies par l'API">
                        <small>{familles}</small>
                      </AFaire>
                      <b>{image.nom}</b>
                    </span>
                  </button>
                  {/* Hors du bouton : un lien dans un bouton est invalide */}
                  {image.credit && (
                    <a
                      className="proto-tile-credit"
                      href={image.credit.lien}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {image.credit.texte}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="proto-bar">
        <button type="button" className="proto-back" onClick={onRetour}>
          ← Mon souvenir
        </button>
        <span className="proto-hint" aria-live="polite">
          {n > 0
            ? `${n} image${n > 1 ? 's' : ''} · la première donne la direction`
            : 'Étape 2 sur 5'}
        </span>
        <div className="proto-bar-droite">
          <button type="button" className="proto-btn" onClick={onSuivant}>
            Découvrir ma fragrance →
          </button>
        </div>
      </div>
    </div>
  );
}
