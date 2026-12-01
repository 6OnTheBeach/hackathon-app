import agrumes from '../assets/explorer-agrumes.png';
import boisFlotte from '../assets/explorer-bois-flotte.png';
import epices from '../assets/explorer-epices.png';
import feuillage from '../assets/explorer-feuillage.png';
import fleursBlanches from '../assets/explorer-fleurs-blanches.png';
import foretBrume from '../assets/explorer-foret-brume.png';
import frangipanier from '../assets/explorer-frangipanier.png';
import sousLeau from '../assets/explorer-sous-l-eau.png';
import type { Photo } from '../api.ts';
import { Etapes } from '../components/Etapes.tsx';

// Écran « 02 · Explorer — images » de la maquette Figma

// fond : la couleur de la carte le temps que la photo se charge ; credit :
// affiché sous la carte, avec un lien vers la page de la photo
export type ImageExplorer = {
  id: string;
  nom: string;
  src: string;
  fond: string;
  credit?: { texte: string; lien: string };
};

// Les images fixes : affichées quand le souvenir n'a pas de photo (mode mock)
export const IMAGES: ImageExplorer[] = [
  {
    id: 'feuillage',
    nom: 'Feuillage mouillé',
    src: feuillage,
    fond: '#4e6b4f',
  },
  {
    id: 'frangipanier',
    nom: 'Frangipanier',
    src: frangipanier,
    fond: '#3e5640',
  },
  {
    id: 'fleurs-blanches',
    nom: 'Fleurs blanches',
    src: fleursBlanches,
    fond: '#e9e4dc',
  },
  { id: 'bois-flotte', nom: 'Bois flotté', src: boisFlotte, fond: '#c9ae8c' },
  {
    id: 'foret-brume',
    nom: 'Forêt dans la brume',
    src: foretBrume,
    fond: '#5d6b66',
  },
  { id: 'sous-l-eau', nom: "Sous l'eau", src: sousLeau, fond: '#1f4a50' },
  { id: 'agrumes', nom: 'Agrumes', src: agrumes, fond: '#e0a43a' },
  { id: 'epices', nom: 'Épices', src: epices, fond: '#9a5a32' },
];

// Les rôles affichés : le moment, la météo et l'émotion ne le sont pas
const ROLES_AFFICHES: Photo['role'][] = ['souvenir', 'lieu', 'element'];

// Les photos du souvenir, en images de l'écran. Identifiant : l'adresse de
// la photo (les rôles reviennent d'un souvenir à l'autre) ; une adresse en
// double n'est gardée qu'une fois
export function imagesDesPhotos(photos: Photo[]): ImageExplorer[] {
  const images: ImageExplorer[] = [];
  for (const photo of photos) {
    if (!ROLES_AFFICHES.includes(photo.role)) continue;
    if (images.some((i) => i.id === photo.url)) continue;
    images.push({
      id: photo.url,
      nom: photo.mot ?? (photo.role === 'souvenir' ? 'Votre souvenir' : ''),
      src: photo.url,
      fond: 'var(--gris)',
      credit: { texte: photo.credit, lien: photo.lienPixabay },
    });
  }
  return images;
}

type Props = {
  // Les images proposées : les photos du souvenir, sinon IMAGES
  images: ImageExplorer[];
  // Les identifiants des images choisies, dans l'ordre du choix
  selection: string[];
  onSelectionChange: (selection: string[]) => void;
  onRetour: () => void;
  onSuivant: () => void;
};

export function Explorer({
  images,
  selection,
  onSelectionChange,
  onRetour,
  onSuivant,
}: Props) {
  function basculer(id: string) {
    onSelectionChange(
      selection.includes(id)
        ? selection.filter((s) => s !== id)
        : [...selection, id],
    );
  }

  return (
    <div className="explorer">
      {/* La zone qui défile : la barre reste visible en dessous */}
      <div className="defilement">
        <div className="question">
          <Etapes courante={1} />
          <div className="question-titre">
            <h1>
              Quelles images vous ramènent{' '}
              <span className="insecable">là-bas</span>&nbsp;?
            </h1>
            <p>
              Sélectionnez-en autant que vous voulez. La première donne la
              direction.
            </p>
          </div>
        </div>

        <ul className="images" aria-label="Choix d'images">
          {images.map((image) => {
            const rang = selection.indexOf(image.id);
            const choisie = rang !== -1;
            return (
              <li key={image.id}>
                <button
                  type="button"
                  className={choisie ? 'image-carte choisie' : 'image-carte'}
                  style={{ backgroundColor: image.fond }}
                  aria-pressed={choisie}
                  onClick={() => basculer(image.id)}
                >
                  <img src={image.src} alt="" loading="lazy" />
                  <span className="image-bas">
                    <span className="image-nom">{image.nom}</span>
                    <span className="image-rang" aria-hidden="true">
                      {choisie ? rang + 1 : '+'}
                    </span>
                  </span>
                </button>
                {/* Hors du bouton : un lien dans un bouton est invalide */}
                {image.credit && (
                  <a
                    className="image-credit"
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

      <div className="barre barre-flottante">
        <button type="button" className="bouton discret" onClick={onRetour}>
          ← Retour
        </button>
        <button type="button" className="bouton" onClick={onSuivant}>
          Suivant →
        </button>
      </div>
    </div>
  );
}
