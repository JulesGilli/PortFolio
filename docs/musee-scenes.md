# Le musée — cahier des charges des scènes

Le parcours 3D de l'accueil (`src/musee/`) tourne aujourd'hui avec des scènes provisoires en blocs,
construites en code dans `src/musee/worlds.ts`. Ce document dit comment faire les vraies scènes
dans Blender pour qu'elles se branchent sans retouche.

## Un fichier par monde

- `public/musee/hello-garden.glb`, `public/musee/eco.glb`, `public/musee/hors-antenne.glb`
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

La caméra suit un chemin fixe, avec trois arrêts par monde : le titre, le cartel (les infos), puis « Jouer ».
En coordonnées Blender (X, Y, hauteur) :

| Point | Position caméra | Elle regarde vers | Arrêt |
| --- | --- | --- | --- |
| 1 | (0, 3,5, 1,7) | (0, 14, 1,7) | |
| 2 | (-1,5, 9, 2,4) | (1, 20, 1,4) | titre |
| 3 | (2,5, 18, 2,8) | (-1, 27, 1,2) | cartel |
| 4 | (-2, 28, 2,2) | (1, 38, 1,6) | jouer |
| 5 | (0, 38, 1,8) | (0, 48, 1,8) | |
| 6 | (0, 44,5, 1,7) | (0, 56, 1,7) | juste avant la porte suivante |

Compose ta scène pour ces points de vue : ce que la caméra ne voit jamais n'a pas besoin d'exister.

Si tu veux un autre chemin, ajoute des **empties** nommés `cam_1` à `cam_6` (positions) et `aim_1` à `aim_6`
(où elle regarde). Le site les lira à la place du tableau.

Le texte s'affiche par-dessus l'image : garde un peu de calme visuel en bas à gauche aux arrêts 3 et 4
(c'est là que s'affichent le cartel et les boutons) et au centre à l'arrêt 2 (le titre).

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
