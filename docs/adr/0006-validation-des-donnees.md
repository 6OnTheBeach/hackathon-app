# 0006. Valider les entrées de l'API et la réponse de l'IA avec zod

- Statut : acceptée
- Date : 2026-11-29
- Décideurs : Amaury (CTO / tech-lead)

## Contexte

L'API est écrite avec Express (voir [0004](0004-framework-api.md)), qui
n'apporte aucune validation des entrées. Deux sortes de données sont
aujourd'hui vérifiées à la main :

- le corps et les paramètres des requêtes : `journeys.routes.ts` teste
  l'identifiant avec une expression régulière, puis le champ `text` (texte,
  nettoyé, de 1 à 5 000 caractères), avec un message en français pour
  chaque cas ;
- la réponse du service Data/IA (champ `answer`) : `ai.validate.ts` fait
  près de 200 lignes. Il doit rester strict sur `comprehension`, `signature`
  et `roue`, mais tolérer les écarts des petits modèles : `elements` en
  texte au lieu d'une liste, ou en liste d'objets ; `profil` mal formé, à
  ignorer ; listes et `brief` absents, à remplacer par des valeurs vides.

Les types TypeScript de cette réponse sont écrits à part, dans
`ai.types.ts`, et doivent être tenus à jour avec le code de validation.
Le contrat de l'API est écrit à la main dans `openapi.yaml`, avant le code
(voir [0003](0003-contrat-api.md)) ; il décrit la forme des requêtes et de
l'analyse renvoyée au front.
De nouvelles routes arrivent cette semaine (compte, commande), avec des
corps de requête plus riches. Les écrire avec le même code à la main
multiplierait les vérifications et les messages à maintenir.

## Options

1. Garder la validation à la main : aucune dépendance, et un contrôle total
   du comportement et des messages. Mais chaque champ demande quelques
   lignes de code, les types sont écrits deux fois (validation et
   `ai.types.ts`), et le coût grandit avec chaque nouvelle route.
2. zod (v4, 4.6 à ce jour) : schémas écrits en TypeScript, dont on déduit
   les types (`z.infer`). Les transformations sont prévues par la
   bibliothèque (`z.preprocess`, `.transform`, `.default`, `.catch`), ce qui
   couvre la tolérance de la réponse IA. Chaque erreur porte le chemin du
   champ (`issue.path`), et un message peut être fixé par règle ; des
   messages génériques en français existent aussi (`z.locales.fr`). La
   bibliothèque de validation la plus utilisée en TypeScript, sans
   dépendance. Un schéma de plus à écrire à côté d'`openapi.yaml`, et des
   exemples en ligne encore souvent écrits pour la v3, dont l'API diffère.
3. ajv (v8, 8.20 à ce jour), qui valide des données avec un JSON Schema.
   Retenue comme alternative parce que c'est la seule option proche de notre
   contrat : `openapi.yaml` (OpenAPI 3.1) décrit ses schémas en JSON Schema
   2020-12, qu'ajv sait lire. Les schémas `Analysis` ou du corps de
   `POST /journeys/{id}/messages` pourraient donc être validés depuis le
   contrat lui-même, sans être recopiés. En contrepartie : il faut un
   lecteur YAML (une autre dépendance) ou recopier les schémas en JSON ; ajv
   ne sait pas faire de transformation au-delà des valeurs par défaut et de
   la conversion de types simples, donc la tolérance de `elements` et du
   `profil` resterait du code à la main ; ses types se déclarent à part
   (`JSONSchemaType<T>`) ; ses messages sont en anglais (traduction par le
   paquet `ajv-i18n`).

valibot n'est pas retenu comme troisième option : son approche est celle de
zod (schémas en TypeScript, types déduits, transformations), et son
principal avantage, un poids réduit dans un bundle de navigateur, ne compte
pas ici, la validation étant côté API.

Comparaison sur nos critères :

| Critère                         | 1. À la main                      | 2. zod                                                                              | 3. ajv                                                |
| ------------------------------- | --------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Lisibilité                      | longue, la règle est dans le code | un schéma déclaratif par donnée                                                     | un schéma JSON, verbeux mais connu                    |
| Types déduits                   | non, écrits à part                | oui (`z.infer`)                                                                     | non, `JSONSchemaType<T>` à écrire                     |
| Tolérance de la réponse IA      | oui, tout à la main               | oui (`preprocess`, `transform`, `catch`, `default`)                                 | partielle : reste du code à la main après validation  |
| Messages en français            | oui, écrits à la main             | messages fixés par règle, `z.locales.fr` sinon                                      | `ajv-i18n`, autre dépendance                          |
| Poids, côté API                 | aucun                             | une dépendance, sans dépendance transitive                                          | une dépendance et 4 transitives, plus un lecteur YAML |
| Maturité et maintenance         | notre code                        | très répandu, v4 stable depuis juillet 2025, dernière version 4.6.7 en octobre 2026 | très répandu, stable                                  |
| Coût de la migration            | nul                               | réécrire `ai.validate.ts` et la route, tests gardés                                 | idem, plus le chargement du contrat                   |
| Lien avec `openapi.yaml` (0003) | aucun, à tenir à la main          | aucun, à tenir à la main (`z.toJSONSchema` possible pour comparer)                  | direct : les schémas du contrat sont validés          |

## Décision

Nous choisissons l'option 2, zod, parce qu'elle est la seule à exprimer à la
fois les règles strictes et la tolérance de la réponse IA dans un même
schéma, et à en déduire les types TypeScript : `ai.validate.ts` se réduit à
des schémas, et les routes compte et commande s'écriront de la même façon.
ajv aurait l'avantage de valider directement depuis `openapi.yaml`, mais la
tolérance de la réponse IA resterait du code à la main, et ses types comme
ses messages en français demanderaient du travail et des dépendances en plus.
Les schémas zod sont écrits à côté de leur usage, dans le module concerné ;
les messages renvoyés au front restent ceux fixés dans les schémas, en
français, et le contrat d'`openapi.yaml` ne change pas.

## Conséquences

- Positives :
  - une seule écriture par donnée (règles, transformations, types) ;
  - des erreurs qui portent le chemin du champ, lisibles dans les logs ;
  - une façon commune de valider les corps des nouvelles routes.
- Négatives, à accepter :
  - les schémas zod recopient une partie d'`openapi.yaml` : les deux doivent
    être mis à jour ensemble, en relecture de pull request, comme le code
    l'est déjà (0003) ;
  - une dépendance de plus dans l'API, à suivre lors de ses montées de
    version ;
  - la v4 de zod diffère de la v3 : les exemples trouvés en ligne sont à
    vérifier avant d'être repris.
- À revoir si : les schémas zod divergent régulièrement d'`openapi.yaml`
  (comparer alors avec `z.toJSONSchema` dans un test, ou passer à ajv en
  validant depuis le contrat) ; ou si l'API passe à Fastify, dont la
  validation par JSON Schema est intégrée (0004).
