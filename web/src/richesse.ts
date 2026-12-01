import type { Analysis } from './api.ts';

// La richesse du souvenir, sur les écrans Raconter (maquette et proto).
// Calcul local, pas une sortie de l'IA : la part des cinq champs de la
// compréhension qui sont remplis (elements compte à partir de 2 éléments)
export function richesse(c: Analysis['comprehension']): {
  champs: boolean[];
  remplis: number;
  pourcentage: number;
} {
  const champs = [
    c.lieu.trim() !== '',
    c.moment.trim() !== '',
    c.meteo.trim() !== '',
    c.emotion.trim() !== '',
    c.elements.length >= 2,
  ];
  const remplis = champs.filter(Boolean).length;
  const pourcentage = Math.round((remplis / champs.length) * 100);
  return { champs, remplis, pourcentage };
}
