import type { Message } from '../api.ts';

// D'où vient la réponse affichée, d'après les champs source et model de
// l'API : le nom du modèle vient toujours de l'API
function texteSource(source: Message['source'], model: string): string {
  switch (source) {
    case 'cache':
      return `Réponse pré-calculée · modèle ${model}`;
    case 'direct':
      return `Générée en direct · modèle ${model}`;
    case 'mock':
      return 'Réponse simulée (mode développement)';
  }
}

export function MentionSource({
  source,
  model,
}: {
  source: Message['source'];
  model: string;
}) {
  return <span className="mention-source">{texteSource(source, model)}</span>;
}
