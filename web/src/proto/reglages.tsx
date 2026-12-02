import { createContext, useContext, useState, type ReactNode } from 'react';

// Les réglages du front proto (VITE_FRONT=proto), partagés par l'en-tête,
// qui porte leurs interrupteurs, et les écrans. Chacun est mémorisé dans le
// navigateur (localStorage) :
// - modifications (« Mes modifications », désactivé par défaut) : désactivé,
//   les écrans sont ceux du prototype ; activé, les MODIFICATIONS ci-dessous
//   s'appliquent ;
// - aFaire (« À faire », activé par défaut) : les contours <AFaire> autour
//   de ce qui reste à faire.

// Les modifications apportées au prototype, dans l'ordre où elles ont été
// faites. Pour en ajouter une : une ligne ici, puis un test sur
// `modifications` (useReglagesProto) dans l'écran concerné
export const MODIFICATIONS = [
  'Le bouton « Analyser mon souvenir » sur l’écran Raconter, qui lance l’analyse comme dans la maquette',
  'Une image de fond sur l’écran Explorer\u00A0: une forêt des images proposées, sinon une texture neutre',
];

const CLE_MODIFICATIONS = 'scent-journey.mes-modifications';
const CLE_A_FAIRE = 'scent-journey.a-faire';

function lire(cle: string, parDefaut: boolean): boolean {
  try {
    const valeur = localStorage.getItem(cle);
    return valeur === null ? parDefaut : valeur === 'oui';
  } catch {
    // Stockage indisponible (navigation privée stricte) : valeur par défaut
    return parDefaut;
  }
}

function useReglageMemorise(
  cle: string,
  parDefaut: boolean,
): [boolean, (valeur: boolean) => void] {
  const [valeur, setValeur] = useState(() => lire(cle, parDefaut));

  function changer(nouvelle: boolean) {
    setValeur(nouvelle);
    try {
      localStorage.setItem(cle, nouvelle ? 'oui' : 'non');
    } catch {
      // Stockage indisponible : le choix vaut jusqu'au rechargement
    }
  }

  return [valeur, changer];
}

type Reglages = {
  modifications: boolean;
  setModifications: (valeur: boolean) => void;
  aFaire: boolean;
  setAFaire: (valeur: boolean) => void;
};

// Sans fournisseur : les valeurs par défaut, non modifiables
const ReglagesContexte = createContext<Reglages>({
  modifications: false,
  setModifications: () => {},
  aFaire: true,
  setAFaire: () => {},
});

export function ReglagesProto({ children }: { children: ReactNode }) {
  const [modifications, setModifications] = useReglageMemorise(
    CLE_MODIFICATIONS,
    false,
  );
  const [aFaire, setAFaire] = useReglageMemorise(CLE_A_FAIRE, true);
  return (
    <ReglagesContexte.Provider
      value={{ modifications, setModifications, aFaire, setAFaire }}
    >
      {children}
    </ReglagesContexte.Provider>
  );
}

export function useReglagesProto(): Reglages {
  return useContext(ReglagesContexte);
}
