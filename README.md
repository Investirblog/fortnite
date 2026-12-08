# Devine la Boutique

Petit jeu de fans, gratuit et non commercial : on devine quels skins vont revenir dans la boutique de la semaine, avec des pièces fictives.

- On choisit un skin absent de la boutique et on mise des pièces sur son retour dans les 7 jours. Le Radar donne sa chance de revenir : plus elle est faible, plus le gain est gros.
- Le résultat est vérifié avec l'historique réel de la boutique, à chaque visite. Aucun avenir simulé, aucune partie à recommencer.
- Une saison par mois (1 000 pièces au départ, +20 par jour de visite), score enregistré à la fin du mois.
- Classement entre amis : chacun tape le même nom de groupe et choisit un pseudo (onglet Classement). Le lien « Inviter des amis » pré-remplit le nom du groupe.
- Le Radar s'entraîne dans le navigateur sur l'historique réel (rythme de passage sur 3, 12 et 24 mois, durée d'absence, même période les années précédentes, rareté) et se teste sur les 6 derniers mois (tableau « Le Radar a-t-il raison ? » dans l'onglet Classement).

## Technique

- Le site est un seul fichier : `public/index.html` (HTML, CSS et JavaScript inclus, aucune étape de build).
- Données de jeu : [Fortnite-API.com](https://fortnite-api.com) (boutique du jour, skins, historique de passage en boutique), appelée depuis le navigateur du visiteur.
- Partie sauvegardée dans le navigateur (`localStorage`).
- Classement : une fonction Netlify (`netlify/functions/board.mjs`, adresse `/api/board`) qui garde les scores dans Netlify Blobs. La logique est dans `netlify/lib/board-core.mjs`. Seuls sont stockés : nom du groupe, pseudo, score, paris gagnés et perdus de chaque saison, et l'empreinte d'un code secret généré dans le navigateur du joueur (c'est ce qui l'empêche d'être usurpé).
- Le classement repose sur la confiance : le score est calculé dans le navigateur, un joueur qui sait modifier son stockage local peut tricher. Le nom du groupe fait office de code d'accès : à choisir peu devinable.
- Modération : un pseudo grossier est refusé, 40 joueurs maximum par groupe. Pour retirer un joueur : Netlify, onglet Blobs, magasin `dlb-board`, supprimer la clé `g/<groupe>/<pseudo>`. Son navigateur la recréera à la prochaine synchronisation s'il a toujours son code.
- Test rapide du stockage après un déploiement : ouvrir `/api/board?check=1` (doit répondre `{"ok":true,"check":true}`).
- Hébergement : Netlify, déploiement automatique à chaque envoi sur `main` (`netlify.toml` : dossier publié `public`, fonctions dans `netlify/functions`).

Portions of the materials used are trademarks and/or copyrighted works of Epic Games, Inc. All rights reserved by Epic. This material is not official and is not endorsed by Epic.
