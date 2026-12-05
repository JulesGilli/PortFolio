# Charte graphique — Jules Gilli & JulesTools

Version 1.0, 5 décembre 2026. Le document à lire est `Charte-graphique-Jules-Gilli.pdf` (25 pages, A4 paysage).

## Contenu du dossier

| Dossier ou fichier | Contenu |
| --- | --- |
| `Charte-graphique-Jules-Gilli.pdf` | La charte |
| `logos/svg/` | 24 fichiers vectoriels : logo principal, horizontal, symbole, favicon, avatar, pour Jules Gilli et JulesTools |
| `logos/png/` | Les mêmes en PNG à fond transparent (2000 px de large, ou 512 et 1024 px pour les carrés) |
| `polices/` | Anton, Archivo, JetBrains Mono et Newsreader en TTF, chacune avec sa licence `OFL.txt` |
| `tokens/tokens.json` | Couleurs, typographie, espacements, formes, motion : la source pour générer un thème |
| `tokens/tokens.css` | Les mêmes valeurs en variables CSS, thèmes clair et sombre |
| `tokens/julestools.uss` | Les variables de la marque pour UI Toolkit, selon le thème de l'éditeur Unity |
| `gabarits/` | Sept images modèles à leur taille réelle : Asset Store (couverture, carte, icône, partage, capture) et YouTube (miniature, bannière) |
| `source/` | De quoi tout régénérer |

## Régénérer

Tout part d'un seul fichier, `source/tokens.mjs`. Après une modification :

```bash
node source/build.mjs --render
```

Cette commande refait les tokens, les logos (SVG et PNG), les gabarits et le PDF. Elle demande Node 22 ou plus récent et Google Chrome
(chemin par défaut : `C:/Program Files/Google/Chrome/Application/chrome.exe`, modifiable avec la variable d'environnement `CHROME`).
Les fichiers générés ne se modifient pas à la main.

## Ce qui vient du site, ce qui est nouveau

Dans le PDF, l'étiquette « En place » marque ce qui est repris tel quel de gillijules.com : le symbole, les trois encres, Anton et
Archivo, les formes, le motion. L'étiquette « Nouveau » marque ce que la charte ajoute : l'assemblage du logo, la déclinaison JulesTools,
les couleurs fonctionnelles, la police mono, la famille d'icônes, les thèmes pour l'éditeur Unity et les gabarits.

## À vérifier avant usage

- `tokens/julestools.uss` n'a pas été testé dans l'éditeur Unity.
- Les dimensions des images Asset Store ne figurent pas dans la documentation publique d'Unity : les contrôler dans le portail éditeur.
- Le favicon du site (« JG » sur fond noir) est antérieur à cette charte : le remplacer par `logos/svg/favicon.svg`.

## Polices

Les quatre polices sont sous licence SIL Open Font License 1.1. Les fichiers viennent du dépôt officiel Google Fonts
(github.com/google/fonts), téléchargés le 5 décembre 2026. La page « Les licences » du PDF résume ce que la licence permet dans un asset vendu.
