# Devine la Boutique

Petit jeu de fans, gratuit et non commercial : on devine quels skins vont revenir dans la boutique de la semaine, avec des pièces fictives.

- On choisit un skin absent de la boutique et on mise des pièces sur son retour dans les 7 jours. Le Radar donne sa chance de revenir : plus elle est faible, plus le gain est gros.
- Le résultat est vérifié avec l'historique réel de la boutique, à chaque visite. Aucun avenir simulé, aucune partie à recommencer.
- Une saison par mois (1 000 pièces au départ, +20 par jour de visite), score enregistré à la fin du mois.
- Le Radar s'entraîne dans le navigateur sur l'historique réel (rythme de passage sur 3, 12 et 24 mois, durée d'absence, même période les années précédentes, rareté) et se teste sur les 6 derniers mois (tableau « Le Radar a-t-il raison ? » dans l'onglet Saison).

## Technique

- Un seul fichier : `index.html` (HTML, CSS et JavaScript inclus, aucune étape de build).
- Données : [Fortnite-API.com](https://fortnite-api.com) (boutique du jour, skins, historique de passage en boutique), appelée depuis le navigateur du visiteur.
- Partie sauvegardée dans le navigateur (`localStorage`), aucune donnée envoyée à un serveur. Pas de classement entre amis pour l'instant : il faudrait un petit serveur.
- Hébergement : Netlify, publication directe de la racine du dépôt.

Portions of the materials used are trademarks and/or copyrighted works of Epic Games, Inc. All rights reserved by Epic. This material is not official and is not endorsed by Epic.
