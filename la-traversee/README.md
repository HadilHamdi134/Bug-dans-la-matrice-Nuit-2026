# La Traversée

Agence de voyages **fictive** pour tous les trajets Paris ↔ Angleterre : train sous la Manche, ferry, autocar, avion et formule combinée. Compagnies, marques et prix sont inventés ; aucune réservation n'est réelle.

> Projet réalisé pour le défi « Incohérences » de la Nuit de l'Info.

## Lancer le projet

Aucune installation ni étape de build : HTML5, CSS3 et JavaScript natif (modules ES). Les modules exigent un petit serveur local (l'ouverture directe du fichier ne suffit pas).

```bash
# depuis le dossier la-traversee/
npx serve .
# ou
python -m http.server 8000
```

Ou bien l'extension *Live Server* de VS Code, puis ouvrir l'adresse affichée. Le site se déploie tel quel sur GitHub Pages.

## Navigation du site

```mermaid
flowchart LR
  A[Accueil<br/>liste des voyages] --> B[Détail voyage]
  B --> C[Réservation<br/>plan des sièges]
  C --> D[Billet]
  A --> E[Jeux]
  A --> F[À propos]
  A -. loupe .-> G[Carnet d'enquête]
  D -. anomalies trouvées .-> G
  G --> H[Révélation finale]
```

## Fonctionnalités

- Liste de tous les voyages, filtres et tri instantanés (destination, mode, date, budget).
- Double horloge Paris / Londres, météo des destinations, avis clients.
- Détail d'un voyage, réservation avec plan des sièges interactif, billet imprimable.
- Deux mini-jeux : « Traversée du détroit » (ferry, canvas : bouées et cargos à éviter, billets à ramasser) et « Quiz de la Manche » (10 questions chronométrées), avec meilleurs scores conservés dans le navigateur.
- Mode enquête : une loupe discrète dans l'en-tête permet de signaler ce qui paraît anormal ; un carnet garde les découvertes, avec des indices qui se débloquent avec le temps.
- Mode nuit (« Traversée de nuit »), navigation au clavier, respect de `prefers-reduced-motion`.
- Polices hébergées en local (aucune requête externe) : le site s'affiche correctement sans réseau.
- Fonctionne hors connexion après une première visite (voir « Fonctionnement hors ligne »).

## Structure

```
la-traversee/
├── index.html · voyage.html · reservation.html · billet.html · jeux.html · offline.html
├── sw.js · manifest.webmanifest         (mode hors ligne)
├── carnet.html · a-propos.html          (carnet d'enquête ; a-propos : étape suivante)
├── css/        base · components · animations · pages · detail · reservation · billet · jeux · enquete
├── js/         main · data · partage · icones · widgets · home · detail · carte
│               sieges · validation · reservations · reservation · billet
│               jeu-ferry · quiz · scores · jeux · anomalies · investigation · carnet
├── data/       voyages.json · quiz.json · enquete.json
├── assets/     logo.svg, icons/ (PNG 192 et 512), fonts/ (polices woff2)
└── docs/
```

État actuel : voir [PROGRESS.md](PROGRESS.md).

## Données

Les voyages sont dans `data/voyages.json` (compagnies, lieux et prix **fictifs**). Le fichier ne contient que l'heure de départ (heure de Paris) et les durées : `js/data.js` calcule les heures d'arrivée locales (Londres a une heure de moins que Paris), la durée totale, les correspondances et la conversion € → £ (taux unique de 0,85).

## Fonctionnement hors ligne

Après une première visite **en ligne**, tout le site reste utilisable sans connexion : pages, voyages, réservation, billets, jeux. Une pastille « Hors ligne » apparaît dans l'en-tête tant que le navigateur n'a plus de réseau.

- `sw.js` (service worker, à la racine) met en cache **tous** les fichiers du site à l'installation. Pages, styles, scripts, images et polices : le cache d'abord. Fichiers `data/*.json` : le réseau d'abord (données à jour), le cache si le réseau échoue. Une page jamais visitée et non disponible affiche `offline.html`.
- `manifest.webmanifest` et les icônes `assets/icons/` permettent d'installer le site comme une application.
- Les données de l'utilisateur ne quittent jamais l'appareil : réservations, thème, scores et progression de l'enquête sont dans `localStorage` (clés `traversee.theme`, `traversee.reservations`, `traversee.scores`, `traversee.repare`, `traversee.trouvees`), avec repli en mémoire si le stockage est indisponible.
- Le service worker exige `http://localhost` ou `https` (GitHub Pages convient). Il ne s'active pas si le fichier est ouvert directement (`file://`).

**Tester**

1. Lancer un serveur local (`python -m http.server 8000`) et ouvrir `http://localhost:8000/`. Recharger une fois la page.
2. DevTools (F12) > Application > Service Workers : `sw.js` doit être « activated and is running ». Application > Cache Storage : `traversee-v3`.
3. Hors connexion : cocher « Offline » (Application > Service Workers, ou Network). Recharger : le site s'affiche, la pastille « Hors ligne » apparaît. Naviguer, réserver, ouvrir un billet.
4. Serveur arrêté : après une première visite, arrêter le serveur (Ctrl+C) et recharger : le site s'affiche toujours depuis le cache.
5. Mise à jour : après avoir modifié un fichier du site, **changer `VERSION` dans `sw.js`** (par exemple `traversee-v4`) et recharger deux fois. L'ancien cache est supprimé à l'activation du nouveau. Pendant le développement, cocher « Update on reload » dans Application > Service Workers, ou « Unregister ».

**Penser à mettre à jour `sw.js`** : quand un fichier est ajouté ou renommé, l'ajouter à la liste `FICHIERS`, puis changer `VERSION`.
