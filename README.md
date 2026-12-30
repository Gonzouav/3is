# Fiches de révision

Un site statique qui rassemble les cours de 3iS Paris, classés par matière. Tout est lu dans le navigateur : aucun serveur, aucun compte.

## Contenu

Huit matières : histoire du cinéma, histoire de la télévision, histoire de l’art, analyse et montage, écriture du réel et journalisme, écriture et scénario, production et méthodologie, son, image et régie.

Les 29 cours du partiel sont surlignés et regroupés en haut de la page d’accueil. Chaque cours est découpé en fiches d’après ses titres. Une case « Acquis » par fiche permet de suivre sa progression (elle est gardée dans le navigateur, pas entre appareils). La recherche couvre tous les cours, sans tenir compte des accents. Le bouton « Imprimer » donne une version papier, avec l’option de masquer les fiches acquises.

Les cours sont dans `data/cours.js`, généré à partir des fichiers Word, et leurs images dans `img1/` et `img2/` (compressées en WebP).

## Publier sur GitHub Pages

1. Créez un dépôt sur GitHub et envoyez-y le contenu de ce dossier.
2. Dans le dépôt : Settings, Pages, « Deploy from a branch », branche `main`, dossier `/ (root)`.
3. Le site est disponible quelques minutes plus tard à l’adresse indiquée par GitHub.

Attention : un site GitHub Pages est public. Il contient des notes de cours de l’école, avec des noms de professeurs et quelques remarques personnelles. Relisez `data/cours.js` avant de le publier.

## Envoyer les fichiers depuis le navigateur

GitHub refuse plus de 100 fichiers par envoi. Envoyez le site en deux fois : d’abord `index.html`, `README.md`, `css`, `js`, `data` et `img1`, puis `img2`.

## Structure

```
index.html
css/style.css
js/app.js
img1/  (images des cours, en WebP, première moitié)
img2/  (images des cours, en WebP, seconde moitié)
data/cours.js
```

Gonzouav
