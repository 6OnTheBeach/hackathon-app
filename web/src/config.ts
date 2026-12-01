// Le seul fichier du front qui lit les variables d'environnement. Vite les
// fixe à la compilation (npm run dev ou npm run build) : en changer demande de
// relancer npm run dev, ou de reconstruire l'image web de docker compose

// L'interface des écrans Accueil, Raconter, Explorer et Ressentir : « maquette » (la maquette Figma, par
// défaut) ou « proto » (le prototype docs/prototype/scent-journey-proto.html)
export type Front = 'maquette' | 'proto';

const FRONTS: Front[] = ['maquette', 'proto'];

function lireFront(valeur: string | undefined): Front {
  if (valeur === undefined || valeur === '') return 'maquette';
  const front = FRONTS.find((f) => f === valeur);
  if (front) return front;
  console.warn(
    `VITE_FRONT=${valeur} inconnu (attendu : ${FRONTS.join(' ou ')}) : front « maquette »`,
  );
  return 'maquette';
}

export const FRONT: Front = lireFront(import.meta.env.VITE_FRONT);
