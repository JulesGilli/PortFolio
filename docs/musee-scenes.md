# Le musée — cahier des charges des scènes

Le parcours 3D de l'accueil (`src/musee/`) tourne aujourd'hui avec des scènes provisoires en blocs,
construites en code dans `src/musee/worlds.ts`. Ce document dit comment faire les vraies scènes
dans Blender pour qu'elles se branchent sans retouche.

## Comment les mondes sont fabriqués

Chaque monde est construit par un script Blender dans `tools/musee/` (Hors Antenne :
`tools/musee/hors_antenne.py`), à partir des modèles du jeu, puis la lumière est cuite dans une seule texture :

```
blender -b -P tools/musee/hors_antenne.py -- preview C:/Work/_Musee/hors-antenne
blender -b -P tools/musee/hors_antenne.py -- bake C:/Work/_Musee/hors-antenne public/musee/hors-antenne.glb
```

`preview` sauve aussi la scène (`hors-antenne.blend`) pour la retoucher à la main dans Blender.

### Capturés dans les jeux eux-mêmes (Gaussian splatting)

Les trois mondes sont des splats appris sur ~1450 vues prises **dans le jeu** le long du chemin de la visite,
avec le ciel du jeu en panorama derrière. Les copies des projets sont dans `C:\Work\_Musee` (jamais les dépôts).

1. `python tools/musee/splat_views.py <slug> <x> <z> <cap> <heure> <dossier>/views.txt [1920x1080]` : le chemin de
   `paths.json` posé dans le monde du jeu (et la taille des vues ; Feel est pris en 1920 × 1080).
2. La capture : Feel par sa build (`-splat`, `CaptureMode.Splat.cs`) ; Hors Antenne et Color GAP par l'éditeur
   (`MuseeCapture.cs`, `-executeMethod … -splat`), Hors Antenne avec la lumière de son trailer (`-trailer`),
   Color GAP dans une scène composée pour le musée (`-compose`). Images RGBA (ciel transparent), poses, points
   de départ pris sur les surfaces du jeu, ciel en 26 vues.
3. `python tools/musee/splat_poses.py <dossier>`, puis Brush (40 000 pas).
4. `splat-transform` : `-B` pour recadrer (attention, la boîte se lit avec x et y inversés : pour garder y de -12 à
   150 m, écrire `-150` et `12` ; vérifier avec `--stats null`), `--decimate-adaptive 1200000` vers un .ply (Feel :
   1 800 000), puis `--sog-version 2` (la version 3 est mal
   lue par Spark : flou et aiguilles) → `public/musee/<slug>.sog` (~16 Mo) ; le ciel :
   `blender -b -P tools/musee/splat_sky.py -- <dossier> public/musee/<slug>-sky.jpg [lo hi] [sky] [largeur]`.
   Avec `face 2048` dans l'en-tête des vues (Feel), le ciel est pris en vues de 2048 px et assemblé en 4096 : aussi net
   que l'écran. Une copie en 2048 pour les téléphones (`skyMapLight` dans `AMBIENCE`).
   Plusieurs panoramas le long du chemin, fondus selon la position, ont été essayés : les arbres lointains se
   dédoublent pendant le fondu. Un seul ciel, pris au milieu du chemin, reste le meilleur.
   Les trois mondes sont pris en 1920 × 1080 et entraînés 60 000 pas ; le ciel est masqué un peu avant la portée du
   splat (`splat_views.py … 1920x1080 <masque>` : Feel 200, Hors Antenne 110, Color GAP 150).
   Color GAP, monde mat et bleu pâle : `-H 0` (pas de couleur selon l'angle, qui teintait les arbres de jaune et de
   vert) et `-V f_dc_2,gt,0.5 -V f_dc_0,gt,0.4` (les valeurs de `-V` sont des couleurs : enlève les splats sombres ou
   bleu vif appris dans le ciel, une tache noire entre un arbre et la montagne).
5. Une version légère de chaque monde : `--decimate-adaptive 400000` → `public/musee/<slug>-mobile.sog` (~5 Mo,
   `LIGHT_SCENES` dans `plan.ts`).

### Performance

Un splat coûte les pixels qu'il couvre : sur une puce graphique de portable, la version complète tombait à 1 à 3
images par seconde. Le site s'adapte donc à la machine (`adapt` dans `engine.ts`) :

- tout le monde reçoit d'abord les versions légères (17 Mo pour les trois mondes) ; un téléphone s'en tient là ;
- la résolution suit le coût de chaque image (le temps de la carte graphique quand le navigateur le donne, Chrome et
  Edge ; sinon le temps entre deux images) pour tenir 60 images par seconde, entre 0,65 et 1,5 ; elle ne monte jamais
  au-dessus de ce que le monde où l'on va peut tenir, pour qu'entrer dans un monde ne saccade pas ;
- une carte qui a de la marge (jugée sur les versions légères, dans un monde) reçoit les versions complètes, chargées
  en fond et fondues par-dessus ; si elles maintiennent la résolution trop bas, le site revient aux légères ;
- pas d'anticrénelage (MSAA) : il rendait les splats 3,5 fois plus chers ; les bords sont lissés par la résolution.

En développement, `museeQuality.get()` dans la console donne la résolution, le coût et la version affichée ;
`museeQuality.tier('full')` force les versions complètes, `museeQuality.pin(1)` fige la résolution pour mesurer.

Un monde à ciel ouvert (`outdoor: true` dans `AMBIENCE`) sort par un cadre en croix posé dans le paysage ; dans
chaque porte, une vitre montre le ciel du monde suivant, qui n'est dessiné qu'à travers. Un monde en pente
indique sa montée (`rise` dans `paths.json`) : les suivants sont posés plus haut.

## Un fichier par monde

- `public/musee/hors-antenne.sog`, `feel.sog`, `color-gap.sog`, chacun avec son `-sky.jpg`
- Le nom est le slug du jeu (voir `src/data/games.ts`). L'ordre de visite est dans `MUSEUM`, dans `src/musee/plan.ts`.

## Échelle et orientation (dans Blender)

- Unités : mètres. Un humain fait 1,75 m ; la caméra passe à environ 1,7 m du sol.
- Le sol est à Z = 0.
- On entre par la porte à l'origine (Y = 0) et le monde s'étend vers **+Y**, sur **48 m** (Y de 0 à 48).
  La porte de sortie est à Y = 48. L'export glTF convertit tout seul vers le repère du site.
- Largeur libre, mais tout ce qui dépasse X = ±70 m ou 45 m de haut est caché par les murs des portes.

## Les portes : laisser la place

Le site pose lui-même les murs et les portes (le logo en croix, 3,6 m de haut, 3,6 m de large au plus large).
Dans ta scène :

- rien entre X = -2 et X = 2, du sol à 3,6 m, sur les **3 premiers mètres** (Y de 0 à 3) et les **3 derniers** (Y de 45 à 48) ;
- pas de mur de fond à Y = 0 ni à Y = 48 : le site s'en charge.

## Le chemin de la caméra

La caméra avance en continu, au rythme du scroll, sans s'arrêter ; elle penche un peu vers la souris
(une dizaine de centimètres et quelques degrés, prévois une petite marge autour du cadre).
En coordonnées Blender (X, Y, hauteur) :

| Point | Position caméra | Elle regarde vers |
| --- | --- | --- |
| 1 | (0, 3,5, 1,7) | (0, 15, 2,2) — le titre, droit devant |
| 2 | (-1,2, 9, 2,0) | (1,5, 22, 1,8) — elle passe sous le titre et tourne vers le cartel |
| 3 | (0,6, 17, 1,7) | (3,4, 24, 1,6) — le cartel, à droite |
| 4 | (-0,5, 26, 1,8) | (-3,2, 34, 2,2) — la phrase, à gauche |
| 5 | (0, 36, 1,8) | (0, 48, 1,8) |
| 6 | (0, 44,5, 1,7) | (0, 56, 1,7) — juste avant la porte suivante |

Compose ta scène pour ces points de vue : ce que la caméra ne voit jamais n'a pas besoin d'exister.

Le tableau ci-dessus est le chemin par défaut. Chaque monde peut avoir le sien, avec ses points d'accroche :
ils sont dans `src/musee/paths.json`, que lisent à la fois le site et les scripts Blender. Les scripts
vérifient aussi qu'aucun objet n'est sur le passage de la caméra (« clearance » dans le journal).

## Les textes qui flottent dans le monde

Ce sont de vrais textes du site (nets, traduits, lisibles par Google), accrochés à un point de la scène.
Ils grandissent quand on s'approche, puis s'effacent quand on passe à côté :

| Texte | Point d'accroche | Largeur |
| --- | --- | --- |
| Le titre du jeu, en très gros | (0, 15, 3,3) | 7,5 m |
| Le cartel (titre, année, genre, moteur, rôle, prix) | (3,4, 23, 1,7) | 1,7 m |
| La phrase du jeu (son accroche) | (-3,2, 33, 2,3) | 4,4 m |

Ils s'affichent toujours par-dessus l'image : garde **un fond calme derrière chacun** (pas d'objet sombre
et chargé juste derrière une phrase sombre, et l'inverse). Pour les déplacer, ajoute des empties
`info_titre`, `info_cartel` et `info_phrase`.

Les boutons « Jouer » et « Dossier complet » ne sont pas dans la scène : ils restent dans une barre
en bas de l'écran, pour le monde où l'on se trouve.

## Lumière et matériaux

- **Cuis la lumière dans les textures** (Cycles, Bake, Combined) : ombres, rebonds, lueurs.
  Le site affiche les textures telles quelles, sans recalculer d'éclairage. C'est ce qui rend le rendu beau et léger.
- Le site ajoute le brouillard, la couleur de fond (celle du jeu) et le passage d'un monde à l'autre.
- Pas de transparence compliquée ni de shaders maison : ils ne passent pas tels quels dans le navigateur.

## Budget (pour que ça tourne sur téléphone)

- 100 000 triangles au plus par monde ;
- une ou deux textures de 2048 × 2048 au plus (un atlas, c'est l'idéal) ;
- **8 Mo au plus** par fichier une fois compressé.

## Ce qui bouge

Les objets à animer (une tourelle qui tourne, un écran qui clignote) : en objets séparés, nommés `anim_<quoi>`.
On écrit le mouvement côté site.

## Export

File > Export > glTF 2.0, format **glTF Binary (.glb)**, +Y Up coché, Apply Modifiers coché,
compression **Draco** activée, images en WebP ou JPEG. Pas d'espaces dans les noms d'objets.

## Ensuite

Dépose le fichier dans `public/musee/` et préviens-moi : je branche le chargement des `.glb`
(il n'est pas encore écrit, il le sera sur ta première vraie scène) et on regarde le rendu tout de suite.
