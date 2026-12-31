# ETS Edmonton

Les **prochains passages** d'ETS (autobus en temps réel, horaires du SLR) et
l'**état des lignes du SLR** près de chez vous, dans Gladys.

Cette intégration n'est pas affiliée à Edmonton Transit Service ni à la Ville
d'Edmonton.

## Démarrer en 3 étapes

Aucune connaissance technique n'est nécessaire, et aucun compte : il n'y a
**rien à créer, aucune clé**.

1. **Vérifiez l'adresse de votre maison dans Gladys** : _Paramètres →
   Maisons_. La maison doit avoir une position sur la carte. L'intégration s'en
   sert pour trouver les arrêts proches de chez vous. La position reste dans
   votre Gladys.
2. **Installez l'intégration** depuis le catalogue des intégrations, et
   acceptez l'accès à la position de la maison. Ouvrez sa page de
   configuration et cliquez sur **Enregistrer**, sans rien remplir.
3. Ouvrez l'onglet **Découverte** de l'intégration. Les 3 arrêts les plus
   proches de chez vous y sont proposés, avec leur nom et la direction des
   lignes, par exemple « ETS – 100 Street & 102 Avenue (411 → Downtown |
   Macewan, 523 → Downtown) », ainsi que l'appareil **ETS – SLR**. Cliquez sur
   **Ajouter** pour chacun de ceux qui vous intéressent.

C'est tout. Vous avez maintenant les **prochains passages** de chaque arrêt
et l'état des lignes du SLR.

Le message en haut de la page de configuration indique toujours la prochaine
chose à faire. Par exemple : « Prêt : 3 arrêts et les lignes à ajouter.
Ouvrez l'onglet Découverte… ».

Les noms des appareils commencent par **ETS –**, pour les retrouver d'un coup
d'œil dans la liste des appareils de Gladys. Vous pouvez les renommer
librement dans Gladys.

### Afficher les passages sur le tableau de bord

1. Ouvrez le tableau de bord, puis cliquez sur **Modifier**.
2. Ajoutez un widget et choisissez **Passages ETS**.
3. Choisissez l'arrêt, puis enregistrez.

Le widget **État des lignes ETS** s'ajoute de la même façon.

Les passages suivis en temps réel sont en vert. Les horaires prévus portent un
**~** et sont en gris : « ~12 min » signifie « prévu dans 12 minutes ». Quand il
manque quelque chose à la liste, la carte le dit sous les passages.

## D'où viennent les passages

- **Autobus** : les prédictions en temps réel d'ETS, lues chaque minute pour
  tous vos arrêts d'un coup.
- **SLR** (lignes Capital, Metro et Valley) : ETS ne publie aucune prédiction
  pour elles. Leurs quais affichent les **horaires prévus**. Un quai du SLR
  est un arrêt à part entière, un par sens (« Churchill Station » en a deux).
- **Bus pas encore annoncés** : ETS n'annonce un bus que peu avant son départ. Les
  suivants viennent des **horaires** de l'arrêt (en gris, avec un **~**). Un bus
  n'apparaît qu'une fois : dès qu'il est suivi, sa prévision remplace l'heure
  prévue. Un bus en retard à son premier arrêt quitte la liste 30 secondes après son
  heure prévue, et revient quand ETS le suit. Une course annulée, un arrêt qu'un bus
  saute (un détour), un bus déjà passé en avance et un bus qui finit sa course à
  votre arrêt ne sont pas affichés.
- **Les horaires, les directions et les descriptions des arrêts** viennent de
  Transitous, un service communautaire gratuit. Chacun de vos arrêts l'interroge
  une fois par demi-heure (48 requêtes par jour) ; un arrêt filtré sur une ligne
  dans un grand terminus, jusqu'à trois fois de plus, pour trouver une ligne rare.
  Les arrêts suggérés et ceux que vous cherchez le sont environ une fois par jour.
  Un redémarrage de l'intégration le réinterroge.
- **Si les horaires ne répondent pas**, ou ne couvrent pas ce jour, les bus suivis
  restent affichés, avec « (liste incomplète) » dans le résumé. Si aucun bus suivi
  n'arrive non plus, l'arrêt dit que les passages sont inconnus, jamais « aucun
  passage » à tort. Les horaires sont redemandés quelques minutes plus tard, puis de
  moins en moins souvent tant que la panne dure (toutes les 6 heures au plus long).
  Un arrêt refusé alors que les autres ont leur réponse est redemandé après
  5 minutes, puis 10, 20 et 30.

### Si ETS ne répond plus

Une lecture manquée ne change rien aux appareils. Après environ 3 minutes (3 lectures
manquées de suite au moins), ils affichent 999 et une ligne vide (arrêts), `Inconnu`
(lignes du SLR), jamais les derniers passages connus ; la ligne d'état et les widgets
disent pourquoi. Une ligne perturbée ou rétablie entre-temps lance ses scènes à la
première bonne lecture. Au-delà de 5 minutes, le déclencheur de passage n'annonce pas en
retard les seuils franchis entre-temps. Un flux dont la date a plus de 10 minutes compte
comme une lecture manquée. Un flux qu'ETS ne sert plus (HTTP 404 ou 410) ou refuse
(401, 403) est signalé comme tel, et relu après 5 minutes, 10, 30, puis une fois par heure,
jusqu'à son retour.

## Suivre d'autres arrêts (travail, école…)

Pour un arrêt loin de chez vous :

1. En bas de la page de configuration, cliquez sur **Chercher un arrêt**.
   Tapez une rue, une station ou le numéro de l'arrêt, par exemple
   « Churchill » ou « 100 Street 102 Avenue ».
2. La réponse liste les arrêts avec leur numéro et la direction de leurs
   lignes, par exemple `1321 — 100 Street & 102 Avenue (411 → Downtown |
Macewan, 523 → Downtown)`.
3. Copiez le numéro (`1321`) dans **Arrêts**, enregistrez, puis ajoutez
   l'arrêt dans l'onglet **Découverte**.

Le numéro est celui écrit sur chaque panneau d'arrêt d'ETS.

### Pour aller plus loin

Le champ **Arrêts** accepte plusieurs numéros séparés par des virgules, un
filtre de ligne après `@` et un nom après `:`.

| Saisie                    | Signification                                |
| ------------------------- | -------------------------------------------- |
| `1321`                    | toutes les lignes qui passent à l'arrêt 1321 |
| `1321@523`                | la ligne 523 seulement                       |
| `1321@523\|411`           | les lignes 523 et 411                        |
| `1321@523:Bus du travail` | la ligne 523, affichée « Bus du travail »    |
| `18761@Capital`           | la ligne Capital à Churchill, dans un sens   |

## Ce que contient chaque appareil

**Arrêt :**

- **Prochain passage**, **Passage 2**… : les minutes d'attente, pour un bus suivi
  ou, à défaut, prévu. 999 veut dire aucun passage dans les 16 prochaines heures,
  ni en direct ni à l'horaire, ou pas de données pour l'instant (le résumé dit
  lequel des deux).
- **Ligne du prochain passage**… : la ligne (« 9 », « 523 », « Capital » pour
  le SLR).
- **Prochains passages** : un résumé, par exemple `523 3 min · 411 ~25 min`
  (« ~ » : prévu, non suivi).

**SLR :** pour chaque ligne (Capital, Metro, Valley), un **état** (`Normal`,
`Perturbé`, `Avis` ou `Inconnu`) et le **message** de l'alerte d'ETS. Une
interruption, un service réduit ou de gros retards sont une perturbation ; un
détour ou toute autre annonce est un avis. Les ascenseurs, les escaliers
mécaniques et les alertes sur une seule station ne changent pas l'état d'une
ligne.

## Scènes

**Déclencheurs :**

- **Passage imminent** : un bus **suivi en direct** descend sous 1, 2, 3, 5, 10 ou
  15 minutes. Exemple : « quand le 523 est à 5 minutes, allumer l'entrée ». Vos
  scènes existantes continuent de fonctionner, sans rien changer.
- **Passage imminent (au choix)** : le même, avec un choix de plus, **Passages
  pris en compte**. « Suivis en direct seulement », le réglage de départ, est le
  déclencheur ci-dessus. « Aussi les passages prévus, non suivis » compte aussi les
  heures marquées **~** : la scène peut alors partir pour un bus qui passera bien
  plus tard, ou déjà passé en avance.
- **SLR** : ses quais n'ont que des horaires. **Passage imminent** y part à l'heure
  prévue, comme avant ; l'autre déclencheur demande « Aussi les passages prévus, non
  suivis ».
- Pour les deux :
  - À chaque passage, un bus ne lance qu'une fois la scène pour un même nombre de
    minutes, même si son heure oscille, ou s'il est d'abord prévu puis suivi (redémarrer
    l'intégration l'oublie). Si Gladys refuse l'événement, il est renvoyé une seule
    fois, à la lecture suivante, s'il est encore vrai.
  - Un bus déjà sous ce nombre de minutes quand il arrive dans la liste ne lance
    pas la scène, ni un bus déjà parti.
  - Quand ETS cesse de suivre un bus en approche, son heure prévue compte de
    nouveau pour « Aussi les passages prévus, non suivis », si le bus en était à
    2 minutes au plus.
  - **Ligne** : écrivez-la exactement comme sur le tableau, majuscules comprises
    (`523`, `900X`, `Capital`). « 900x » ne lance jamais la scène.
  - La scène reçoit l'arrêt, la ligne, les minutes, **Suivi en direct** (oui/non) et
    **Suivi ou prévu** (en toutes lettres).
- **État d'une ligne modifié** : une ligne est perturbée, revient à la
  normale, ou reçoit un avis. Exemple : « si la ligne Capital est perturbée,
  m'envoyer un message ».

**Actions :**

- **Lire les prochains passages** : par exemple un message chaque matin
  « Votre 523 passe dans {{minutes}} minutes ({{timing}}) ». Elle donne le premier
  passage même quand il est seulement prévu : **Suivi en direct** et **Suivi ou
  prévu** le disent, **Suivant suivi en direct** le dit pour le suivant. L'action
  échoue, plutôt que de répondre « 0 passage », quand la ligne demandée peut manquer
  à la liste.
- **Lire l'état d'une ligne** : renvoie l'état, le message d'ETS et `normal`
  (vrai ou faux).

## En cas de problème

| Message ou symptôme                                                           | Que faire                                                                                                                                                                                                                |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| « renseignez l'adresse de votre maison »                                      | _Paramètres → Maisons_ : placez la maison sur la carte, puis enregistrez de nouveau la configuration.                                                                                                                    |
| « Gladys n'a pas partagé la position de votre maison »                        | Réinstallez l'intégration et acceptez l'accès à la position, ou tapez des numéros d'arrêts.                                                                                                                              |
| Rien dans l'onglet Découverte                                                 | Lisez le message de la page de configuration : il dit ce qui manque.                                                                                                                                                     |
| « L'arrêt … n'est pas dans la liste des arrêts ETS »                          | Vérifiez le numéro sur le panneau. Un arrêt tout neuf arrive avec la prochaine version.                                                                                                                                  |
| « ETS a retiré l'arrêt … de ses horaires », « Arrêt retiré des horaires ETS » | Choisissez un autre arrêt avec **Chercher un arrêt**, ajoutez-le, puis supprimez l'ancien appareil.                                                                                                                      |
| « ETS a mal répondu ces derniers temps : prochain essai dans … »              | Rien à faire : l'intégration réessaie seule à ce moment ; les appareils affichent 999 / `Inconnu`.                                                                                                                       |
| « (liste incomplète) », « Le service d'horaires (Transitous) ne répond pas »  | Rien à faire : les bus suivis restent affichés. Les horaires sont redemandés, de moins en moins souvent tant que la panne dure (toutes les 6 heures au plus long).                                                       |
| « … n'est plus mis à jour depuis … min »                                      | Le flux d'ETS s'est arrêté : rien à faire, les appareils reviennent avec lui.                                                                                                                                            |
| « Le flux de données ouvertes de ETS a disparu », « … refuse le flux »        | La Ville a déplacé, retiré ou restreint son flux : suivez les mises à jour de cette intégration.                                                                                                                         |
| Un arrêt reste à 999                                                          | Aucun passage dans les 16 prochaines heures, ou un filtre de ligne qui ne correspond à aucune ligne de l'arrêt.                                                                                                          |
| La scène « Passage imminent » ne part pas                                     | Le bus n'était pas suivi en direct (**~**) : prenez « Passage imminent (au choix) » et choisissez « Aussi les passages prévus, non suivis ». Ou la **Ligne** n'est pas écrite comme sur le tableau (`900X`, pas `900x`). |
| Un quai du SLR affiche des temps « ~ »                                        | Normal : ETS ne publie pas de temps réel pour le SLR, les horaires prévus sont affichés.                                                                                                                                 |

## Vie privée, données et licences

- La position de la maison sert seulement à chercher les arrêts proches, dans
  la liste d'arrêts livrée avec l'intégration : elle n'est envoyée nulle part.
- Liste des arrêts, temps réel et alertes : données d'ETS, données ouvertes de
  la Ville d'Edmonton, sous les
  [City of Edmonton Open Data Terms of Use](https://data.edmonton.ca/stories/s/City-of-Edmonton-Open-Data-Terms-of-Use/msh8-if28)
  (la liste des arrêts est mise à jour à chaque version).
- Horaires, directions et descriptions des arrêts : [Transitous](https://transitous.org/sources/),
  un service communautaire gratuit, à partir des données d'ETS.
- Code de l'intégration : licence Apache 2.0.

City of Edmonton et son logo sont des marques de la Ville d'Edmonton (City of Edmonton). Cette intégration est non officielle, sans lien avec la Ville d'Edmonton (City of Edmonton) ni approuvée par la Ville d'Edmonton (City of Edmonton).
