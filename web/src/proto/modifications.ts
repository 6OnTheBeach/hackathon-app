import { useState } from 'react';

// « Mes modifications » (front proto seulement) : désactivé, l'écran est
// celui du prototype ; activé, les modifications ci-dessous s'appliquent.
// Le choix est mémorisé dans le navigateur (localStorage)

// Les modifications apportées au prototype, dans l'ordre où elles ont été
// faites. Pour en ajouter une : une ligne ici, puis un test sur
// `actives` dans l'écran concerné
export const MODIFICATIONS = [
  'Le bouton « Analyser mon souvenir » sur l’écran Raconter, qui lance l’analyse comme dans la maquette',
];

const CLE = 'scent-journey.mes-modifications';

function lire(): boolean {
  try {
    return localStorage.getItem(CLE) === 'oui';
  } catch {
    // Stockage indisponible (navigation privée stricte) : désactivé
    return false;
  }
}

export function useMesModifications(): [boolean, (actives: boolean) => void] {
  const [actives, setActives] = useState(lire);

  function changer(valeur: boolean) {
    setActives(valeur);
    try {
      localStorage.setItem(CLE, valeur ? 'oui' : 'non');
    } catch {
      // Stockage indisponible : le choix vaut jusqu'au rechargement
    }
  }

  return [actives, changer];
}
