// L'ambiance sonore du front proto, d'après la section « SON » de
// docs/prototype/scent-journey-proto.html : une nappe générée avec l'API Web
// Audio (des oscillateurs doublés et désaccordés, un filtre passe-bas qui
// ondule lentement, un écho), sans fichier audio. Fondu de 2 s à l'activation
// et à l'arrêt.
// Une seule nappe pour toute l'application : elle continue d'un écran à
// l'autre, même quand l'en-tête qui porte le bouton est recréé

type Nappe = { contexte: AudioContext; volume: GainNode; active: boolean };

let nappe: Nappe | null = null;

// Le volume de la nappe active, et la durée des fondus (en secondes)
const VOLUME = 0.08;
const FONDU = 2;

// Les notes de la nappe (Hz) : la, mi, la, do dièse, mi, la
const NOTES = [110, 164.81, 220, 277.18, 329.63, 440];

function creerNappe(): Nappe {
  if (typeof AudioContext === 'undefined') {
    throw new Error('API Web Audio indisponible');
  }
  const contexte = new AudioContext();
  const volume = contexte.createGain();
  const filtre = contexte.createBiquadFilter();
  const echo = contexte.createDelay();
  const retour = contexte.createGain();

  filtre.type = 'lowpass';
  filtre.frequency.value = 650;
  volume.gain.value = 0;
  echo.delayTime.value = 0.45;
  retour.gain.value = 0.35;

  filtre.connect(volume);
  filtre.connect(echo);
  echo.connect(retour);
  retour.connect(echo);
  echo.connect(volume);
  volume.connect(contexte.destination);

  // Chaque note : deux oscillateurs désaccordés de ±5 cents, plus doux
  // à mesure que la note monte
  NOTES.forEach((frequence, i) => {
    for (const desaccord of [-5, 5]) {
      const oscillateur = contexte.createOscillator();
      const gain = contexte.createGain();
      oscillateur.type = i % 2 ? 'triangle' : 'sine';
      oscillateur.frequency.value = frequence;
      oscillateur.detune.value = desaccord;
      gain.gain.value = 0.1 / (i + 1);
      oscillateur.connect(gain);
      gain.connect(filtre);
      oscillateur.start();
    }
  });

  // Le filtre ondule très lentement (une période de 25 s) : la nappe respire
  const lfo = contexte.createOscillator();
  const amplitude = contexte.createGain();
  lfo.frequency.value = 0.04;
  amplitude.gain.value = 280;
  lfo.connect(amplitude);
  amplitude.connect(filtre.frequency);
  lfo.start();

  return { contexte, volume, active: false };
}

export function ambianceActive(): boolean {
  return nappe?.active ?? false;
}

// Active ou arrête la nappe, avec un fondu ; renvoie le nouvel état.
// Lève une erreur si le navigateur ne peut pas jouer de son
export async function basculerAmbiance(): Promise<boolean> {
  if (!nappe) nappe = creerNappe();
  const { contexte, volume } = nappe;
  // Un contexte créé avant un geste de l'utilisateur démarre suspendu
  if (contexte.state === 'suspended') await contexte.resume();
  nappe.active = !nappe.active;
  const maintenant = contexte.currentTime;
  volume.gain.cancelScheduledValues(maintenant);
  // Le fondu part du volume actuel, même au milieu d'un autre fondu
  volume.gain.setValueAtTime(volume.gain.value, maintenant);
  volume.gain.linearRampToValueAtTime(
    nappe.active ? VOLUME : 0,
    maintenant + FONDU,
  );
  return nappe.active;
}
