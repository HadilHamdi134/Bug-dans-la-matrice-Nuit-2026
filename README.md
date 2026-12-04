
# Phare du Cap Morvenn — Écomusée des Phares et Balises

> **Document explicatif — Nuit de l'Info, défi « Incohérences »**
> À consulter *après* l'évaluation du projet, pour préserver l'effet de découverte.

## 1. Présentation rapide

Site web d'un écomusée de phare breton fictif. Il se présente comme un site institutionnel sérieux : fiche technique, histoire, informations pratiques, marées, galerie photographique, registre numérisé des gardiens et livre d'or.

Direction artistique : une notice officielle des Phares et Balises des années 1950 (papier grainé, encre marine, minium rouge, laiton, typographies à empattements et machine à écrire), à l'opposé des interfaces génériques générées par IA.

Le site ne dit jamais « il y a des anomalies ». Il se contente de demander poliment, sur l'accueil, de signaler les erreurs éventuelles. Le bouton **« ✎ Signaler une erreur »** (en bas à gauche de chaque page) ouvre un *registre des erreurs* qui sert d'outil d'enquête :

- on y consigne en texte libre ce qu'on a remarqué ; le registre reconnaît les écarts réels (mots-clés tolérants) et tient un compteur d'« erreurs avérées » sans jamais donner le total ;
- un bouton **« Conseil de la conservatrice »** donne des indices gradués (du vague au précis) pour la page en cours ;
- l'état est conservé dans le `localStorage` (bouton « Vider le registre » pour recommencer).

**Fil narratif commun :** le phare existait avant d'être construit. Son gardien, mort en 1929, continue de tenir le registre. L'escalier gagne des marches, le feu change de rythme, et le temps du phare se déroule à rebours vers la nuit du 3 novembre 1884. Les 13 anomalies sont autant de symptômes d'un même dérèglement.

## 2. Nombre d'incohérences : **13**

Réparties en trois niveaux de difficulté : 4 faciles, 5 moyennes, 4 difficiles.

## 3. Détail des incohérences

| # | Niveau | Où | Ce qui est incohérent | Intention / mécanisme narratif |
|---|--------|----|----------------------|-------------------------------|
| 1 | Moyen | `pages/journal.html` (1ʳᵉ entrée) ↔ `index.html`, `pages/histoire.html` | La première entrée du registre est datée du **3 novembre 1884**, alors que les travaux ne commencent qu'en 1885 et que le phare n'est allumé pour la première fois le 14 mars 1887. | Le phare existait avant d'être construit : l'origine du dérèglement. Le 3 novembre 1884 est la date que répète le texte caché (n° 13). |
| 2 | Facile | `index.html` (fiche) ↔ `pages/visite.html` (texte) ↔ `pages/journal.html` | L'escalier compte **213 marches** sur l'accueil, **231** dans le texte de la page Visite, et 214, 216, 219, 222 dans les entrées tardives du registre (« Marches comptées »). Dans l'escalier virtuel, la montée ne s'arrête pas à 213. Un commentaire HTML de l'accueil dit « ne pas recompter après 213 ». | L'escalier s'allonge à mesure que le temps passe. Le chiffre inversé (231) passe pour une coquille et brouille la piste : seul le registre révèle la progression. Le livre d'or (« un total différent à chaque fois ») la confirme. |
| 3 | Moyen | En-tête de toutes les pages (petit feu), illustration de l'accueil ↔ fiche technique ↔ registre | La fiche annonce **2 éclats toutes les 12 secondes**. L'animation en montre **3**. L'entrée du 21 décembre 1952 le dit : « Le feu fait trois éclats maintenant ». | Le phare « parle » autrement qu'avant. Indice qui récompense la patience : il faut regarder une période entière (12 s). |
| 4 | Facile | `pages/histoire.html` ↔ `pages/journal.html` | Armand Le Goff est **mort en 1929** et a pris sa retraite en 1926, mais signe les entrées de 1931, 1952 et 1974. La dernière entrée, signée « A. L. », est datée d'**aujourd'hui** (date et heure du visiteur, calculées en JavaScript) et dit : « Un visiteur lit ce registre. Je le vois d'ici. » | Le gardien n'a jamais quitté son poste. Le site s'adresse au visiteur : la quatrième paroi se fissure. |
| 5 | Moyen | `pages/marees.html`, ligne du 18 | Le **18 novembre 2026 est étiqueté « mar. »** alors que le 17 est déjà un mardi : le 18 est un mercredi. | Un jour compté deux fois : le temps hoquette. Détail que seul un calendrier en main révèle, d'où une apparence de simple coquille. |
| 6 | Difficile | `pages/marees.html`, ligne du 19 | Le **coefficient de marée est de 126**, alors que la note sous le tableau rappelle qu'il va de 20 à 120. Les autres jours culminent à 110. | Une marée qui dépasse les bornes physiques : l'océan lui-même se dérègle. La note de bas de tableau sert d'indice juste. |
| 7 | Moyen | `pages/livre-dor.html`, message anonyme | Une signature est datée du **29 février 2023**, une année non bissextile. | Une date qui n'a jamais existé, dans un livre d'or par ailleurs ordonné. |
| 8 | Facile | `pages/livre-dor.html` | Le message de « **A. Le Goff — Morvenn** » (3 novembre 2023) : « Je referme derrière vous. À demain. » Le gardien mort signe le livre d'or des visiteurs, à la date anniversaire du premier allumage. | Prolongement de l'écart n° 4 : la présence du gardien déborde du registre et touche les visiteurs réels. |
| 9 | Difficile | `pages/galerie.html`, cliché 2 (1902) | Sur la photo, l'**ombre de la tour part vers la gauche** et celle des personnages **vers la droite**. Impossible avec une seule source de lumière. | Le soleil de cette photo n'est pas le soleil : une vraie photographie ne mentirait pas. Il faut agrandir l'image. |
| 10 | Difficile | `pages/galerie.html`, cliché 3 (1968) | Le phare est « inhabité depuis 1965 », mais une **silhouette se tient dans la lanterne**. | Le gardien monte « chaque soir » (registre de 1974). L'image confirme le texte, détail visible seulement à l'agrandissement. |
| 11 | Moyen | Pied de page de toutes les pages, « Heure au phare » | L'horloge affiche les heures et minutes réelles, mais les **secondes décomptent** (59, 58, 57…). | Le temps du phare s'écoule à rebours, vers 1884. Un détail petit et discret, mais qui se voit dès qu'on s'y attarde trois secondes. |
| 12 | Facile | Titre de l'onglet du navigateur | Quand on **quitte l'onglet**, son titre devient « Revenez. Le feu tourne encore. » | Le site réagit à l'absence du visiteur. Découverte involontaire pour qui change d'onglet, à l'instar d'un regard dans la nuque. |
| 13 | Difficile | Pied de page de toutes les pages (texte masqué) | Un paragraphe est écrit **de la couleur du fond** : « Le feu s'est allumé pour la première fois le 3 novembre 1884. Il n'a jamais été éteint depuis. » On le lit en sélectionnant le texte (Ctrl+A) ou dans le code source. | Confirmation de l'écart n° 1 et clé de l'énigme : la vraie date du premier allumage. Récompense pour les enquêteurs qui lisent le code. |

### Chaîne de preuves
`journal 1884` (1) → `texte caché 3 novembre 1884` (13) → `livre d'or 3 novembre 2023` (8) → le gardien (4), les marches (2), les éclats (3), l'horloge à rebours (11) forment un même récit : *le phare se replie sur sa première nuit*.

## 4. Jouabilité de l'enquête

- **Pas de piège gratuit** : chaque anomalie peut être démontrée à l'aide d'une autre information du site (deux pages qui se contredisent, un calendrier, une note de bas de tableau, un compteur de marches).
- **Indices progressifs** : le bouton « Conseil de la conservatrice » propose quatre niveaux d'aide par page, du général au précis.
- **Retour d'information** : le registre des erreurs valide les écarts trouvés, sans spoiler le nombre total.
- **Rendement graduel** : écarts faciles (n° 2, 4, 8, 12) pour amorcer l'enquête, moyens (1, 3, 5, 7, 11) pour le recoupement, difficiles (6, 9, 10, 13) pour les observateurs attentifs.

## 5. Lancer le projet

Aucune installation ni dépendance : ouvrir `index.html` dans un navigateur (ou servir le dossier avec n'importe quel serveur statique, par exemple `python -m http.server`).

## 6. Structure du projet

```
├── index.html              accueil et fiche technique
├── README.md               ce document
├── css/
│   └── style.css           direction artistique
├── js/
│   ├── app.js              en-tête, pied de page, horloge, titre d'onglet
│   ├── registre.js         registre des erreurs (validation, indices)
│   └── pages/              un script par page
│       ├── visite.js       escalier virtuel
│       ├── marees.js       génération du tableau des marées
│       ├── galerie.js      clichés dessinés en SVG, agrandissement
│       ├── journal.js      entrées du registre (dont l'entrée du jour)
│       └── livre-dor.js    ajout de messages
├── pages/
│   ├── histoire.html  visite.html  marees.html
│   └── galerie.html   journal.html  livre-dor.html
└── assets/
    └── favicon.svg
```

Technologies : HTML5, CSS3 et JavaScript natif. Aucune bibliothèque, aucune image externe, aucun appel réseau : tout fonctionne hors ligne.
=======
# Bug-dans-la-matrice-Nuit-2026
