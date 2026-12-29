# Notalire

Appli d'entraînement à la lecture des notes, pour iPad (Safari), utilisable hors ligne.
Aucun compte, aucun serveur, aucune donnée envoyée : tout reste sur l'iPad.

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `index.html` | Les écrans de l'appli |
| `style.css` | L'apparence (mode clair et sombre) |
| `app.js` | La logique : questions, réponses, score |
| `staff.js` | Le calcul de la position des notes et le dessin de la portée |
| `audio.js` | Le son de piano, fabriqué par le navigateur |
| `keyboard.js` | Le clavier de piano tactile |
| `prelude.js` | Les notes du Prélude en do majeur de Bach (BWV 846) |
| `vent.js` | Les notes du refrain de « Vive le vent » |
| `morceau.js` | L'exercice qui apprend un morceau |
| `sw.js` | Le fonctionnement hors ligne |
| `manifest.json`, `icons/` | L'installation sur l'écran d'accueil |
| `tests/` | Les vérifications de la position des notes et des morceaux |

## 1. Mettre l'appli en ligne (GitHub Pages, depuis un téléphone)

L'iPad n'accepte le mode hors ligne que si l'appli est servie en HTTPS. GitHub Pages le fait gratuitement.

1. Sur github.com, ouvre le dépôt qui contient ces fichiers.
2. Touche **Settings** → **Pages**.
3. Dans **Branch**, choisis `main` et le dossier `/ (root)`, puis **Save**.
4. Attends 1 à 2 minutes. L'adresse s'affiche en haut de la page, du type
   `https://ton-pseudo.github.io/notalire/`.

Avec un compte GitHub gratuit, le dépôt doit être **public** pour utiliser Pages. Le code est alors visible, mais tes scores ne le sont pas : ils restent dans ton iPad.

## 2. Tester sur l'iPad

1. Ouvre l'adresse dans **Safari**.
2. Tourne l'iPad en paysage. Sur un téléphone Android, l'accueil est en portrait et les exercices en paysage.
3. Choisis la clé, puis touche **Nommer la note**.
4. Pas de son ? Désactive le mode silencieux de l'iPad et monte le volume.

## 3. Installer sur l'écran d'accueil

1. Dans Safari, touche le bouton **Partager** (carré avec une flèche vers le haut).
2. Touche **Sur l'écran d'accueil**, puis **Ajouter**.
3. Lance l'appli une fois avec Internet : elle se copie dans l'iPad.
4. Ensuite, elle fonctionne sans Internet (mode avion compris).

## Mettre à jour l'appli

Après une modification, augmente le numéro dans `sw.js` (`notalire-v7` → `notalire-v8`).
Sinon, l'iPad continue d'afficher l'ancienne version.
Ouvre ensuite l'appli deux fois avec Internet pour que la nouvelle version s'installe.

## Pour aller plus loin (avec un ordinateur)

- Lancer en local : dans le dossier, `python3 -m http.server 8000`, puis ouvrir `http://localhost:8000`.
- Vérifier la position des notes : `node tests/positions.test.js`.
- Vérifier les notes des morceaux : `node tests/prelude.test.js` et `node tests/vent.test.js`.
- Contrôle visuel : ouvrir `tests/positions.html` (toutes les notes des deux clés, avec leur nom).

Notation : do3 = do central (C4 en notation anglaise).
