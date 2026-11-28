# mdviewer

Lecteur de markdown qui affiche un document joliment, entièrement dans le navigateur : le contenu ne quitte jamais l'appareil de la personne qui lit.

## Langage

**Document**:
Le texte markdown ouvert dans le lecteur, qu'il vienne d'un fichier déposé, ouvert ou collé.
_Avoid_: fichier, note, page

**Récents**:
Les derniers documents ouverts, gardés sur l'appareil de la personne pour les rouvrir plus tard.
_Avoid_: historique, bibliothèque

**Figure**:
Un bloc visuel riche (statistique, timeline, diff, étapes…) écrit dans un document avec une directive et rendu par un composant autorisé.
_Avoid_: composant, widget, embed

**Image distante**:
Une image d'un document dont l'adresse pointe vers un autre site ; l'afficher révèle à ce site que le document est lu.
_Avoid_: image externe
