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

### Ou capturé dans le jeu lui-même (Gaussian splatting)

Feel n'est plus une scène Blender : c'est un splat appris sur ~1400 vues prises **dans le jeu** le long du
chemin de la visite, avec son ciel en panorama derrière. C'est ce qui ressemble vraiment au jeu.

1. `python tools/musee/splat_views.py feel <x> <z> <cap> <heure> C:/Work/_Musee/feel-splat3/views.txt`
   (le chemin de `paths.json` posé dans le monde du jeu, à une origine et un cap).
2. Le mode `-splat` de la copie du jeu (`C:\Work\_Musee\FeelSplat`, `CaptureMode.Splat.cs`) : images RGBA
   (ciel transparent), poses, points de départ pris sur les surfaces du jeu, et le ciel au-delà de 250 m.
3. `python tools/musee/splat_poses.py <dossier>` puis Brush (40 000 pas).
4. `splat-transform --sog-version 2` (la version 3 est mal lue par Spark : flou et aiguilles) →
   `public/musee/feel.sog` ; le ciel : `blender -b -P tools/musee/splat_sky.py -- <dossier ciel> public/musee/feel-sky.jpg`.

Un monde à ciel ouvert (`outdoor: true` dans `AMBIENCE`) sort par un cadre en croix posé dans le paysage :
le monde suivant ne se voit qu'à travers.

## Un fichier par monde

- `public/musee/hors-antenne.glb`, `public/musee/feel.sog` (+ `feel-sky.jpg`), `public/musee/color-gap.glb`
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
