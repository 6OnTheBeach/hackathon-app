# Rétrospective : l'IA

- Équipe : 6OnTheBeach
- Auteurs : SANCHEZ Amaury

## Ce que j'ai appris

**Le modèle**

- **8B contre 3B.** Le 8B (6 Go) ne tient pas entièrement dans ma carte graphique : 43 % du calcul part sur le processeur, et une analyse dépasse 120 s. Le 3B est rapide, mais il respecte moins bien le format demandé.
- **Un modèle par usage.** Mistral (ministral-3) pour le texte, Qwen (qwen2.5vl) pour décrire une photo ([3083ebc](https://github.com/danelquentin04/rag-g24/commit/3083ebc), 11/11).
- **Ce que j'en retiens** : un modèle plus gros reste pour moi le meilleur choix. Ce qui limite, c'est le matériel.

**Le prompt**

- Le prompt demande du JSON, mais le petit modèle ne s'y tient pas toujours : `elements` arrive en texte au lieu d'une liste, et le modèle part parfois en boucle (« token repeat limit »). J'ai donc dû rendre la validation tolérante côté API ([#70](https://github.com/6OnTheBeach/hackathon-app/pull/70)).

**Les données**

- **Le modèle ne voit qu'une petite partie du catalogue.** Pour chaque souvenir, le RAG ne lui donne que 4 passages sur 288, pour des raisons de rapidité de réponse.
- **Le 11/11, leur base chargeait une histoire pour enfants** au lieu du catalogue.
- **La qualité dépend des passages récupérés, pas seulement du modèle.** Le garde-fou retire du profil tout ingrédient absent du catalogue. Quand les 4 passages ne contenaient aucune référence, le profil restait vide : 9 sur 15 le 01/12.
- **Les photos Pixabay** correspondent bien pour le lieu et les éléments du souvenir. Pour les mots abstraits (le moment, la météo, l'émotion), certaines tombent complètement à côté. Le 01/12, j'ai choisi de n'afficher sur Explorer que les photos du souvenir, du lieu et des éléments ([#74](https://github.com/6OnTheBeach/hackathon-app/pull/74)).

**L'évaluation**

- Les Data/IA ont mesuré le modèle sur sept critères : précision, pertinence, factualité, raisonnement, robustesse, sécurité, performance ([b58442d](https://github.com/danelquentin04/rag-g24/commit/b58442d), [3ac78a1](https://github.com/danelquentin04/rag-g24/commit/3ac78a1)).

## Ce que j'ai construit pour la Data/IA, ou avec elle

**Le service**

- Je n'ai pas écrit leur service, mais je l'ai fait tourner chez moi dès le 11/11. J'ai proposé des correctifs plutôt que de les faire à leur place : la dépendance manquante et le chargement de la bonne base.
- En plan B, j'ai installé Ollama en local, avec le même modèle, et je l'ai testé depuis le conteneur de l'application. Il servait au cas où leur service ne serait pas prêt.

**Le contrat**

- J'ai décrit dans `openapi.yaml` l'échange avec leur route `/ask`, avant de le coder ([#42](https://github.com/6OnTheBeach/hackathon-app/pull/42)).
- J'ai validé leur réponse de façon tolérante, puis avec zod ([#58](https://github.com/6OnTheBeach/hackathon-app/pull/58), [#70](https://github.com/6OnTheBeach/hackathon-app/pull/70)). L'API accepte les écarts du petit modèle sans laisser passer une réponse inutilisable.

**Le cache**

- Je leur ai donné le script qui pré-calcule les réponses. Ils l'ont ajouté à leur dépôt le 30/11 ([ad7f45a](https://github.com/danelquentin04/rag-g24/commit/ad7f45a)).
- Côté application, je l'ai d'abord décrit dans le contrat, puis codé ([#67](https://github.com/6OnTheBeach/hackathon-app/pull/67), [#68](https://github.com/6OnTheBeach/hackathon-app/pull/68)) :
  - l'API refuse de démarrer si le fichier du cache manque ;
  - les photos sont stockées dans l'application ;
  - un souvenir absent du cache reçoit une réponse claire, avec des suggestions.
- À l'écran, le mode cache est signalé ([#79](https://github.com/6OnTheBeach/hackathon-app/pull/79)).

**L'intégration**

- Un fournisseur d'IA interchangeable, choisi par une variable (`AI_PROVIDER`) :
  - `mock` pour développer sans eux ;
  - `data` pour appeler leur service ;
  - `cache` pour la production.
- Un tunnel protégé par une clé d'API, pour appeler leur service depuis une autre machine ([#45](https://github.com/6OnTheBeach/hackathon-app/pull/45), [#46](https://github.com/6OnTheBeach/hackathon-app/pull/46)).
- Les pistes de parfum de leur réponse, avec le détail des matières, intégrées le 01/12 ([#85](https://github.com/6OnTheBeach/hackathon-app/pull/85)).

**Le déploiement**

- L'application tourne en ligne sans héberger de modèle : c'est le cache qui remplace l'IA en direct.
- Le service est sur le plan gratuit de Render (compute plan `free` : 0,1 CPU, 512 Mo, vérifié le 04/12). L'API y tient largement : 33 Mo mesurés le 30/11, en mode simulé.
- Ce plan n'a pas de disque persistant, ce qui ne pose aucun problème : les souvenirs sont dans Neon, et le cache est livré dans l'image.

## Mes nouvelles compétences en IA

- **Comprendre comment fonctionne un RAG.** Le modèle ne voit pas tout le catalogue : pour chaque souvenir, le RAG ne lui transmet que 4 passages sur 288. Un garde-fou retire ensuite tout ingrédient absent du catalogue. J'ai compris le lien entre les deux le 01/12, en découvrant 9 profils vides sur 15 : la qualité dépendait des passages récupérés, pas seulement du modèle.
- **Lire une évaluation de modèle.** Les Data/IA ont mesuré le modèle sur sept critères : précision, pertinence, factualité, raisonnement, robustesse, sécurité, performance ([b58442d](https://github.com/danelquentin04/rag-g24/commit/b58442d), [3ac78a1](https://github.com/danelquentin04/rag-g24/commit/3ac78a1)). Par exemple, j'y ai vu qu'une tentative d'injection ne faisait pas fuiter le prompt, mais faisait boucler le modèle jusqu'à une erreur 502.
- **Mettre une IA en ligne sans carte graphique.** Aucun hébergeur gratuit ne fournit de carte graphique, alors j'ai conçu un mode cache : les réponses de 15 souvenirs sont calculées à l'avance avec le meilleur modèle, puis livrées avec l'application ([#67](https://github.com/6OnTheBeach/hackathon-app/pull/67), [#68](https://github.com/6OnTheBeach/hackathon-app/pull/68)). Un souvenir absent du cache reçoit une réponse claire, avec des suggestions.
- **Exposer un service d'IA local de façon sécurisée.** Le 12/11, j'ai fait passer leur service par un tunnel ngrok protégé par une clé d'API, pour l'appeler depuis une autre machine sans le laisser ouvert à tous ([#45](https://github.com/6OnTheBeach/hackathon-app/pull/45)).

## L'IA dans de futurs projets

**Quand elle apporte de la valeur**

- **La recherche dans une documentation.** C'est exactement ce que fait le RAG de Scent Journey : retrouver, dans un gros corpus (288 passages du catalogue), ce qui répond à une demande écrite librement, puis le reformuler. Le garde-fou montre comment rester fiable : rien d'autre que ce qui figure dans le corpus.

**Quand elle ne vaut pas son coût**

- **Quand l'entrée a une forme prévisible.** Dans Scent Journey, le contrôle de clarté vérifie qu'un souvenir contient assez d'informations.
  - Pour une photo, dont la description a toujours la même forme, les Data/IA lisent directement le lieu dans le texte, sans appeler le modèle.
  - Pour un récit libre, ils appellent le modèle, parce qu'un lieu s'y décrit de trop de façons pour une liste de mots. Mais il faut alors vérifier qu'il n'a rien inventé, et c'est une règle écrite en code qui décide ([76e8b67](https://github.com/danelquentin04/rag-g24/commit/76e8b67)).
  - Mon critère : une règle quand l'entrée est prévisible, l'IA quand elle est libre, toujours vérifiée par une règle.

**Modèle local ou API payante**

- **Ça dépend du projet.**
  - Si l'objectif est de garder le contrôle (les données restent chez nous), je choisis un modèle local, en acceptant sa limite : le matériel. Dans ce projet, le 8B dépassait 120 s sur un portable, et nous avons dû pré-calculer les réponses pour la production.
  - Si le budget le permet et que les données ne sont pas sensibles, je choisis une API payante : un modèle plus gros, plus rapide, sans carte graphique à fournir.

## L'IA pour coder

**Mes outils**

- **Claude Code**, dans le dev container depuis le 11/11. Sa configuration se perdait à chaque reconstruction du conteneur, et je l'ai corrigé le jour même ([#34](https://github.com/6OnTheBeach/hackathon-app/pull/34)).
- **Claude en conversation**, pour préparer les tickets, les ADR, les prompts et la démo.

**Mon AGENTS.md**

- À la racine du dépôt, environ 5 Ko. Il fixe à l'agent :
  - les commandes pour lancer le projet ;
  - l'architecture : un dossier par domaine, les routes séparées de la logique ;
  - le contrat d'abord : « n'invente pas de route qui n'y figure pas » ;
  - le respect des ADR ;
  - ce qui est interdit : contourner les contrôles avant commit, écrire un secret dans le code.
- **Il a évolué avec le projet.** La règle zod a été ajoutée le 29/11 ([#58](https://github.com/6OnTheBeach/hackathon-app/pull/58)). Le 02/12, après une erreur de mise en page, j'ai ajouté une règle : « pas de tailles en pixels fixes » ([fee38b9](https://github.com/6OnTheBeach/hackathon-app/commit/fee38b9)).

**Ce qui a marché**

- **Ma méthode** : un prompt cadré, un plan validé avant le code, aucun commit par l'agent, et chaque diff relu par moi.
- **La reprise complète du prototype.** Les 13 écrans du parcours ont été reconstruits sur le prototype HTML entre le 01/12 au soir et le 02/12 à midi : 12 commits, une seule pull request ([#87](https://github.com/6OnTheBeach/hackathon-app/pull/87)). C'est là que l'IA m'a fait gagner le plus de temps.

**Ce qui a échoué**

- **L'IA a tendance à vouloir aller trop loin.** Elle en fait plus que ce qui est demandé, et il faut la recadrer. Par exemple, le 02/12, en préparant la démo, Claude m'a rédigé un texte complet de 3 minutes pour la partie déploiement, alors que je voulais quelques points. Je l'ai fait réduire. C'est aussi pour ça que je fais valider un plan avant tout code.
- **Des erreurs repérées en relisant les plans de Claude Code, le 01/12** :
  - une expression qui évaluait `false.length` dans `App.tsx` ;
  - une infobulle qui ne s'affichait qu'au clavier, donc invisible sur téléphone ;
  - une hauteur d'écran calculée sur un bandeau de hauteur fixe ;
  - la mention de la source des photos oubliée sur l'écran Raconter.
- **Des erreurs de Claude en conversation** :
  - le 01/12, « 8 souvenirs » au lieu de 15, parce que son script ne lisait que les 8 premiers ;
  - le même jour, l'écran Pistes jugé « incohérent » alors qu'il était vide ;
  - le 02/12, il a affirmé que l'écran Pistes serait vide pour 3 souvenirs du cache, alors que le code affiche un message prévu. Je l'ai fait vérifier, et il s'est corrigé.

## Les risques à surveiller, en tech-lead

**1. Un secret publié par erreur**

- **Observé** : le 12/11, la clé d'API du service Data/IA a été écrite dans leur `.gitignore`, puis retirée le soir même ([92d6dc4](https://github.com/danelquentin04/rag-g24/commit/92d6dc4), [99cf481](https://github.com/danelquentin04/rag-g24/commit/99cf481)). Elle reste lisible dans l'historique public.
- **Ce que je mettrais en place** : un contrôle qui bloque un secret avant le push (la protection intégrée à GitHub, par exemple), et la règle de changer aussitôt toute clé publiée. La retirer du code ne suffit pas.

**2. Du code accepté sans être compris**

- **Observé** : peu importe qu'un code soit écrit par l'IA ou par un humain, ce qui compte, c'est qu'il soit compris. Le 04/12, en préparant ma rétro, je ne me souvenais plus du filtre des photos que j'avais écrit le 01/12 ([#74](https://github.com/6OnTheBeach/hackathon-app/pull/74)). Au rythme où l'IA permet d'avancer, même du code relu s'oublie vite.
- **Ce que je mettrais en place** : à chaque pull request, l'auteur explique en quelques lignes ce que fait son code et pourquoi. S'il n'y arrive pas, la pull request n'est pas fusionnée.

**3. Une relecture limitée par le format du projet**

- **Observé** : seul développeur sur deux semaines, je n'avais personne pour relire mon code. J'ai compensé en relisant moi-même chaque proposition de Claude Code : le 01/12, j'y ai repéré quatre erreurs, dont une infobulle invisible sur téléphone. Mais j'ai aussi dû regrouper 13 écrans dans une seule pull request ([#87](https://github.com/6OnTheBeach/hackathon-app/pull/87)).
- **Ce que je mettrais en place** : quand le temps du projet le permet, une relecture obligatoire par une deuxième personne, et une pull request par ticket. Avec un agent de code, la même règle pour tous : l'agent montre son plan avant d'écrire, l'humain relit chaque modification, et l'agent ne valide rien lui-même dans Git.

**4. Un modèle qui invente ou se laisse détourner**

- **Observé** : sans garde-fou, le modèle proposait des ingrédients absents du catalogue. Dans l'évaluation des Data/IA, une tentative d'injection n'a pas fait fuiter le prompt, mais elle a fait boucler le modèle jusqu'à une erreur 502.
- **Ce que je mettrais en place** : des garde-fous écrits en code autour de chaque réponse de l'IA, et des tests d'injection rejoués à chaque changement de prompt.

**5. La dépendance aux fournisseurs**

- **Observé** : le projet dépend de Claude Code pour coder, et d'Ollama et Pixabay pour le produit. Si l'un change ses prix ou ses conditions, il faut pouvoir s'en passer.
- **Ce que je mettrais en place** : comme pour l'IA du produit, un fournisseur interchangeable et un plan B documenté.
