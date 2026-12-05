# 0008. Servir en production des réponses de l'IA calculées à l'avance

- Statut : acceptée
- Date : 2026-11-30
- Décideurs : Amaury, Emma, Quentin

## Contexte

- Le parcours repose sur l'analyse d'un souvenir par le service de la Data/IA : un RAG avec Ollama et le modèle ministral-3:8b.
- Le 8B est le plus fiable, mais il ne tient pas entièrement dans la carte graphique d'un portable : 43 % du calcul part sur le processeur, et une analyse dépasse 120 s. Le 3B est rapide, mais son JSON est moins fiable (boucles, erreurs 502).
- La production tourne à 0 €, sur le plan gratuit de Render : 0,1 CPU, 512 Mo, aucune carte graphique ([ADR 0007](0007-deploiement.md)). Aucun hébergeur gratuit n'en fournit.
- Le lien public doit répondre sans nos machines jusqu'au 31/12.
- L'application choisit déjà son fournisseur d'IA par une variable, `AI_PROVIDER` : `mock` ou `data`.

## Options

1. **Des réponses calculées à l'avance** (`AI_PROVIDER=cache`) : le meilleur modèle, sans contrainte de temps, des réponses instantanées, 0 €. Mais seuls les souvenirs calculés à l'avance peuvent être analysés.
2. **Le service Data/IA en direct** (`AI_PROVIDER=data`), sur l'une de nos machines exposée par un tunnel : la vraie IA, et n'importe quel souvenir. Mais une machine à garder allumée jusqu'au 31/12, 20 à 120 s par analyse, et une dépendance au réseau.
3. **L'API payante d'un modèle commercial** : rapide, n'importe quel souvenir. Mais une carte bancaire, des données envoyées à un tiers, et le RAG et le prompt des Data/IA à reprendre.
4. **Le mode simulé** (`AI_PROVIDER=mock`) : 4 scénarios écrits par nous. Ce n'est pas l'IA des Data/IA, et il ne montre rien de leur travail.

## Décision

Nous choisissons l'option 1, parce que c'est la seule à 0 € qui montre la vraie IA des Data/IA, avec leur meilleur modèle, sans dépendre d'une machine allumée.

- **Génération** : les Data/IA calculent les réponses de 15 souvenirs sur leur machine, avec ministral-3:8b, à l'aide du script que je leur ai donné ([ad7f45a](https://github.com/danelquentin04/rag-g24/commit/ad7f45a)). Les réponses vont dans `api/src/modules/ai/cache/cache-ia.json`, et les photos dans `web/public/photos-cache/` (137 fichiers, 12 Mo). Les deux sont livrés dans le dépôt et dans l'image.
- **Correspondance** : un souvenir est retrouvé par une empreinte SHA-256 de trois éléments : le texte normalisé (espaces, minuscules, Unicode, apostrophes), le modèle et la version du prompt. Une réponse produite par un autre modèle ou un autre prompt ne correspond pas.
- **Contrôle au démarrage** : l'API valide chaque réponse comme une vraie réponse de l'IA, vérifie que chaque photo déclarée correspond à une image de la réponse, et refuse les souvenirs en double. Si le fichier est absent, illisible ou invalide, elle refuse de démarrer, avec un message clair.
- **Souvenir hors cache** : réponse 422, avec des suggestions. La route `GET /souvenirs-demo` donne la liste des souvenirs proposés, et l'écran signale le mode cache.
- **Contrat d'abord** : le mode cache est décrit dans `openapi.yaml` ([#67](https://github.com/6OnTheBeach/hackathon-app/pull/67)), puis codé ([#68](https://github.com/6OnTheBeach/hackathon-app/pull/68)).

## Conséquences

- **Positives** :
  - les réponses du meilleur modèle, affichées instantanément ;
  - aucune machine à garder allumée, 0 € ;
  - les réponses du cache ont le même format que les vraies, et sont validées de la même façon ;
  - revenir à l'IA en direct ne demande que `AI_PROVIDER=data` et une machine avec carte graphique.
- **Négatives, à accepter** :
  - pas de souvenir libre : seuls les 15 souvenirs du cache sont analysés, et la dictée vocale ne peut pas servir ;
  - le contenu dépend de la génération faite par la Data/IA. Le 01/12 au matin, 9 profils sur 15 étaient vides et aucun souvenir n'avait de pistes ; le cache a été régénéré l'après-midi même ([#85](https://github.com/6OnTheBeach/hackathon-app/pull/85)). Aujourd'hui, 14 profils sont remplis, et 12 souvenirs ont leurs 3 pistes ;
  - pour changer le cache, il faut que la Data/IA le régénère, puis une pull request et un déploiement ;
  - les photos pèsent 12 Mo dans le dépôt, et comptent dans la bande passante de Render.
- **À revoir si** :
  - une machine avec carte graphique ou une API payante devient disponible ;
  - le modèle ou le prompt change : l'empreinte ne correspond plus, et le cache doit être régénéré ;
  - la démo doit analyser d'autres souvenirs que les 15 du cache.
