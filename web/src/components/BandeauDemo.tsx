import { useId, useState } from 'react';

// Le bandeau de démonstration, au-dessus de tous les écrans : il dit que
// certaines réponses de l'IA sont pré-calculées. L'icône (i) ouvre une
// infobulle au survol et au focus (souris, clavier et toucher) ; Échap la
// ferme jusqu'au prochain survol ou focus.
// onEnSavoirPlus : mène à l'écran « À propos »
export function BandeauDemo({
  onEnSavoirPlus,
}: {
  onEnSavoirPlus: () => void;
}) {
  const idInfobulle = useId();
  const [masquee, setMasquee] = useState(false);

  return (
    <div className="bandeau-demo info-demo" role="note">
      <span
        className={masquee ? 'info-bulle-ancre masquee' : 'info-bulle-ancre'}
        onMouseEnter={() => setMasquee(false)}
      >
        <button
          type="button"
          className="info-icone"
          aria-label="Pourquoi pré-calculées ?"
          aria-describedby={idInfobulle}
          onFocus={() => setMasquee(false)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setMasquee(true);
          }}
        >
          i
        </button>
        <span id={idInfobulle} role="tooltip" className="info-bulle">
          Les analyses des souvenirs de démo ont été calculées à l’avance par le
          service d’IA de l’équipe Data, puis enregistrées&nbsp;: la démo répond
          vite, sans dépendre d’un serveur d’IA.
        </span>
      </span>
      <p>
        Version de démonstration&nbsp;: certaines réponses de l’IA sont
        pré-calculées. En production, elles seraient générées en direct.{' '}
        <button type="button" className="lien" onClick={onEnSavoirPlus}>
          En savoir plus
        </button>
      </p>
    </div>
  );
}

// L'icône (i) seule, décorative : pour les messages au style du bandeau
export function IconeInfo() {
  return (
    <span className="info-icone" aria-hidden="true">
      i
    </span>
  );
}
