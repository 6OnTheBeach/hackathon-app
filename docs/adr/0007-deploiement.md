# 0007. Déployer sur Render et Neon

- Statut : acceptée
- Date : 2026-11-30
- Décideurs : Amaury

## Contexte

Le jury doit pouvoir ouvrir un lien public qui fonctionne sans nos machines ni notre réseau, et qui répond sans intervention jusqu'au 31/12. La décision est prise le 30/11, trois jours avant la démo.

- **Coût** : 0 €, contrainte du cours. Sans carte bancaire si possible.
- **Conteneur** : `api/Dockerfile`, multi-étapes, construit l'API et le front dans une seule image, exécutée avec l'utilisateur `node`.
- **API** : Express sur Node 24. Elle applique les migrations Drizzle à son démarrage. Mémoire mesurée le 30/11 en mode simulé, sous une limite de 512 Mo : 33 Mo stables après plusieurs parcours.
- **Données** : PostgreSQL, pour les parcours et les souvenirs envoyés. Données de démo, sans données personnelles réelles.
- **Front** : fichiers statiques construits par Vite (`VITE_FRONT=proto` au build).
- **Secrets** : `DATABASE_URL` et la clé du service Data/IA, jamais dans le dépôt ni dans l'image.
- **IA** : le modèle des Data/IA (ministral-3:8b) demande une carte graphique et dépasse 120 s sur un portable. Aucun hébergeur gratuit ne fournit de carte graphique.

## Critères

Écrits le 30/11, avant de comparer les offres.

- **Éliminatoires** (un seul « non » écarte l'offre) : 0 € ; Dockerfile accepté ; aucune expiration avant le 31/12 ; au moins 512 Mo de mémoire ; secrets saisis dans la console, hors du dépôt.
- **Pondérés** (note de 0 à 2, multipliée par le poids, score maximal 22) :
  - temps de réveil après une mise en veille : ×3 ;
  - effort jusqu'au premier déploiement : ×3 ;
  - déploiement automatique et retour arrière : ×2 ;
  - sans carte bancaire : ×1 ;
  - région dans l'Union européenne : ×1 ;
  - réversibilité (coût d'un changement d'hébergeur) : ×1.

## Options

Offres relevées le 30/11/2026, sources à la fin de cette section.

**API**

1. **Render, service web gratuit** : 18/22. 750 h par mois (décembre en compte 744), 512 Mo, Dockerfile accepté. Veille après 15 min sans visite, réveil en environ 1 min. Déploiement automatique et retour arrière depuis la console.
2. **Koyeb, instance gratuite** : 18/22, mais carte bancaire exigée.
3. **Railway, plan gratuit** : 12/22. Essai de 30 jours à basculer à la main avant m3, crédit de 1 $ par mois, région imposée.

Écartés : Fly.io (plus d'offre gratuite), Google Cloud Run (carte exigée, 8/22).

**Base**

1. **Neon, plan gratuit** : 22/22. Aucune expiration, sans carte, Francfort. Veille après 5 min, réveil en quelques centaines de millisecondes. Quota de 100 CU-h par mois.
2. **Supabase, plan gratuit** : 19/22. Mise en pause après une semaine d'inactivité, relance à la main.
3. **Render Postgres gratuit** : éliminé. La base expire 30 jours après sa création : créée le 01/12, elle tomberait le 31/12.

Écarté : Koyeb Postgres (5 h d'activité par mois).

**Front**

1. **Servi par l'API**, dans le même conteneur Render.
2. **Site statique séparé** : Cloudflare Pages (22/22) ou Render Static Site (19/22). Pas de mise en veille, mais un second service à déployer et un front sur une autre adresse que l'API.

**IA**

Comparée dans l'[ADR 0008](0008-cache-ia.md) : réponses pré-calculées livrées dans l'image, service Data/IA en direct, API payante, mode simulé.

**Sources** (relevées le 30/11/2026) :

- Render : [Free](https://render.com/docs/free), [Deploys](https://render.com/docs/deploys), [Rollbacks](https://render.com/docs/rollbacks), [Pricing](https://render.com/pricing)
- Neon : [Pricing](https://neon.com/pricing), [Free plan](https://neon.com/faqs/free-plan-limits-and-quotas), [Regions](https://neon.com/docs/introduction/regions)
- Railway : [Free plan](https://docs.railway.com/pricing/free-plan), [Trial](https://docs.railway.com/pricing/free-trial)
- Koyeb : [Pricing FAQ](https://www.koyeb.com/docs/faqs/pricing)
- Supabase : [Pricing](https://supabase.com/pricing), [Project pausing](https://supabase.com/docs/guides/platform/free-project-pausing)
- Cloudflare Pages : [Limits](https://developers.cloudflare.com/pages/platform/limits)
- Fly.io : [Free trial](https://fly.io/docs/about/free-trial/)

## Décision

- **API et front** : un seul service web Render, compute plan `free` (0,1 CPU, 512 Mo), région Francfort, construit depuis `api/Dockerfile`. L'API sert aussi les pages du front : une seule adresse, rien à autoriser côté navigateur, un seul déploiement. Je renonce au site statique séparé, pourtant mieux noté, pour n'avoir qu'un service à maintenir.
- **Base** : Neon, plan gratuit, région Francfort (aws-eu-central-1).
- **IA** : `AI_PROVIDER=cache`. 15 souvenirs pré-calculés par la Data/IA avec ministral-3:8b, et leurs photos, livrés dans l'image ([ADR 0008](0008-cache-ia.md)).
- **Raison** : c'est la seule combinaison qui passe tous les critères éliminatoires jusqu'au 31/12, sans carte bancaire, avec un premier déploiement fait dans la journée du 30/11 ([#63](https://github.com/6OnTheBeach/hackathon-app/pull/63)).

## Stratégie de déploiement

- **Déclenchement** : chaque fusion dans `main` déclenche la construction de l'image par Render et son déploiement, seulement si la CI est verte (lint, format, build, tests de l'API). Réglages Render « Branch : main » et « Auto-Deploy : After CI Checks Pass ». Une fusion dans `develop` ne touche pas la production.
- **Secrets** : variables saisies dans la console Render : `DATABASE_URL`, `AI_PROVIDER`, `VITE_FRONT`, `DATA_AI_URL`, `DATA_AI_KEY`. Seul le tech-lead y accède : compte Render personnel (plan Hobby) et projet Neon à son nom. Le `.dockerignore` exclut tous les `.env`. Vérifié le 30/11 sur l'image déployée : aucun `.env`, aucune chaîne de connexion, ni dans l'image ni dans le front public.
- **Base** : migrations Drizzle générées, relues, commitées, puis appliquées au démarrage de l'API ([ADR 0005](0005-acces-aux-donnees.md)). C'est ainsi que la base Neon a été créée, sans intervention à la main.
- **IA** : le cache de l'[ADR 0008](0008-cache-ia.md). Sa limite : seuls 15 souvenirs sont analysés. L'API refuse de démarrer si le fichier du cache manque. Un souvenir absent du cache reçoit une réponse claire, avec des suggestions, et l'écran signale le mode cache. Passer à l'IA en direct demande seulement `AI_PROVIDER=data` et une adresse `DATA_AI_URL` vers une machine avec carte graphique.
- **Vérification et retour arrière** : après chaque déploiement, je vérifie que :
  - `/api/health` répond 200 ;
  - un souvenir du cache va jusqu'aux pistes ;
  - un souvenir hors cache affiche le message et les suggestions ;
  - l'indicateur de cache est visible.

  Si une vérification échoue, je reviens à un déploiement précédent depuis la console Render (en gratuit, seuls les derniers déploiements sont proposés, relevé du 30/11 ; procédure non testée), ou j'annule la PR fautive sur `main`, ce qui redéploie la version précédente après la CI.

## Conséquences

- **Positives** :
  - 0 €, sans carte bancaire ;
  - une seule adresse pour l'API et le front ;
  - la production correspond toujours à `main`, testée par la CI ;
  - changer d'hébergeur coûte peu : Dockerfile standard, configuration par variables d'environnement, PostgreSQL standard (`pg_dump`).
- **Négatives, à accepter** :
  - pas d'IA en direct : seuls les 15 souvenirs du cache sont analysés ;
  - après 15 min sans visite, la première visite attend environ une minute, et le front dort avec l'API ;
  - l'image déployée est construite par Render, ce n'est pas celle que la CI a construite ;
  - pas de disque persistant sur le plan gratuit, sans effet ici : les données sont dans Neon, et le cache est livré dans l'image ;
  - expiration : aucune avant le 31/12, c'est pour cela que la base gratuite de Render a été écartée ;
  - bande passante limitée à 5 Go par mois : sans carte enregistrée, un dépassement suspend le service. 317 Mo consommés au 02/12 ; relevé chaque semaine jusqu'au 31/12 ;
  - quota Neon de 100 CU-h par mois : au-delà, la base est suspendue jusqu'au mois suivant ;
  - retour arrière jamais essayé ;
  - `DATA_AI_URL` et `DATA_AI_KEY` restent saisies alors que le mode cache ne s'en sert pas.
- **À revoir si** :
  - l'IA doit répondre en direct : machine avec carte graphique ou API payante, dans un nouvel ADR qui remplacera l'[ADR 0008](0008-cache-ia.md) ;
  - la bande passante dépasse 4 Go dans le mois, ou Render ou Neon changent leur offre gratuite ;
  - l'application reçoit de vraies données de clients ;
  - le service doit rester disponible après le 31/12, sans mise en veille.
