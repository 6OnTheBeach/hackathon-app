import { useRef, type CSSProperties, type MouseEvent } from 'react';
import mousse from '../assets/accueil-main-mousse.png';
import sapins from '../assets/accueil-foret-sapins.png';
import pluie from '../assets/brief-pluie.png';
import foret from '../assets/compte-foret.png';
import boisFlotte from '../assets/explorer-bois-flotte.png';
import fleursBlanches from '../assets/explorer-fleurs-blanches.png';
import foretBrume from '../assets/explorer-foret-brume.png';
import frangipanier from '../assets/explorer-frangipanier.png';
import sousLEau from '../assets/explorer-sous-l-eau.png';
import bougie from '../assets/produit-bougie.png';
import interieur from '../assets/produit-interieur.png';
import { HeaderProto } from '../components/HeaderProto.tsx';
import '../proto/proto.css';
import '../proto/accueil-proto.css';

// Écran « accueil » du prototype (docs/prototype/scent-journey-proto.html),
// affiché avec VITE_FRONT=proto. Mêmes props et même fonctionnement
// qu'Accueil (la maquette) : les boutons « Commencer l'expérience » mènent au
// dernier écran visité du parcours, l'en-tête (proto, sans étapes) affiche
// le panier. Rien n'est
// enregistré, aucun appel à l'API. Les images img/*.jpg du prototype sont
// remplacées par les plus proches de src/assets

type Props = {
  panier: number;
  onAccueil: () => void;
  onCommencer: () => void;
  // L'icône panier de l'en-tête ouvre le panneau du panier
  onPanier?: () => void;
  // L'icône compte de l'en-tête ouvre le panneau « Mon compte »
  onCompte?: () => void;
};

// L'ordre d'apparition d'un bloc (animation .ln du prototype)
const ordre = (i: number) => ({ '--i': i }) as CSSProperties;

// Le bandeau des étapes sur la photo : décoratif, sans bouton ni lien
const ETAPES = [
  { image: mousse, titre: 'Racontez', detail: 'écrit, voix ou photo' },
  { image: sapins, titre: 'Explorez', detail: 'choisissez des images' },
  { image: pluie, titre: 'Ressentez', detail: 'découvrez votre fragrance' },
  { image: bougie, titre: 'Précisez', detail: 'vos produits et marchés' },
  { image: frangipanier, titre: 'Sentez', detail: 'recevez vos échantillons' },
];

// duree : le badge affiché ; dureeLue : sa version pour les lecteurs d'écran
const CARTES = [
  {
    image: mousse,
    duree: '2 min',
    dureeLue: '2 minutes',
    titre: 'Racontez votre souvenir',
    texte: 'Écrivez, dictez ou ajoutez une photo.',
  },
  {
    image: fleursBlanches,
    duree: '1 min',
    dureeLue: '1 minute',
    titre: 'Explorez votre univers',
    texte: 'Choisissez les images qui vous ramènent à ce souvenir.',
  },
  {
    image: sousLEau,
    duree: '2 min',
    dureeLue: '2 minutes',
    titre: 'Ressentez votre signature',
    texte: 'Découvrez de quoi est faite votre fragrance.',
  },
  {
    image: interieur,
    duree: '2 min',
    dureeLue: '2 minutes',
    titre: 'Précisez votre projet',
    texte: 'Quatre questions rapides sur vos produits et vos marchés.',
  },
  {
    image: boisFlotte,
    duree: '1 min',
    dureeLue: '1 minute',
    titre: 'Choisissez vos pistes',
    texte:
      'Trois pistes inspirées de votre souvenir\u00A0: choisissez celles à sentir.',
  },
];

// La fenêtre « Comment ça marche » : les étapes et ce qu'elles donnent
const PARCOURS = [
  {
    titre: 'Racontez votre souvenir',
    texte: 'Écrivez, dictez ou ajoutez une photo.',
    resultat: 'L’IA repère le lieu, le moment, les sensations et l’émotion.',
  },
  {
    titre: 'Explorez votre univers',
    texte: 'Choisissez les images qui vous ramènent à ce souvenir.',
    resultat: 'Un univers visuel qui vous ressemble.',
  },
  {
    titre: 'Ressentez votre signature',
    texte: 'Découvrez de quoi est faite votre fragrance.',
    resultat: 'Votre signature olfactive.',
  },
  {
    titre: 'Précisez votre projet',
    texte: 'Quatre questions rapides sur vos produits et vos marchés.',
    resultat: 'Une demande complète pour nos parfumeurs.',
  },
  {
    titre: 'Choisissez vos pistes',
    texte:
      'Trois pistes inspirées de votre souvenir\u00A0: choisissez celles à sentir.',
    resultat: 'Vos échantillons commandés.',
  },
  {
    titre: 'Sentez, puis donnez votre avis',
    texte:
      'Recevez vos échantillons, sentez-les et dites-nous ce que vous en pensez.',
    resultat: 'Votre brief olfactif final en PDF.',
  },
];

export function AccueilProto({
  panier,
  onAccueil,
  onCommencer,
  onPanier,
  onCompte,
}: Props) {
  // <dialog> natif : showModal() gère Échap, le focus et le fond inerte, et
  // rend le focus au lien « Comment ça marche » à la fermeture
  const fenetre = useRef<HTMLDialogElement>(null);

  function ouvrir() {
    fenetre.current?.showModal();
  }

  function fermer() {
    fenetre.current?.close();
  }

  // Un clic sur le fond (hors de la fenêtre) la ferme, comme dans le
  // prototype
  function clicFond(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) fermer();
  }

  function commencerDepuisFenetre() {
    fermer();
    onCommencer();
  }

  return (
    <div className="proto-accueil-defilement">
      <HeaderProto
        panier={panier}
        onAccueil={onAccueil}
        etape={null}
        onPanier={onPanier}
        onCompte={onCompte}
      />

      <div className="proto proto-accueil">
        <section className="proto-hero ln" aria-labelledby="proto-acc-titre">
          <img className="proto-hero-photo" src={foretBrume} alt="" />
          <div className="proto-hero-in">
            <span className="proto-badge">
              Scent Journey&nbsp;· création guidée
            </span>
            <h1 id="proto-acc-titre" className="ln" style={ordre(1)}>
              Et si votre souvenir devenait une fragrance&nbsp;?
            </h1>
            <p className="proto-lead ln" style={ordre(3)}>
              Racontez un moment vécu, traduit en univers sensoriel, sans
              jargon. En moins de 10 minutes.
            </p>
            <div className="proto-row ln" style={ordre(4)}>
              <button
                type="button"
                className="proto-btn white"
                onClick={onCommencer}
              >
                Commencer l'expérience
              </button>
              <button
                type="button"
                className="proto-link light"
                aria-haspopup="dialog"
                onClick={ouvrir}
              >
                Comment ça marche
              </button>
            </div>
          </div>
          <ol
            className="proto-journey ln"
            style={ordre(6)}
            aria-label="Les étapes du parcours"
          >
            {ETAPES.map((e) => (
              <li key={e.titre}>
                <img src={e.image} alt="" />
                <span>
                  <b>{e.titre}</b>
                  {e.detail}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="proto-sec" aria-labelledby="proto-acc-etapes">
          <div className="proto-wrap">
            <div className="proto-sechead">
              <h2 id="proto-acc-etapes">
                Cinq étapes en ligne, puis vous sentez vos échantillons chez
                vous.
              </h2>
              <p>
                Un souvenir, quelques images, quatre questions sur votre
                projet&nbsp;: nos parfumeurs s'occupent du reste.
              </p>
            </div>
            <ol className="proto-cards5">
              {CARTES.map((c) => (
                <li key={c.titre} className="proto-c5">
                  <div className="proto-c5-ph">
                    <img src={c.image} alt="" loading="lazy" />
                    <span className="proto-c5-tb">
                      <span aria-hidden="true">{c.duree}</span>
                      <span className="sr-only">Durée&nbsp;: {c.dureeLue}</span>
                    </span>
                  </div>
                  <div className="proto-c5-texte">
                    <h3>{c.titre}</h3>
                    <p>{c.texte}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="proto-band" aria-labelledby="proto-acc-band">
          <img src={foret} alt="" loading="lazy" />
          <div>
            <h2 id="proto-acc-band">
              Human by nature.
              <br />
              <em>Créé avec vous.</em>
            </h2>
            <button
              type="button"
              className="proto-btn white"
              onClick={onCommencer}
            >
              Commencer l'expérience
            </button>
          </div>
        </section>

        <dialog
          ref={fenetre}
          className="proto-modal"
          aria-labelledby="proto-modal-titre"
          onClick={clicFond}
        >
          <div className="proto-modal-corps">
            <button
              type="button"
              className="proto-modal-fermer"
              aria-label="Fermer"
              onClick={fermer}
            >
              ✕
            </button>
            <span className="proto-eyebrow">
              Votre parcours, étape par étape
            </span>
            <h2 id="proto-modal-titre">
              Cinq étapes en ligne, puis vous sentez vos échantillons chez vous.
            </h2>
            <ol className="proto-how">
              {PARCOURS.map((p, i) => (
                <li key={p.titre}>
                  <span aria-hidden="true">{i + 1}</span>
                  <div>
                    <b>{p.titre}</b>
                    <p>{p.texte}</p>
                    <em>→ {p.resultat}</em>
                  </div>
                </li>
              ))}
            </ol>
            <div className="proto-row">
              <button
                type="button"
                className="proto-btn"
                onClick={commencerDepuisFenetre}
              >
                Commencer l'expérience
              </button>
            </div>
          </div>
        </dialog>
      </div>
    </div>
  );
}
