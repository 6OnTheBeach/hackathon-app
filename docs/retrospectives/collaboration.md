# Rétrospective : la collaboration

- Équipe : 6OnTheBeach
- Auteurs : SANCHEZ Amaury
- Période : du 09/11 au 04/12

## Le contexte

- **Équipe** : 6OnTheBeach. Nous étions six au départ ; une personne a quitté l'équipe le 10/11, et nous avons fini à cinq : 2 Product (FOUQUET Gwenaëlle, TETTEGAN Teko Gérôme), 2 Data/IA (AUSPITZ Emma, DANEL Quentin), 1 tech-lead SANCHEZ Amaury.
- **Rôles** :
  - **Product** : la vision du produit et le parcours client, la maquette Figma.
  - **Data/IA** : chercher des données utilisables (le catalogue Givaudan) et construire l'IA du produit. C'est un RAG avec FastAPI, Ollama et ministral-3, dans un dépôt à part, rag-g24, créé le 10/11.
  - **Moi** : l'application (API, front, base), l'intégration de l'IA, la CI et le déploiement.
- **Prévu au départ** : le 09/11, le sujet est une plateforme B2B qui aide les clients de Givaudan à commander, avec des fiches produits enrichies, un assistant IA explicatif et un comparateur ([ADR 0001](../adr/0001-TypeScript.md)). Le hackathon dure deux semaines. La première sert à construire un prototype. La seconde sert à le transformer en produit plus abouti, mis en ligne et présenté le 04/12.
- **Le changement de cap** : le 10/11, un intervenant nous fait comprendre que notre proposition ne convient pas. Nous décidons à cinq de passer à Scent Journey : le client raconte un souvenir, et l'application en tire un profil olfactif. Le 11/11, le squelette de l'application est déjà construit sur ce nouveau produit ([#32](https://github.com/6OnTheBeach/hackathon-app/pull/32)). Les ADR [0001](../adr/0001-TypeScript.md) et [0002](../adr/0002-base-de-donnees.md) décrivent encore l'ancien.

## La chronologie

**Semaine 1**

- **09/11** : environnement de travail commun (dev container), CI et premier ADR : TypeScript partout ([#2](https://github.com/6OnTheBeach/hackathon-app/pull/2), [#3](https://github.com/6OnTheBeach/hackathon-app/pull/3)).
- **10/11** : changement de cap vers Scent Journey, décidé à cinq. Le même jour, les Data/IA créent leur dépôt ([9b13d30](https://github.com/danelquentin04/rag-g24/commit/9b13d30)), et j'écris le contrat de l'API, `openapi.yaml` ([#28](https://github.com/6OnTheBeach/hackathon-app/pull/28)).
- **11/11** : squelette de l'application (API, front, base), qui démarre en une commande ([#32](https://github.com/6OnTheBeach/hackathon-app/pull/32)). Le soir, le branchement avec le service Data/IA bloque :
  - le service ne démarre pas (une dépendance manque) ;
  - sa base charge un texte de test (une histoire pour enfants) au lieu du catalogue ;
  - le modèle 8B dépasse 120 s sur ma machine.
- **12/11** : les Data/IA corrigent la dépendance à 10 h 41 ([98042ba](https://github.com/danelquentin04/rag-g24/commit/98042ba)). Un souvenir passe pour la première fois de l'écran à l'IA, puis à la base ([#42](https://github.com/6OnTheBeach/hackathon-app/pull/42)). Le service est exposé par un tunnel protégé par une clé ([#45](https://github.com/6OnTheBeach/hackathon-app/pull/45)).
- **13/11** : démonstration du premier parcours de bout en bout, l'IA y étant simulée. Les Data/IA publient leur rapport d'évaluation du modèle ([b58442d](https://github.com/danelquentin04/rag-g24/commit/b58442d)).

**Entre les deux semaines**

- **Du 13 au 30/11** : toute l'équipe est en entreprise ; pas d'échange avec la Data/IA ni le Product.
- **Du 24 au 27/11** : en parallèle, je construis les écrans de compte, de livraison, de confirmation et d'accueil ([#50](https://github.com/6OnTheBeach/hackathon-app/pull/50), [#53](https://github.com/6OnTheBeach/hackathon-app/pull/53), [#55](https://github.com/6OnTheBeach/hackathon-app/pull/55), [#57](https://github.com/6OnTheBeach/hackathon-app/pull/57)).
- **29/11** : validation des données avec zod ([ADR 0006](../adr/0006-validation-des-donnees.md), [#58](https://github.com/6OnTheBeach/hackathon-app/pull/58)).

**Semaine 2**

- **30/11** : mise en ligne sur Render et Neon ([#63](https://github.com/6OnTheBeach/hackathon-app/pull/63)).
  - Les Data/IA me fournissent le prototype HTML du parcours, généré avec Claude.
  - Ils ajoutent la dictée vocale, les photos Pixabay et un contrôle de clarté du souvenir.
  - Le soir, ils livrent le script qui pré-calcule les réponses de 15 souvenirs ([ad7f45a](https://github.com/danelquentin04/rag-g24/commit/ad7f45a)).
  - Dans la soirée, je décris ce mode cache dans le contrat, puis je le code ([#67](https://github.com/6OnTheBeach/hackathon-app/pull/67), [#68](https://github.com/6OnTheBeach/hackathon-app/pull/68)).
- **01/12, le matin** : j'intègre le cache ([#72](https://github.com/6OnTheBeach/hackathon-app/pull/72)) et je découvre que 9 profils sur 15 sont vides et qu'aucun souvenir n'a de pistes. En attendant, je mets des pistes simulées ([#76](https://github.com/6OnTheBeach/hackathon-app/pull/76)).
- **01/12, l'après-midi** : les Data/IA régénèrent le cache, avec les pistes et les photos corrigées ([a36fbde](https://github.com/danelquentin04/rag-g24/commit/a36fbde)). Je l'intègre à 17 h 35 ([#85](https://github.com/6OnTheBeach/hackathon-app/pull/85)).
- **Du 01/12 au soir au 02/12 à midi** : je reconstruis tout le parcours sur le prototype HTML ([#87](https://github.com/6OnTheBeach/hackathon-app/pull/87)).
- **02/12, 15 h 09** : mise en production de la version présentée ([#88](https://github.com/6OnTheBeach/hackathon-app/pull/88)). Je fixe le gel à ce moment-là : plus aucune modification avant les démos.
- **03/12** : démo devant le professeur.
- **04/12** : présentation finale.

## Avec la Data/IA

**Ce qui a marché**

- **Leur réactivité sur les blocages.**
  - Le 11/11 au soir, le service ne démarre pas, faute d'une dépendance. Ils la corrigent le lendemain à 10 h 41 ([98042ba](https://github.com/danelquentin04/rag-g24/commit/98042ba)).
  - Le 01/12, le cache arrive incomplet le matin. Ils le régénèrent l'après-midi même, avec les pistes ([a36fbde](https://github.com/danelquentin04/rag-g24/commit/a36fbde)).
- **Une clé d'API pour protéger leur service exposé par tunnel**, ajoutée le 12/11 ([92d6dc4](https://github.com/danelquentin04/rag-g24/commit/92d6dc4)). Ils l'avaient d'abord écrite dans leur `.gitignore`. Ils ont repéré l'erreur eux-mêmes et l'ont retirée à 20 h 56 ([99cf481](https://github.com/danelquentin04/rag-g24/commit/99cf481)). Elle reste cependant visible dans l'historique public.
- **Des évaluations du modèle**, publiées les 12-13/11 et le 30/11 ([b58442d](https://github.com/danelquentin04/rag-g24/commit/b58442d), [3ac78a1](https://github.com/danelquentin04/rag-g24/commit/3ac78a1)).
- **Plus que le service** : ils ont aussi fourni le catalogue Givaudan, le prototype HTML, les photos, et les pistes ajoutées à leur réponse.

**Les difficultés**

- **Le 11/11 au soir, trois blocages en même temps** :
  - une dépendance qui manque ;
  - une base chargée avec un texte de test ;
  - le modèle 8B, au-delà de 120 s sur ma machine.
- **8B contre 3B** : le 8B est meilleur, mais trop lent sur un portable. Le 3B est rapide, mais son JSON est moins fiable.
- **Des fonctions construites sans demande** : la dictée vocale et le contrôle de clarté, ajoutés le 30/11 parce qu'ils figuraient dans la maquette. La dictée ne peut pas fonctionner en production, puisque le cache ne contient que des souvenirs écrits à l'avance.
- **Un premier cache incomplet**, le 01/12 au matin : 9 profils vides sur 15, et aucune piste.

**Ce que j'ai fait**

- **Le conseil sur les modèles.** En début de semaine 1, je leur ai conseillé à l'oral Mistral et/ou Qwen. Ils ont ensuite comparé plusieurs modèles (script du 10/11, [56ffc48](https://github.com/danelquentin04/rag-g24/commit/56ffc48)), puis retenu ministral-3 pour le texte et qwen2.5vl pour les photos.
- **Un mode simulé**, pour ne jamais attendre leur service, puis le mode cache, décrit dans le contrat avant d'être codé ([#67](https://github.com/6OnTheBeach/hackathon-app/pull/67), [#68](https://github.com/6OnTheBeach/hackathon-app/pull/68)).
- **Le script qui génère le cache** : je le leur ai donné, et ils l'ont ajouté à leur dépôt le 30/11 ([ad7f45a](https://github.com/danelquentin04/rag-g24/commit/ad7f45a)).
- **Une validation tolérante** des réponses du petit modèle ([#58](https://github.com/6OnTheBeach/hackathon-app/pull/58), [#70](https://github.com/6OnTheBeach/hackathon-app/pull/70)).
- **Des correctifs proposés plutôt que faits à leur place** : la dépendance manquante et le chargement de la bonne base.
- **Des pistes simulées en solution temporaire** ([#76](https://github.com/6OnTheBeach/hackathon-app/pull/76)), le temps qu'arrive le nouveau cache.

**Le résultat**

- En production, l'application s'appuie sur 15 souvenirs pré-calculés avec le 8B : 14 profils remplis, et 12 souvenirs avec leurs 3 pistes. L'IA en direct ne tourne pas en ligne.

## Avec le Product

**La vision**

- Le 10/11, après le retour d'un intervenant, nous décidons à cinq de passer à Scent Journey.
- Le Product porte la vision et le parcours client, à travers la maquette Figma.

**Les priorités et les arbitrages**

- Le point MoSCoW prévu le 01/12 avec le Product et la Data/IA n'a pas eu lieu. J'ai tranché les priorités seul, et le Product les a validées après coup. Comptes, commande et livraison sont restés simulés.
- Le scénario de la démo n'a pas été écrit avec le Product : c'est le prototype HTML fourni par la Data/IA le 30/11 qui a servi de fil conducteur.
- En production, j'ai mis la version du parcours issue du prototype plutôt que celle fidèle à la maquette Figma, parce qu'elle couvre tout le parcours.
- En semaine 1, j'ai corrigé deux défauts de la maquette au lieu de les reproduire : une barre d'actions hors de l'écran, et une mise en page figée.
- J'ai écrit les textes de l'interface (le bandeau de démo, le message hors cache, la page « À propos »), et le Product les a relus.

**La fin du projet**

- J'ai imposé le gel le 02/12, après la mise en production ([#88](https://github.com/6OnTheBeach/hackathon-app/pull/88)). Le cours prévoyait de le fixer avec le Product.
- Le Product a testé le parcours sur le lien en ligne avant la démo.

**Les désaccords**

- Aucun désaccord ouvert. Les décisions de périmètre, prises par moi, ont été validées après coup.

## Mes décisions de tech-lead

**Celles qui ont marché**

- **Le contrat avant le code** ([ADR 0003](../adr/0003-contrat-api.md), [#28](https://github.com/6OnTheBeach/hackathon-app/pull/28)). J'ai pu construire le front sans attendre ni l'API ni l'IA. Je l'ai tenu jusqu'au bout : le mode cache a été décrit dans le contrat avant d'être codé ([#67](https://github.com/6OnTheBeach/hackathon-app/pull/67), [#68](https://github.com/6OnTheBeach/hackathon-app/pull/68)).
- **Un fournisseur d'IA interchangeable** (mock, data, cache). Je n'ai jamais été bloqué par le service de la Data/IA, et passer au cache en production n'a demandé que de changer une variable.
- **Enregistrer le souvenir avant d'appeler l'IA.** Rien n'est perdu si l'IA échoue, et ce sont ces traces qui ont montré que le modèle 8B était trop lent.
- **Choisir l'hébergement avec une grille de critères écrite avant le choix.** C'est elle qui a écarté la base gratuite de Render, qui aurait expiré le 31/12.
- **Le gel du 02/12**, tenu : aucune modification du code depuis la mise en production ([#88](https://github.com/6OnTheBeach/hackathon-app/pull/88)). Seuls les livrables écrits ont été ajoutés avant le tag m3 ([#89](https://github.com/6OnTheBeach/hackathon-app/issues/89)).

**Celles que je regrette**

- **Avoir vérifié trop tard ce que la Data/IA livrait.** J'ai intégré le cache le 01/12 au matin ([#72](https://github.com/6OnTheBeach/hackathon-app/pull/72)) sans le contrôler. Résultat : 9 profils vides et aucune piste, découverts en le testant à l'écran. Le format respectait le contrat, mais le contrat ne garantissait pas le contenu.
- **Le parcours complet plutôt que la finition.** Faute de temps, j'ai privilégié un parcours qui marche de bout en bout. Il reste trop verbeux, et je n'ai pas pu l'optimiser. Il m'aurait fallu environ trois jours de plus.
- **Avoir tranché les priorités seul.** Le point MoSCoW avec le Product n'a pas eu lieu, et j'ai imposé le gel. Ça a tenu, mais le Product a validé après coup au lieu de décider avec moi.

## La prochaine fois

1. **Un test pour chaque livraison de la Data/IA.** Il échoue si des profils ou des pistes sont vides, et il tourne dans la CI avant toute fusion.
2. **Un point de priorisation avec le Product le premier jour de la semaine 2**, avec le classement MoSCoW écrit dans les tickets.
3. **Réserver du temps de finition dès le planning**, avec une date de gel fixée avec le Product.
