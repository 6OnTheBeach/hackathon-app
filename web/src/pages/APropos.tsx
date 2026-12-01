// Écran « À propos » : ce qui est réel et ce qui est simulé dans la démo.
// Hors du parcours, on y arrive par « En savoir plus » du bandeau de
// démonstration ; onRevenir ramène à l'écran d'où l'on vient

const DEPOT = 'https://github.com/6OnTheBeach/hackathon-app';

export function APropos({ onRevenir }: { onRevenir: () => void }) {
  return (
    <div className="apropos">
      <div className="apropos-contenu">
        <div className="titre">
          <h1>À propos de cette démonstration</h1>
          <p>Ce que vous voyez, et d’où cela vient.</p>
        </div>

        <dl className="apropos-lignes">
          <div>
            <dt>Ce qui est réel</dt>
            <dd>
              Le parcours, l’API et la base de données. L’analyse vient du vrai
              service d’IA de l’équipe Data.
            </dd>
          </div>
          <div>
            <dt>Ce qui est simulé</dt>
            <dd>
              Les analyses des souvenirs de démo, calculées à l’avance, ainsi
              que les pistes de parfum, le compte et la commande&nbsp;: rien
              n’est enregistré ni envoyé.
            </dd>
          </div>
          <div>
            <dt>Pourquoi</dt>
            <dd>
              Aucun hébergement gratuit ne fait tourner un modèle d’IA assez
              vite pour une démo&nbsp;: les réponses sont donc pré-calculées par
              le même service.
            </dd>
          </div>
        </dl>

        <p>
          <a href={DEPOT} target="_blank" rel="noopener noreferrer">
            Le code source sur GitHub
          </a>
        </p>
      </div>

      <div className="barre">
        <button type="button" className="bouton secondaire" onClick={onRevenir}>
          ← Revenir
        </button>
      </div>
    </div>
  );
}
