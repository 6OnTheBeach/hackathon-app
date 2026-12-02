import { useState } from 'react';
import {
  ApiRequestError,
  createJourney,
  sendMessage,
  type Analysis,
  type Message,
  type Photo,
  type Piste,
} from './api.ts';
import { BandeauDemo } from './components/BandeauDemo.tsx';
import { Header } from './components/Header.tsx';
import { HeaderProto } from './components/HeaderProto.tsx';
import { PanierProto } from './components/PanierProto.tsx';
import { FRONT } from './config.ts';
import { Accueil } from './pages/Accueil.tsx';
import { AccueilProto } from './pages/AccueilProto.tsx';
import { APropos } from './pages/APropos.tsx';
import { Compte, type CompteSaisie } from './pages/Compte.tsx';
import {
  Confirmation,
  type ConfirmationCommande,
} from './pages/Confirmation.tsx';
import { ConfirmationProto } from './pages/ConfirmationProto.tsx';
import {
  CompteProto,
  type Avis,
  type OngletCompte,
} from './components/CompteProto.tsx';
import { SAISIE_VIDE } from './components/FormulaireCompteProto.tsx';
import { DistillationProto } from './pages/DistillationProto.tsx';
import { Explorer, IMAGES, imagesDesPhotos } from './pages/Explorer.tsx';
import { ExplorerProto } from './pages/ExplorerProto.tsx';
import { Livraison, type LivraisonChoix } from './pages/Livraison.tsx';
import { nombreEchantillons, Pistes, type Commande } from './pages/Pistes.tsx';
import { IdentificationProto } from './pages/IdentificationProto.tsx';
import {
  ADRESSE_PROTO_VIDE,
  LivraisonProto,
  type AdresseProto,
} from './pages/LivraisonProto.tsx';
import { PistesProto } from './pages/PistesProto.tsx';
import { SelectionProto } from './pages/SelectionProto.tsx';
import { Projet, type ProjetReponses } from './pages/Projet.tsx';
import { ProjetProto } from './pages/ProjetProto.tsx';
import { Raconter } from './pages/Raconter.tsx';
import { RaconterProto } from './pages/RaconterProto.tsx';
import { Ressentir } from './pages/Ressentir.tsx';
import { RessentirProto } from './pages/RessentirProto.tsx';
import { pistesDuSouvenir } from './pistes.ts';
import { ReglagesProto } from './proto/reglages.tsx';

// Le parcours Scent Journey : un écran par étape, l'état est gardé ici pour
// qu'on puisse revenir en arrière sans rien perdre

export type AnalyseState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  // model : le modèle qui a répondu (« mock » : réponse simulée) ; source :
  // l'origine de la réponse (cache, direct ou mock) ; photos : les photos du
  // souvenir (vide en mock) ; pistes : les pistes de l'IA (vide en mock,
  // voir pistes.ts)
  | {
      kind: 'done';
      analysis: Analysis;
      model: string;
      source: Message['source'];
      photos: Photo[];
      pistes: Piste[];
    }
  // Le souvenir ne fait pas partie de la démo (422 hors_cache, mode cache) :
  // pas une erreur, le client est invité à choisir un souvenir proposé
  | { kind: 'hors-demo' }
  | { kind: 'error'; message: string };

// Les écrans 05 · Envoyer ma demande et 06 · Merci ne sont pas encore faits :
// Projet mène directement aux pistes
type Ecran =
  | 'accueil'
  | 'raconter'
  // Front proto seulement : l'attente de l'analyse (voir distiller)
  | 'distillation'
  | 'explorer'
  | 'ressentir'
  | 'projet'
  | 'pistes'
  // Front proto seulement : « Votre sélection », entre Pistes et Compte
  | 'selection'
  // Front proto seulement : « Identification », entre « Votre sélection »
  // et Livraison
  | 'identification'
  // Front proto seulement : la Livraison du prototype, après « Identification »
  | 'livraisonProto'
  | 'compte'
  | 'livraison'
  | 'confirmation'
  | 'apropos';

// Le numéro de commande : E-AAMM-NNNN, l'année et le mois de la confirmation
// sur deux chiffres, puis 4 chiffres au hasard
// L'étape du parcours de chaque écran (0 à 4), pour l'en-tête proto
const ETAPE_DU_PARCOURS: Partial<Record<Ecran, number>> = {
  raconter: 0,
  distillation: 0,
  explorer: 1,
  ressentir: 2,
  projet: 3,
  pistes: 4,
};

// Les étapes de la commande, dans l'en-tête proto des écrans de commande,
// et l'étape de chacun
const ETAPES_COMMANDE_PROTO = ['Panier', 'Identification', 'Livraison'];
const ETAPE_DE_LA_COMMANDE: Partial<Record<Ecran, number>> = {
  selection: 0,
  identification: 1,
  livraisonProto: 2,
};

// Les écrans déjà refaits en proto qui ont l'en-tête proto (l'accueil
// affiche le sien, comme dans la maquette)
const ECRANS_ENTETE_PROTO: Ecran[] = [
  'raconter',
  'distillation',
  'explorer',
  'ressentir',
  'projet',
  'pistes',
  'selection',
  'identification',
  'livraisonProto',
  // Sans étapes, comme dans le prototype
  'confirmation',
];

// La commande au départ du parcours : aucune piste, les formats choisis
// dans la maquette
const COMMANDE_INITIALE: Commande = {
  pistes: {},
  formats: ['Mouillettes parfumées', 'Dans vos produits'],
};

function numeroCommande(date: Date, aleatoire = Math.random): string {
  const aa = String(date.getFullYear() % 100).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const nnnn = String(Math.floor(aleatoire() * 10000)).padStart(4, '0');
  return `E-${aa}${mm}-${nnnn}`;
}

export function App() {
  const [ecran, setEcran] = useState<Ecran>('accueil');
  // Le dernier écran du parcours visité : « Commencer l'expérience » y mène,
  // pour reprendre le parcours là où il en était (Raconter s'il n'a pas
  // commencé)
  const [dernierEcran, setDernierEcran] = useState<Ecran>('raconter');
  // L'écran d'où l'on est venu sur « À propos » : « Revenir » y ramène
  const [avantAPropos, setAvantAPropos] = useState<Ecran>('accueil');
  const [text, setText] = useState('');
  // Le parcours est créé au premier envoi, puis réutilisé
  const [journeyId, setJourneyId] = useState<string | null>(null);
  const [state, setState] = useState<AnalyseState>({ kind: 'idle' });
  // Le souvenir de la dernière analyse réussie : s'il a changé depuis,
  // l'analyse n'est plus à jour
  const [texteAnalyse, setTexteAnalyse] = useState<string | null>(null);
  const [selection, setSelection] = useState<string[]>([]);
  const [projet, setProjet] = useState<ProjetReponses>({
    produits: [],
    marches: [],
  });
  // Front proto : la question affichée sur l'écran Projet (1 à 4), qui
  // pose une question à la fois ; on la retrouve en revenant des pistes
  const [questionProjet, setQuestionProjet] = useState(1);
  // Les formats choisis dans la maquette, par défaut ; les pistes sont
  // choisies à l'arrivée sur l'écran (voir allerAuxPistes)
  const [commande, setCommande] = useState<Commande>(COMMANDE_INITIALE);
  // Le nombre d'échantillons mis au panier (null : rien d'ajouté)
  const [auPanier, setAuPanier] = useState<number | null>(null);
  // Front proto : le panneau du panier, ouvert par l'icône de l'en-tête
  const [panierOuvert, setPanierOuvert] = useState(false);
  // Le formulaire de l'écran Compte : retrouvé tel quel après un retour aux
  // pistes. Rien n'est enregistré, le mot de passe compris
  // Front proto : l'adresse saisie dans le formulaire du prototype (écran
  // « Livraison » proto), retrouvée si on revient en arrière
  const [adresseProto, setAdresseProto] =
    useState<AdresseProto>(ADRESSE_PROTO_VIDE);
  // Front proto : le compte a été créé sur l'écran « Identification »
  const [compteCree, setCompteCree] = useState(false);
  const [compte, setCompte] = useState<CompteSaisie>(SAISIE_VIDE);
  // Front proto : le panneau « Mon compte », ouvert par l'icône compte de
  // l'en-tête, et son onglet (gardé d'une ouverture à l'autre, comme dans le
  // prototype)
  const [compteOuvert, setCompteOuvert] = useState(false);
  const [ongletCompte, setOngletCompte] = useState<OngletCompte>('commandes');
  // Front proto : les avis sur les pistes commandées (onglet Commandes du
  // panneau « Mon compte »), et s'ils ont été « envoyés ». Rien n'est
  // transmis
  const [avis, setAvis] = useState<Record<string, Avis>>({});
  const [avisEnvoye, setAvisEnvoye] = useState(false);
  // Les choix de l'écran Livraison : retrouvés tels quels après un passage
  // par l'écran Compte. Rien n'est enregistré
  const [livraison, setLivraison] = useState<LivraisonChoix>({
    adresse: 'siege',
    mode: 'standard',
    note: '',
    conditions: false,
  });
  // La date et le numéro de la commande : générés à la confirmation, une
  // seule fois (null : pas encore confirmée)
  const [confirmation, setConfirmation] = useState<ConfirmationCommande | null>(
    null,
  );

  const perime = state.kind === 'done' && text.trim() !== texteAnalyse;

  // Les pistes du souvenir analysé : celles de l'API, ou celles de
  // démonstration en mode mock. La seule source des écrans Pistes,
  // Livraison et Confirmation
  const { pistes, simulees } =
    state.kind === 'done'
      ? pistesDuSouvenir({
          source: state.source,
          signature: state.analysis.signature.nom,
          pistes: state.pistes,
        })
      : { pistes: [], simulees: false };

  // Aller à l'accueil n'efface rien : tout l'état du parcours est gardé
  // « À propos » est hors du parcours : il n'en devient pas le dernier écran
  function aller(suivant: Ecran) {
    setEcran(suivant);
    // La Distillation n'est qu'une attente : on n'y revient pas
    if (
      suivant !== 'accueil' &&
      suivant !== 'apropos' &&
      suivant !== 'distillation'
    ) {
      setDernierEcran(suivant);
    }
    window.scrollTo(0, 0);
  }

  function allerAPropos() {
    if (ecran === 'apropos') return;
    setAvantAPropos(ecran);
    aller('apropos');
  }

  // Les pistes dépendent du souvenir analysé : si la commande en contient
  // d'un autre souvenir, on repart de toutes les pistes de celui-ci
  function allerAuxPistes() {
    if (state.kind !== 'done') return;
    const ids = pistes.map((p) => p.id);
    const actuelles = Object.keys(commande.pistes);
    if (actuelles.length === 0 || actuelles.some((id) => !ids.includes(id))) {
      setCommande({
        ...commande,
        pistes: Object.fromEntries(ids.map((id) => [id, 1])),
      });
      setAuPanier(null);
    }
    aller('pistes');
  }

  // La commande passée, le panier de l'en-tête se vide ; les pistes restent
  // dans la commande, pour la carte « Votre kit »
  function confirmer() {
    if (confirmation === null) {
      const date = new Date();
      setConfirmation({ date, numero: numeroCommande(date) });
    }
    aller('confirmation');
  }

  // Front proto, « Nouveau souvenir » de la Confirmation : le parcours repart
  // de zéro (souvenir, analyse, images, projet, commande et confirmation, qui
  // n'est plus accessible), comme dans le prototype. Le compte, l'adresse
  // saisie, l'adresse et le mode de livraison sont gardés ; la note et les
  // conditions, propres à une commande, sont remises à zéro
  function nouveauSouvenir() {
    setText('');
    setTexteAnalyse(null);
    setJourneyId(null);
    setState({ kind: 'idle' });
    setSelection([]);
    setProjet({ produits: [], marches: [] });
    setQuestionProjet(1);
    setCommande(COMMANDE_INITIALE);
    setAuPanier(null);
    setLivraison({ ...livraison, note: '', conditions: false });
    setConfirmation(null);
    setAvis({});
    setAvisEnvoye(false);
    setPanierOuvert(false);
    aller('raconter');
  }

  // Front proto, « Me déconnecter » du panneau « Mon compte » : comme « Ce
  // n'est pas moi » sur Identification, la saisie est vidée. Pendant la
  // Livraison proto, l'utilisateur n'a plus de compte : retour à
  // Identification. Ailleurs, l'écran ne change pas
  function deconnecter() {
    setCompte(SAISIE_VIDE);
    setCompteCree(false);
    setOngletCompte('commandes');
    if (ecran === 'livraisonProto') {
      setCompteOuvert(false);
      aller('identification');
    }
  }

  // Front proto : le panneau « Mon compte » ; « Suivre dans mon compte » de
  // la Confirmation l'ouvre sur les commandes
  function ouvrirCompte(onglet?: OngletCompte) {
    if (onglet) setOngletCompte(onglet);
    setCompteOuvert(true);
  }

  // Front proto, sans « Mes modifications » : l'écran Distillation occupe
  // l'attente de la même analyse, lancée au clic ; il passe à Explorer si
  // elle réussit, revient à Raconter sinon
  function distiller() {
    aller('distillation');
    void analyser();
  }

  // L'IA met 20 s et plus : l'utilisateur reste sur l'écran Raconter, qui
  // affiche l'attente, et ne passe à la suite qu'une fois l'analyse terminée
  async function analyser() {
    const souvenir = text.trim();
    if (souvenir === '' || state.kind === 'loading') return;
    setState({ kind: 'loading' });
    try {
      let id = journeyId;
      if (!id) {
        id = (await createJourney()).id;
        setJourneyId(id);
      }
      const message = await sendMessage(id, souvenir);
      setTexteAnalyse(souvenir);
      // Nouvelle analyse : aucune image d'un souvenir précédent ne reste
      // choisie
      setSelection([]);
      setState({
        kind: 'done',
        analysis: message.analysis,
        model: message.model,
        source: message.source,
        photos: message.photos,
        pistes: message.pistes,
      });
    } catch (err) {
      // Parcours disparu (base remise à zéro) : on en créera un nouveau
      if (err instanceof ApiRequestError && err.status === 404) {
        setJourneyId(null);
      }
      if (
        err instanceof ApiRequestError &&
        err.status === 422 &&
        err.code === 'hors_cache'
      ) {
        setState({ kind: 'hors-demo' });
        return;
      }
      const message = err instanceof Error ? err.message : String(err);
      setState({ kind: 'error', message });
    }
  }

  // Les images d'Explorer : les photos du souvenir analysé, sinon (pas
  // d'analyse, mode mock, aucune photo après le filtre) les images fixes
  const photosAffichees =
    state.kind === 'done' ? imagesDesPhotos(state.photos) : [];
  const images = photosAffichees.length > 0 ? photosAffichees : IMAGES;
  const premiereImage = images.find((i) => i.id === selection[0])?.src;
  const panierMaquette = ecran === 'confirmation' ? 0 : (auPanier ?? 0);
  // Front proto : le compteur suit la commande en direct, comme dans le
  // prototype (les pistes du souvenir affiché seulement)
  // La commande passée, le panier se vide, comme dans la maquette
  const panierProto =
    ecran === 'confirmation'
      ? 0
      : nombreEchantillons({
          pistes: Object.fromEntries(
            pistes
              .filter((p) => p.id in commande.pistes)
              .map((p) => [p.id, commande.pistes[p.id] ?? 0]),
          ),
          formats: commande.formats,
        });
  const panier = FRONT === 'proto' ? panierProto : panierMaquette;
  // L'accueil et l'écran Compte n'ont pas d'en-tête en haut de la grille :
  // l'accueil pose le sien sur la photo du bandeau, Compte n'en a pas
  const sansEntete = ecran === 'accueil' || ecran === 'compte';
  const enteteProto = FRONT === 'proto' && ECRANS_ENTETE_PROTO.includes(ecran);

  return (
    // Les réglages proto (« À faire », « Mes modifications ») : partagés par
    // l'en-tête proto et les écrans proto ; sans effet sur la maquette
    <ReglagesProto>
      <div className={sansEntete ? 'app sans-entete' : 'app'}>
        <BandeauDemo onEnSavoirPlus={allerAPropos} />
        {/* VITE_FRONT=proto : l'en-tête du prototype sur les écrans déjà
          refaits en proto (voir ECRANS_ENTETE_PROTO ; l'accueil affiche le sien) */}
        {!sansEntete && enteteProto && (
          <HeaderProto
            panier={panier}
            onAccueil={() => aller('accueil')}
            etape={
              ETAPE_DE_LA_COMMANDE[ecran] ?? ETAPE_DU_PARCOURS[ecran] ?? null
            }
            {...(ecran in ETAPE_DE_LA_COMMANDE
              ? {
                  etapes: ETAPES_COMMANDE_PROTO,
                  libelleEtapes: 'Étapes de la commande',
                }
              : {})}
            onPanier={() => setPanierOuvert(true)}
            onCompte={() => ouvrirCompte()}
          />
        )}
        {!sansEntete && !enteteProto && (
          <Header panier={panier} onAccueil={() => aller('accueil')} />
        )}
        {/* VITE_FRONT=proto : l'interface du prototype, mêmes props */}
        {ecran === 'accueil' && FRONT === 'proto' && (
          <AccueilProto
            panier={panier}
            onAccueil={() => aller('accueil')}
            onCommencer={() => aller(dernierEcran)}
            onPanier={() => setPanierOuvert(true)}
            onCompte={() => ouvrirCompte()}
          />
        )}
        {ecran === 'accueil' && FRONT === 'maquette' && (
          <Accueil
            panier={panier}
            onAccueil={() => aller('accueil')}
            onCommencer={() => aller(dernierEcran)}
          />
        )}
        {/* VITE_FRONT=proto : l'interface du prototype, mêmes props et même
          logique */}
        {ecran === 'raconter' && FRONT === 'maquette' && (
          <Raconter
            text={text}
            onTextChange={setText}
            state={state}
            perime={perime}
            onAnalyser={() => void analyser()}
            onSuivant={() => aller('explorer')}
          />
        )}
        {ecran === 'raconter' && FRONT === 'proto' && (
          <RaconterProto
            text={text}
            onTextChange={setText}
            state={state}
            perime={perime}
            onAnalyser={() => void analyser()}
            onSuivant={() => aller('explorer')}
            onAccueil={() => aller('accueil')}
            onDistiller={distiller}
          />
        )}
        {ecran === 'distillation' && FRONT === 'proto' && (
          <DistillationProto
            state={state}
            souvenir={text}
            onReussite={() => aller('explorer')}
            onEchec={() => aller('raconter')}
          />
        )}
        {ecran === 'explorer' && FRONT === 'maquette' && (
          <Explorer
            images={images}
            selection={selection}
            onSelectionChange={setSelection}
            onRetour={() => aller('raconter')}
            onSuivant={() => aller('ressentir')}
          />
        )}
        {ecran === 'explorer' && FRONT === 'proto' && (
          <ExplorerProto
            images={images}
            selection={selection}
            onSelectionChange={setSelection}
            onRetour={() => aller('raconter')}
            onSuivant={() => aller('ressentir')}
          />
        )}
        {/* Ressentir et Projet : on n'y arrive qu'avec une analyse terminée
          (Suivant de Raconter) */}
        {ecran === 'ressentir' &&
          state.kind === 'done' &&
          FRONT === 'proto' && (
            <RessentirProto
              analysis={state.analysis}
              source={state.source}
              model={state.model}
              image={premiereImage}
              // Le souvenir de l'analyse affichée, pas le texte en cours
              souvenir={texteAnalyse ?? ''}
              onRetour={() => aller('explorer')}
              onSuivant={() => aller('projet')}
            />
          )}
        {ecran === 'ressentir' &&
          state.kind === 'done' &&
          FRONT === 'maquette' && (
            <Ressentir
              analysis={state.analysis}
              source={state.source}
              model={state.model}
              image={premiereImage}
              onRetour={() => aller('explorer')}
              onSuivant={() => aller('projet')}
            />
          )}
        {ecran === 'projet' && state.kind === 'done' && FRONT === 'proto' && (
          <ProjetProto
            analysis={state.analysis}
            source={state.source}
            model={state.model}
            reponses={projet}
            onReponsesChange={setProjet}
            image={premiereImage}
            question={questionProjet}
            onQuestionChange={setQuestionProjet}
            onRetour={() => aller('ressentir')}
            onSuivant={allerAuxPistes}
          />
        )}
        {ecran === 'projet' &&
          state.kind === 'done' &&
          FRONT === 'maquette' && (
            <Projet
              analysis={state.analysis}
              source={state.source}
              model={state.model}
              reponses={projet}
              onReponsesChange={setProjet}
              image={premiereImage}
              onRetour={() => aller('ressentir')}
              onSuivant={allerAuxPistes}
            />
          )}
        {ecran === 'pistes' && state.kind === 'done' && FRONT === 'proto' && (
          <PistesProto
            signature={state.analysis.signature.nom}
            pistes={pistes}
            simulees={simulees}
            commande={commande}
            onCommandeChange={setCommande}
            auPanier={auPanier}
            onAjouter={() => setAuPanier(nombreEchantillons(commande))}
            onRetour={() => aller('projet')}
            // « Commander mes échantillons » : vers « Votre sélection »
            onSuivant={() => aller('selection')}
          />
        )}
        {ecran === 'selection' &&
          state.kind === 'done' &&
          FRONT === 'proto' && (
            <SelectionProto
              pistes={pistes}
              commande={commande}
              onCommandeChange={setCommande}
              modeLivraison={livraison.mode}
              onRetour={() => aller('pistes')}
              // Au panier, puis « Identification »
              onContinuer={() => {
                setAuPanier(nombreEchantillons(commande));
                aller('identification');
              }}
            />
          )}
        {ecran === 'identification' &&
          state.kind === 'done' &&
          FRONT === 'proto' && (
            <IdentificationProto
              saisie={compte}
              onSaisieChange={setCompte}
              compteCree={compteCree}
              onCompteCree={setCompteCree}
              pistes={pistes}
              commande={commande}
              modeLivraison={livraison.mode}
              onRetour={() => aller('selection')}
              onContinuer={() => aller('livraisonProto')}
            />
          )}
        {ecran === 'livraisonProto' &&
          state.kind === 'done' &&
          FRONT === 'proto' && (
            <LivraisonProto
              pistes={pistes}
              commande={commande}
              compte={compte}
              choix={livraison}
              onChoixChange={setLivraison}
              adresse={adresseProto}
              onAdresseChange={setAdresseProto}
              onRetour={() => aller('identification')}
              onConfirmer={confirmer}
            />
          )}
        {ecran === 'pistes' &&
          state.kind === 'done' &&
          FRONT === 'maquette' && (
            <Pistes
              signature={state.analysis.signature.nom}
              pistes={pistes}
              simulees={simulees}
              commande={commande}
              onCommandeChange={setCommande}
              auPanier={auPanier}
              onAjouter={() => setAuPanier(nombreEchantillons(commande))}
              onRetour={() => aller('projet')}
              onSuivant={() => aller('compte')}
            />
          )}
        {ecran === 'compte' && state.kind === 'done' && (
          <Compte
            saisie={compte}
            onSaisieChange={setCompte}
            onRetour={() => aller('pistes')}
            onSuivant={() => aller('livraison')}
          />
        )}
        {ecran === 'livraison' && state.kind === 'done' && (
          <Livraison
            pistes={pistes}
            commande={commande}
            compte={compte}
            choix={livraison}
            onChoixChange={setLivraison}
            // En proto, le compte se saisit sur « Identification »
            onModifier={() =>
              aller(FRONT === 'proto' ? 'identification' : 'compte')
            }
            onRetour={() =>
              aller(FRONT === 'proto' ? 'identification' : 'compte')
            }
            onConfirmer={confirmer}
          />
        )}
        {/* Pas de retour possible : la commande est passée */}
        {ecran === 'confirmation' &&
          state.kind === 'done' &&
          confirmation !== null &&
          FRONT === 'proto' && (
            <ConfirmationProto
              signature={state.analysis.signature.nom}
              pistes={pistes}
              commande={commande}
              compte={compte}
              livraison={livraison}
              adresse={adresseProto}
              confirmation={confirmation}
              onSuivreCompte={() => ouvrirCompte('commandes')}
              onNouveauSouvenir={nouveauSouvenir}
            />
          )}
        {ecran === 'confirmation' &&
          state.kind === 'done' &&
          confirmation !== null &&
          FRONT === 'maquette' && (
            <Confirmation
              pistes={pistes}
              commande={commande}
              compte={compte}
              livraison={livraison}
              confirmation={confirmation}
            />
          )}
        {ecran === 'apropos' && (
          <APropos onRevenir={() => aller(avantAPropos)} />
        )}
        {/* Le panneau du panier : la même commande que la page Pistes ;
            « Commander » fait comme elle (au panier, puis Compte) */}
        {FRONT === 'proto' && (
          <PanierProto
            ouvert={panierOuvert}
            onFermer={() => setPanierOuvert(false)}
            pistes={pistes}
            commande={commande}
            onCommandeChange={setCommande}
            onCommander={() => aller('selection')}
          />
        )}
        {/* Le panneau « Mon compte » : la même saisie que l'écran
            Identification */}
        {FRONT === 'proto' && (
          <CompteProto
            ouvert={compteOuvert}
            onFermer={() => setCompteOuvert(false)}
            onglet={ongletCompte}
            onOngletChange={setOngletCompte}
            saisie={compte}
            onSaisieChange={setCompte}
            compteCree={compteCree}
            onCompteCree={setCompteCree}
            onDeconnecter={deconnecter}
            confirmation={confirmation}
            pistesCommandees={pistes.filter((p) => p.id in commande.pistes)}
            modeLivraison={livraison.mode}
            avis={avis}
            onAvisChange={setAvis}
            avisEnvoye={avisEnvoye}
            onEnvoyerAvis={() => setAvisEnvoye(true)}
            souvenir={
              state.kind === 'done' && texteAnalyse !== null
                ? {
                    signature: state.analysis.signature.nom,
                    texte: texteAnalyse,
                  }
                : null
            }
            adresse={adresseProto}
          />
        )}
      </div>
    </ReglagesProto>
  );
}
