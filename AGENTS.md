# AGENTS.md

Givaudan Scent Journey : le client raconte un souvenir, l'IA en tire une
compréhension, une signature olfactive, une roue des familles et un profil
(tête, cœur, fond). Mise en place : `README.md`.

## Lancer

Toutes les commandes se lancent dans le dev container (`.devcontainer/`).

- `npm ci` : installer les dépendances (workspaces `api/` et `web/`).
- `test -f api/.env || cp api/.env.example api/.env` : la configuration de
  l'API (fait par le `postCreateCommand` du dev container).
- `pg_isready -h db -U app -d app` doit répondre `accepting connections` :
  la base est le service `db` de `compose.yaml`.
- `npm run dev` : l'API sur http://localhost:3000/api et le front sur
  http://localhost:5173 (qui relaie `/api` vers l'API).
- `curl localhost:3000/api/health` doit répondre `{"status":"ok",…}`.
- L'IA : `AI_PROVIDER=mock` (défaut, réponse fixe, sans service externe),
  `AI_PROVIDER=data` (service FastAPI de Data/IA à `DATA_AI_URL`, lancé sur
  l'hôte avec `uvicorn api:app --host 0.0.0.0 --port 8000`) ou
  `AI_PROVIDER=cache` (réponses pré-calculées de
  `api/src/modules/ai/cache/cache-ia.json`, sans service externe ; l'API
  refuse de démarrer sans ce fichier). Dans `api/.env`
  pour `npm run dev`, dans l'environnement du shell pour `docker compose up`.
- Le front : `VITE_FRONT=maquette` (défaut) ou `VITE_FRONT=proto` (les écrans
  Accueil, Raconter, Explorer, Ressentir, Projet, Pistes, « Votre
  sélection », Identification et Livraison, et le panneau du panier, prennent l'interface de `docs/prototype/scent-journey-proto.html`,
  avec l'en-tête du prototype et ses interrupteurs « À faire » et « Mes
  modifications » ; ce qui reste à faire s'entoure de
  `<AFaire raison="…">`, de `web/src/proto/AFaire.tsx` ; sans « Mes
  modifications », « Voir mon univers » passe par l'écran Distillation
  pendant l'analyse). Lue par Vite à la compilation :
  dans `web/.env` pour `npm run dev` (à relancer), dans l'environnement du
  shell pour `docker compose up --build`. `web/src/config.ts` est le seul
  fichier du front à lire `import.meta.env`.
- `npm run db:generate -w api` : génère une migration depuis
  `api/src/db/schema.ts`.
- Avant de dire « fini » : `npm run lint`, `npm run format:check` et
  `npm run build`. Ce sont les contrôles de la CI `qualite`
  (`.github/workflows/ci.yml`).
- `docker compose up` (hors du dev container, depuis l'hôte) : toute la stack,
  front sur http://localhost:8080 et API sur http://localhost:3001/api.

## Règles

- Les scripts SQL de `db/init/` ne sont joués qu'au premier démarrage de la
  base : les modifier ne change pas une base existante.
- Une branche `feature/…` par ticket, créée depuis le ticket, à partir de
  `develop`. La pull request vise `develop`.
- Le contrat de l'API est `openapi.yaml` : décris une route dans ce fichier avant de la coder, n'invente pas de route qui n'y figure pas.
- API : `src/app.ts` crée l'application, `src/server.ts` la démarre,
  `src/config.ts` est le seul à lire `process.env`.
- Un dossier par domaine, `api/src/modules/<domaine>/` :
  `<domaine>.routes.ts` ne fait que du HTTP (paramètres, codes de statut) ;
  `<domaine>.service.ts` porte la logique et l'accès à la base. Une route
  n'accède jamais directement à la base.
- Les paramètres et le corps des requêtes se valident avec un schéma zod,
  dans `<domaine>.schemas.ts` (ADR 0006) ; la route renvoie une 400 avec
  le message de la première erreur, au format `Error` d'`openapi.yaml`.
- Modules actuels : `health/`, `journeys/` (parcours et souvenirs),
  `souvenirs-demo/` (souvenirs à proposer au client),
  `ai/` (`analyze(text)` : choisit le fournisseur selon `AI_PROVIDER`, puis
  valide la réponse avec les schémas zod de `ai.validate.ts`, dont sont
  déduits les types d'`ai.types.ts`). Une défaillance de l'IA
  est une `AiError`, traduite en 502 par la route, sans planter l'API.
- L'IA est lente (20 s et plus, délai maximum de 120 s) : ne pas appeler
  `analyze` dans une boucle ni dans une route qui doit répondre vite.
- Les erreurs imprévues remontent au middleware central
  (`src/middlewares/error-handler.ts`), au format `Error` d'`openapi.yaml`.
- Le schéma de la base est dans `api/src/db/schema.ts` (Drizzle) ; on le
  change par une migration générée (`npm run db:generate -w api`), relue et
  commitée, appliquée au démarrage de l'API. `db/init/` ne fait qu'activer
  pgvector. Si `develop` a reçu une migration entre-temps, régénère la tienne
  par-dessus : le migrateur ignore une migration plus ancienne que la
  dernière appliquée (ADR 0005).
- CSS du front : pas de tailles en pixels fixes pour la mise en page ; des unités relatives (rem, %, fr, vw) et les variables de proto.css.

## Décisions

- Lis `docs/adr/` avant d'ajouter une dépendance ou de changer de composant.
- Ne contredis pas un ADR au statut « acceptée ».
- S'il faut en changer, propose un nouvel ADR à partir de
  `docs/templates/0000-modele.md`, au statut « proposée », puis arrête-toi.

## À ne pas faire

- Passer `--no-verify` à `git commit`, ou ajouter `eslint-disable`, pour
  faire passer un contrôle.
- Lancer `npm install` hors du dev container : `package-lock.json` doit
  rester valable sous Linux.
- Écrire une clé ou un mot de passe dans le code : les secrets vont dans
  `.env`, ignoré par git.
