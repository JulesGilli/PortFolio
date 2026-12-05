// Colours, typography, graphic elements.
import { core, theme, functional, unity, proportions, font, shape, icon, contrast } from './tokens.mjs';
import { MARK, symbol } from './logos.mjs';
import { sheet, L, rgb, tagOld, tagNew, SHOTS } from './pages-a.mjs';

const ratio = (a, b) => contrast(a, b).toFixed(1).replace('.', ',') + ':1';
const onDark = (hex) => contrast(hex, '#FFFFFF') > contrast(hex, '#000000');
const NEW = `<span style="display:inline-block;width:5px;height:5px;background:${core.red};margin-left:5px;vertical-align:2px"></span>`;

// ------------------------------------------------------------------ icons (16 grid, 2 px stroke, square caps)
const st = (d) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter"/>`;
const fl = (d) => `<path d="${d}" fill="currentColor"/>`;
export const ICONS = {
  plus: st('M8 3.5V12.5M3.5 8H12.5'),
  fermer: st('M4 4L12 12M12 4L4 12'),
  sortir: st('M4.5 11.5L11.5 4.5M6 4.5H11.5V10'),
  lire: fl('M4.5 2.5L13 8L4.5 13.5Z'),
  bas: st('M8 3V12M4 8.5L8 12.5L12 8.5'),
  valider: st('M3.5 8.5L6.5 11.5L12.5 4.5'),
  alerte: st('M8 2.5L14 13H2Z') + st('M8 7V9') + fl('M7 10.6H9V12H7Z'),
  info: st('M3 3H13V13H3Z') + fl('M7 4.8H9V6.4H7Z') + st('M8 8.2V11'),
  erreur: st('M3 3H13V13H3Z') + st('M6 6L10 10M10 6L6 10'),
  chercher: st('M3 3H10V10H3Z') + st('M10.5 10.5L13 13'),
  dossier: st('M2.5 4H6.5L8 5.5H13.5V12.5H2.5Z'),
  reglages: st('M2.5 5H13.5M2.5 11H13.5') + fl('M8.5 3H11.5V7H8.5Z') + fl('M4.5 9H7.5V13H4.5Z'),
};
export const ico = (name, size = 16) => `<svg viewBox="0 0 16 16" width="${size}" height="${size}" style="display:inline-block;vertical-align:middle;flex:none">${ICONS[name]}</svg>`;

// ------------------------------------------------------------------ [II] colours
function block(name, hex, role, { flex = 1, tag = '', border = false, small = false } = {}) {
  const fg = onDark(hex) ? core.paper : core.ink;
  return `<div style="flex:${flex};background:${hex};color:${fg};padding:12px;display:flex;flex-direction:column;justify-content:space-between;min-width:0;${border ? `border:1px solid ${theme.light.border};` : ''}">
    <div><p class="h2" style="font-size:${small ? 20 : 30}px">${name}</p><p class="label" style="margin-top:4px;opacity:.8">${role}</p></div>
    <div><p class="mono">${hex}</p><p class="mono" style="opacity:.75">RGB ${rgb(hex)}</p>${tag ? `<p style="margin-top:6px">${tag}</p>` : ''}</div>
  </div>`;
}

export function colourCore() {
  const p = proportions;
  return sheet({
    section: 2,
    title: 'Trois encres',
    lead: 'Un papier, une encre, un rouge. Tout le reste en découle.',
    body: `<div class="col" style="gap:12px">
      <div style="display:flex;gap:12px;flex:1.5;min-height:0">
        ${block('Papier', core.paper, 'Fond principal', { flex: 1.3, border: true, tag: tagOld })}
        ${block('Encre', core.ink, 'Texte, aplats, fonds forts', { tag: tagOld.replace('class="tag"', 'class="tag" style="color:#F2EFE6"') })}
        ${block('Rouge', core.red, "L'accent, et lui seul", { tag: tagOld })}
      </div>
      <div style="display:flex;gap:12px;flex:1;min-height:0">
        ${block('Carte', core.card, 'Surface posée sur le papier', { small: true, tag: tagOld })}
        ${block('Nuit', core.night, 'Fond du thème sombre', { small: true, tag: tagOld.replace('class="tag"', 'class="tag" style="color:#F2EFE6"') })}
        ${block('Rouge vif', core.redBright, 'Le rouge, sur fond sombre', { small: true, tag: tagNew.replace('class="tag new"', `class="tag" style="background:${core.ink};border-color:${core.ink};color:${core.paper}"`) })}
        <div style="flex:1.6;padding:0 0 0 8px;display:flex;flex-direction:column;justify-content:space-between">
          <div><p class="label sq">Proportions d'usage</p>
          <div style="display:flex;height:34px;margin-top:8px;border:1px solid ${theme.light.border}">
            <div style="flex:${p.paper};background:${core.paper}"></div><div style="flex:${p.ink};background:${core.ink}"></div><div style="flex:${p.red};background:${core.red}"></div></div>
          <div style="display:flex;margin-top:4px" class="label"><span style="flex:${p.paper}">Papier ${p.paper} %</span><span style="flex:${p.ink}">Encre ${p.ink} %</span><span style="flex:${p.red}">${p.red} %</span></div></div>
          <p class="p" style="font-size:11px">Sur une page, le rouge ne dépasse pas un dixième de la surface : un bouton, un carré, un mot. Seule exception, voulue : un aplat rouge plein cadre (le menu, un bandeau), où l'encre devient l'accent.</p>
        </div>
      </div>
    </div>`,
  });
}

function neutralPanel(mode, title) {
  const t = theme[mode];
  const isNew = { light: ['textFaint'], dark: ['surface', 'border', 'textMuted', 'textFaint', 'accent', 'onAccent'] }[mode];
  const rows = [
    ['bg', 'Fond', ''],
    ['surface', 'Surface (carte, panneau)', ''],
    ['border', 'Bordure, filet intérieur', ''],
    ['borderStrong', 'Filet fort', ''],
    ['text', 'Texte', 'bg'],
    ['textMuted', 'Texte secondaire', 'bg'],
    ['textFaint', 'Texte discret (18 px et plus)', 'bg'],
    ['accent', 'Accent', 'bg'],
    ['onAccent', "Texte sur l'accent", 'accent'],
  ]
    .map(
      ([k, role, against]) =>
        `<tr><td style="width:30px"><span class="sw" style="background:${t[k]}"></span></td><td>${role}${isNew.includes(k) ? NEW : ''}</td><td class="mono">${t[k]}</td><td class="mono" style="opacity:.7">${rgb(t[k])}</td><td class="mono" style="text-align:right">${against ? ratio(t[k], t[against]) : ''}</td></tr>`,
    )
    .join('');
  return `<div class="col" style="background:${t.bg};color:${t.text};padding:14px;${mode === 'light' ? `border:1px solid ${t.border};` : ''}--rule:${t.border}">
    <p class="h2">${title}</p>
    <table style="margin-top:10px"><thead><tr><th></th><th>Rôle</th><th>HEX</th><th>RGB</th><th style="text-align:right;padding-right:0">Contraste</th></tr></thead><tbody>${rows}</tbody></table>
    <div style="margin-top:auto;background:${t.surface};padding:12px;display:flex;justify-content:space-between;align-items:flex-end;gap:16px">
      <div><p class="label" style="color:${t.textMuted}">( 1 – 6 ) &nbsp;Productivité</p><p class="sub" style="margin-top:4px">Project Organizer</p><p style="color:${t.textMuted};font-size:11px;margin-top:3px;max-width:34ch">Le texte secondaire reste lisible ; le texte discret ne sert qu'aux grands corps.</p></div>
      <span style="background:${t.accent};color:${t.onAccent};font-weight:600;font-size:10px;letter-spacing:.06em;text-transform:uppercase;padding:9px 14px;white-space:nowrap">Asset Store</span>
    </div>
  </div>`;
}

export function colourNeutrals() {
  return sheet({
    section: 2,
    title: 'Clair et sombre',
    lead: `Deux thèmes, les mêmes rôles. Le site passe de l'un à l'autre en fin de page. ${NEW} <span class="label" style="vertical-align:3px">= nouveau</span>`,
    body: `${neutralPanel('light', 'Thème clair')}${neutralPanel('dark', 'Thème sombre')}`,
  });
}

const FN = { success: ['Succès', 'valider', 'Export terminé : 42 fichiers.'], warning: ['Attention', 'alerte', '3 dossiers seront déplacés.'], error: ['Erreur', 'erreur', 'Le dossier cible est introuvable.'], info: ['Info', 'info', 'Aperçu : rien n\'est encore écrit.'] };
export const helpbox = (mode, kind, text, bgOverride) => {
  const f = functional[mode][kind];
  const [name, glyph, sample] = FN[kind];
  return `<div style="background:${bgOverride ?? f.bg};border-left:2px solid ${f.fg};padding:8px 10px;display:flex;gap:8px;align-items:flex-start;color:${f.fg}">${ico(glyph, 16)}<div style="min-width:0"><p style="font-weight:600;font-size:11px;line-height:1.3">${name}</p><p style="font-size:11px;line-height:1.3;color:${theme[mode].text}">${text ?? sample}</p></div></div>`;
};

export function colourFunctional() {
  const cell = (mode, kind) => {
    const f = functional[mode][kind];
    const t = theme[mode];
    return `<div style="display:flex;flex-direction:column;gap:8px;min-width:0">
      ${helpbox(mode, kind)}
      <div style="display:flex;gap:8px;align-items:center"><span class="sw" style="background:${f.fg}"></span><div><p class="mono">${f.fg}</p><p class="mono" style="opacity:.65">RGB ${rgb(f.fg)}</p></div></div>
      <div style="display:flex;gap:8px;align-items:center"><span class="sw" style="background:${f.bg}"></span><div><p class="mono">${f.bg}</p><p class="mono" style="opacity:.65">fond teinté</p></div></div>
      <p class="label" style="opacity:.7">${ratio(f.fg, t.bg)} sur le fond · ${ratio(f.fg, unity[mode].editor.window)} dans Unity</p>
    </div>`;
  };
  const panel = (mode, title) =>
    `<div style="background:${theme[mode].bg};color:${theme[mode].text};padding:14px;flex:1;display:flex;flex-direction:column;${mode === 'light' ? `border:1px solid ${theme.light.border};` : ''}">
      <p class="label" style="opacity:.7;margin-bottom:10px">${title}</p>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px">${Object.keys(FN).map((k) => cell(mode, k)).join('')}</div></div>`;
  return sheet({
    section: 2,
    title: 'Les fonctionnelles',
    lead: `Quatre messages, quatre couleurs, calmes comme le reste. ${tagNew}`,
    body: `<div class="col" style="gap:12px;flex:3.1">${panel('light', 'Thème clair')}${panel('dark', 'Thème sombre')}</div>
    <div class="col" style="flex:1;gap:0">
      <div style="border-top:1px solid currentColor;padding:10px 0"><p class="label sq">Jamais la couleur seule</p><p class="p" style="margin-top:5px;font-size:11.5px">Chaque message porte une icône et un mot. La couleur confirme, elle n'informe pas à elle seule.</p></div>
      <div style="border-top:1px solid currentColor;padding:10px 0"><p class="label sq">L'erreur n'est pas le rouge</p><p class="p" style="margin-top:5px;font-size:11.5px">Le rouge de la marque dit « ici ». L'erreur est un carmin, plus froid : un bouton principal ne doit jamais ressembler à une alerte.</p></div>
      <div style="border-top:1px solid currentColor;padding:10px 0"><p class="label sq">Lisibles partout</p><p class="p" style="margin-top:5px;font-size:11.5px">Chaque couleur dépasse 4,5:1 sur le fond de son thème, sur sa version teintée, et sur le gris de l'éditeur Unity correspondant.</p></div>
      <div style="border-top:1px solid currentColor;padding:10px 0"><p class="label sq">Le fond teinté</p><p class="p" style="margin-top:5px;font-size:11.5px">14 % de la couleur posés sur le fond. Un filet de 2 px, à gauche, dans la couleur pleine.</p></div>
    </div>`,
  });
}

export function colourUnity() {
  const mock = (mode) => {
    const e = unity[mode].editor;
    const b = unity[mode].brand;
    return `<div style="background:${e.window};color:${e.text};flex:1;display:flex;flex-direction:column;min-width:0">
      <div style="background:${b.header};color:${b.onHeader};height:34px;display:flex;align-items:center;gap:9px;padding:0 10px">${L(symbol(b.onHeader), 16)}<span style="font-family:Anton;font-size:17px;text-transform:uppercase;line-height:1">Project Organizer</span><span class="label" style="margin-left:auto;opacity:.6">JulesTools</span></div>
      <div style="padding:10px;display:flex;flex-direction:column;gap:8px;font-size:11px">
        <div style="display:flex;gap:8px;align-items:center"><span style="background:${b.accent};color:${b.onAccent};padding:6px 12px;font-weight:600">Organiser</span><span style="background:${e.button};padding:6px 12px;border:1px solid ${e.border}">Aperçu</span>
          <span style="margin-left:auto;display:flex;align-items:center;gap:6px;color:${b.accentGraphic}">${L(symbol(b.accentGraphic), 18)}<span class="label">${ratio(b.accentGraphic, e.window)}</span></span></div>
        <div style="background:${e.inset};border:1px solid ${e.border};padding:5px 8px;outline:2px solid ${b.focus};outline-offset:1px" class="mono">Assets/Scripts</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px">${['success', 'warning', 'error', 'info'].map((k) => `<span style="color:${b[k]};display:flex;align-items:center;gap:5px">${ico(FN[k][1], 13)}${FN[k][0]} <span class="mono" style="opacity:.8;margin-left:auto">${ratio(b[k], e.window)}</span></span>`).join('')}</div>
      </div></div>`;
  };
  const row = (role, d, l, v = '') => `<tr><td>${role}</td><td class="mono" style="opacity:.7">${v}</td><td><span class="sw" style="background:${d}"></span> <span class="mono">${d}</span></td><td><span class="sw" style="background:${l}"></span> <span class="mono">${l}</span></td></tr>`;
  const [d, l] = [unity.dark, unity.light];
  return sheet({
    section: 2,
    title: "Dans l'éditeur Unity",
    lead: `La fenêtre garde les gris de l'éditeur. La marque arrive par l'en-tête, l'accent et les messages. ${tagNew}`,
    body: `<div class="col" style="flex:1.25">
      <table><thead><tr><th>Rôle</th><th>Variable</th><th>Thème sombre</th><th>Thème clair</th></tr></thead><tbody>
        ${row("En-tête de l'outil", d.brand.header, l.brand.header, '--jt-header')}
        ${row("Texte de l'en-tête", d.brand.onHeader, l.brand.onHeader, '--jt-on-header')}
        ${row('Bouton principal', d.brand.accent, l.brand.accent, '--jt-accent')}
        ${row('Texte du bouton principal', d.brand.onAccent, l.brand.onAccent, '--jt-on-accent')}
        ${row("Graphisme d'accent, focus", d.brand.accentGraphic, l.brand.accentGraphic, '--jt-accent-graphic')}
        ${['success', 'warning', 'error', 'info'].map((k) => row(FN[k][0], d.brand[k], l.brand[k], `--jt-${k}`)).join('')}
      </tbody></table>
      <p class="label mute" style="margin:12px 0 6px">Laissés à l'éditeur (valeurs indicatives, ne pas les coder en dur)</p>
      <table><tbody>
        ${row('Fond de fenêtre', d.editor.window, l.editor.window, '--unity-colors-window-background')}
        ${row('Texte', d.editor.text, l.editor.text, '--unity-colors-default-text')}
        ${row('Champ de saisie', d.editor.inset, l.editor.inset, '--unity-colors-input_field-background')}
        ${row('Bordure', d.editor.border, l.editor.border, '--unity-colors-default-border')}
      </tbody></table>
    </div>
    <div class="col" style="flex:1;gap:12px">
      ${mock('dark')}${mock('light')}
      <div class="note">Sur le gris sombre de l'éditeur, le rouge de base tombe à ${ratio(core.red, d.editor.window)} : trop peu pour un trait. Pour un pictogramme ou un focus, on prend le rouge vif (${ratio(core.redBright, d.editor.window)}). En aplat sous un texte papier, le rouge de base reste le même dans les deux thèmes.</div>
    </div>`,
  });
}

// ------------------------------------------------------------------ [III] typography
export function typeFamilies() {
  const f = font.family;
  const card = (body, name, meta, tag, cls = 'paper') => `<div class="tile ${cls}" style="padding:14px"><div class="stage" style="align-items:flex-start;flex-direction:column;justify-content:center">${body}</div><div class="cap rule-t"><span class="label">${name} ${tag}</span><span class="label" style="opacity:.65;text-align:right">${meta}</span></div></div>`;
  return sheet({
    section: 3,
    title: 'Les polices',
    lead: 'Une voix forte pour les titres, une voix calme pour le reste. Deux autres, en renfort.',
    body: `<div class="grid" style="grid-template-columns:1.25fr 1fr;grid-template-rows:1.15fr 1fr;flex:1">
      ${card(`<p style="font-family:Anton;font-size:92px;line-height:.86;text-transform:uppercase">Je fais<br>des jeux</p>`, f.display.name, 'Regular 400 · capitales uniquement · titres', tagOld)}
      ${card(
        `<p style="font-size:27px;line-height:1.12;letter-spacing:-.025em">Un jeu, une idée d'outil,<br>une jam à rejoindre ?</p>
        <p style="margin-top:12px;font-size:14px;display:flex;gap:14px;flex-wrap:wrap"><span style="font-weight:400">Regular 400</span><span style="font-weight:500">Medium 500</span><span style="font-weight:600">SemiBold 600</span><span style="font-weight:700">Bold 700</span></p>
        <p class="label" style="margin-top:10px;font-size:13px">Étiquette — largeur 62 % — Medium 500</p>`,
        f.text.name,
        'Variable : graisse et largeur · texte, interface',
        tagOld,
      )}
      ${card(
        `<p style="font-family:'JetBrains Mono';font-size:17px;line-height:1.5">Assets/JulesTools/Organizer.cs<br><span style="opacity:.6">0123456789 &nbsp;{ } ( ) [ ] =&gt; != ;</span></p>
        <p style="font-family:'JetBrains Mono';font-size:12px;margin-top:10px;display:flex;gap:14px"><span>Regular 400</span><span style="font-weight:700">Bold 700</span></p>`,
        f.mono.name,
        'Code, chemins de fichiers, valeurs alignées',
        tagNew,
        '',
      )}
      ${card(`<p style="font-family:Newsreader;font-style:italic;font-size:30px;line-height:1.15">L'astronome est parti.<br>Ses pages sont restées.</p>`, f.editorial.name, "Italique · l'accroche des pages de jeu, rien d'autre", tagOld, '')}
    </div>`,
  });
}

export function typeScale() {
  const fam = { display: 'Anton', text: 'Archivo', mono: 'JetBrains Mono', editorial: 'Newsreader' };
  const names = { display: 'Géant', h1: 'H1', h2: 'H2', h3: 'H3', bodyLarge: 'Corps large', body: 'Corps', caption: 'Légende', label: 'Étiquette', mono: 'Mono' };
  const sample = { display: 'Outils', h1: 'Tous les jeux', h2: 'Titre de section', h3: "Un sous-titre, ou le chapeau d'une page", bodyLarge: 'Développeur de jeux, Unity et C#. Dix jeux, dont quatre jouables ici.', body: "Restructurez d'un clic votre dossier Assets pour obtenir une arborescence propre.", caption: 'Fig. 1 — la main d\'abord : un poing tendu couvre dix degrés.', label: '( 2 – 6 ) Productivité — 5 000+ téléchargements', mono: 'Assets/JulesTools/Editor/OrganizerWindow.cs' };
  const rows = Object.entries(font.style)
    .map(([k, s]) => {
      const style = `font-family:'${fam[s.family]}';font-size:${Math.min(s.size, 96)}px;line-height:${Math.max(s.lineHeight, 1.04)};letter-spacing:${s.letterSpacing}em;font-weight:${s.weight};${s.stretch ? `font-stretch:${s.stretch}%;` : ''}${s.uppercase ? 'text-transform:uppercase;' : ''}`;
      return `<tr><td style="width:84px;padding:5px 10px 5px 0"><b>${names[k]}</b></td><td style="padding:5px 10px 5px 0;white-space:nowrap;overflow:hidden;max-width:560px"><span style="${style};display:block">${sample[k]}</span></td><td class="mono" style="width:150px">${fam[s.family]} ${s.weight}${s.stretch ? `, ${s.stretch} %` : ''}</td><td class="mono" style="width:104px">${s.size} / ${String(s.lineHeight).replace('.', ',')}</td><td class="mono" style="width:70px">${s.letterSpacing ? String(s.letterSpacing).replace('.', ',') + ' em' : '0'}</td></tr>`;
    })
    .join('');
  return sheet({
    section: 3,
    title: "L'échelle",
    lead: `Neuf styles, pas un de plus. Les tailles sont en pixels, pour les documents, les images et les outils. ${tagNew}`,
    body: `<div class="col"><table><thead><tr><th>Style</th><th>Exemple, à taille réelle</th><th>Police, graisse</th><th>Taille / interligne</th><th>Approche</th></tr></thead><tbody>${rows}</tbody></table>
    <div style="display:flex;gap:24px;margin-top:auto;padding-top:10px">
      <p class="note" style="flex:1">Sur le site, les titres en Anton sont fluides : ils suivent la largeur de l'écran, de 54 à 150 px pour un titre de page, jusqu'à 460 px pour un mot géant. L'interlignage reste celui de ce tableau.</p>
      <p class="note" style="flex:1">Anton ne s'emploie qu'en capitales et jamais sous 20 px. Les étiquettes sont toujours en capitales, en Archivo resserré à 62 %.</p>
    </div></div>`,
  });
}

export function typeLicence() {
  const rows = [
    ['Anton', 'The Anton Project Authors, 2020', 'Anton-Regular.ttf'],
    ['Archivo', 'The Archivo Project Authors (Omnibus-Type), 2020', 'Archivo[wdth,wght].ttf, et son italique'],
    ['JetBrains Mono', 'The JetBrains Mono Project Authors, 2020', 'JetBrainsMono[wght].ttf, et son italique'],
    ['Newsreader', 'The Newsreader Project Authors (Production Type), 2020', 'Newsreader[opsz,wght].ttf, et son italique'],
  ]
    .map(([n, c, f]) => `<tr><td><b>${n}</b></td><td>${c}</td><td>SIL Open Font License 1.1</td><td class="mono">${f}</td></tr>`)
    .join('');
  const li = (cls, t) => `<p class="${cls}" style="padding:4px 0;font-size:11.5px">${t}</p>`;
  return sheet({
    section: 3,
    title: 'Les licences',
    lead: 'Les quatre polices sont libres (OFL 1.1). On peut les embarquer dans un asset vendu, à trois conditions.',
    body: `<div class="col">
      <table><thead><tr><th>Police</th><th>Auteurs</th><th>Licence</th><th>Fichiers fournis dans polices/</th></tr></thead><tbody>${rows}</tbody></table>
      <div style="display:flex;gap:24px;margin-top:18px;flex:1;min-height:0">
        <div style="flex:1"><p class="label sq" style="border-top:1px solid currentColor;padding-top:10px;margin-bottom:6px">Ce que la licence permet</p>
          ${li('yes', "Utiliser les polices dans un produit commercial, sans rien payer.")}
          ${li('yes', "Les livrer dans un paquet vendu : fichier de police, ou Font Asset généré dans Unity.")}
          ${li('yes', 'Les modifier ou en tirer une version dérivée (un atlas, une graisse figée).')}
          <p class="label sq" style="border-top:1px solid currentColor;padding-top:10px;margin:14px 0 6px">Ce qu'elle interdit</p>
          ${li('nope', 'Vendre la police seule, comme produit.')}
          ${li('nope', "Placer une version modifiée sous une autre licence : elle reste sous OFL.")}
        </div>
        <div style="flex:1"><p class="label sq" style="border-top:1px solid currentColor;padding-top:10px;margin-bottom:6px">Dans un outil vendu sur l'Asset Store</p>
          <p class="p" style="font-size:11.5px"><b>1.</b> Copier le fichier <span class="mono">OFL.txt</span> de chaque police embarquée à côté d'elle dans le paquet.</p>
          <p class="p" style="font-size:11.5px;margin-top:5px"><b>2.</b> Les déclarer dans le fichier <span class="mono">Third-Party Notices.txt</span> du paquet : nom, auteurs, licence.</p>
          <p class="p" style="font-size:11.5px;margin-top:5px"><b>3.</b> Ne pas renommer une version modifiée avec un nom réservé par ses auteurs. Aucune de ces quatre polices n'en déclare.</p>
          <p class="label sq" style="border-top:1px solid currentColor;padding-top:10px;margin:14px 0 6px">Le plus simple, dans l'éditeur</p>
          <p class="p" style="font-size:11.5px">Un outil d'éditeur se lit mieux dans la police de l'éditeur. La recommandation : garder celle d'Unity pour le texte courant, et n'embarquer qu'Anton, pour le nom de l'outil dans son en-tête. Un seul fichier, 170 Ko.</p>
        </div>
      </div>
      <p class="note" style="margin-top:10px">Ceci résume la licence, sans la remplacer : en cas de doute, c'est le texte de <span class="mono">OFL.txt</span> qui fait foi. Les fichiers viennent du dépôt officiel Google Fonts, le 5 décembre 2026.</p>
    </div>`,
  });
}

// ------------------------------------------------------------------ [IV] graphic elements
export function icons() {
  const grid = [];
  for (let i = 0; i <= 16; i += 1) grid.push(`<path d="M${i} 0V16M0 ${i}H16" stroke="${core.ink}" stroke-width="0.03" opacity="${i === 0 || i === 16 ? 0.8 : 0.3}"/>`);
  const big = `<svg viewBox="-0.5 -0.5 17 17" style="height:100%;width:auto;color:${core.ink}">${grid.join('')}<rect x="1" y="1" width="14" height="14" fill="none" stroke="${core.red}" stroke-width="0.06" stroke-dasharray="0.3 0.2"/>${ICONS.sortir}</svg>`;
  const set = Object.keys(ICONS)
    .map((n) => `<div style="display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 0;border:1px solid ${theme.light.border}">${ico(n, 36)}<span class="label mute">${n}</span></div>`)
    .join('');
  const spec = [
    ['Grille', `${icon.grid} × ${icon.grid} px, ${icon.padding} px de marge`],
    ['Trait', `${icon.stroke} px, constant`],
    ['Extrémités', 'Carrées'],
    ['Angles', 'Vifs, jamais arrondis'],
    ['Formes pleines', 'Triangles et carrés seulement'],
    ['Couleur', 'Celle du texte voisin'],
    ['Courbes', 'Aucune : pas de cercle'],
  ]
    .map(([a, b]) => `<tr><td style="width:110px" class="mute">${a}</td><td><b>${b}</b></td></tr>`)
    .join('');
  return sheet({
    section: 4,
    title: 'Les icônes',
    lead: `Dessinées au trait, à angles vifs, comme le symbole. Jamais d'emoji. ${tagNew}`,
    body: `<div class="col" style="flex:0 0 300px"><div class="tile paper" style="flex:1;padding:14px"><div class="stage">${big}</div><div class="cap rule-t"><span class="label">« Sortir », sur sa grille</span><span class="label mute">× 18</span></div></div></div>
    <div class="col" style="flex:1"><div class="grid" style="grid-template-columns:repeat(6,1fr)">${set}</div>
      <div style="display:flex;gap:24px;margin-top:16px;flex:1;min-height:0">
        <table style="flex:1;align-self:flex-start"><tbody>${spec}</tbody></table>
        <div style="flex:1;display:flex;flex-direction:column;gap:8px">
          <p class="p" style="font-size:11.5px">Le site ne dessine aujourd'hui que deux signes, « lire » et « sortir » ${tagOld}. Cette famille les prolonge avec les mêmes règles, pour les outils.</p>
          <p class="p" style="font-size:11.5px">Une flèche de direction est un triangle plein, comme dans le symbole. Une flèche d'action (sortir, descendre) est au trait.</p>
          <p class="note" style="margin-top:auto">Tailles d'usage : 16 px dans une interface, 24 px à côté d'un titre. Entre les deux, on ne redessine pas : on agrandit.</p>
        </div>
      </div>
    </div>`,
  });
}

export function shapes() {
  const t = (art, name, use, cls = 'paper', extra = '') => `<div class="tile ${cls}" style="padding:12px;${extra}"><div class="stage">${art}</div><div class="cap rule-t"><span class="label">${name}</span><span class="label" style="opacity:.65;text-align:right">${use}</span></div></div>`;
  const half = (part) => `<svg viewBox="${part === 'l' ? '0 0 15 30' : '15 0 15 30'}" style="height:100%;width:auto"><path d="${MARK}" fill="${core.ink}" fill-rule="evenodd"/></svg>`;
  return sheet({
    section: 4,
    title: 'Formes et motifs',
    lead: `Six gestes qui reviennent partout. Ils suffisent à reconnaître la marque sans logo. ${tagOld}`,
    body: `<div class="grid" style="grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 1fr;flex:1">
      ${t(`<div style="align-self:stretch;width:100%;display:flex;flex-direction:column;justify-content:center;gap:10px;padding:0 8px"><p class="label sq" style="font-size:13px">À l'image : Feel, 2026</p><p class="label sq" style="font-size:13px">En développement</p><p class="label sq" style="font-size:13px">Prix du jury</p></div>`, 'Le carré rouge', `${shape.square} px, devant une étiquette`)}
      ${t(`<svg viewBox="4 3 30 22" style="position:absolute;inset:0;width:100%;height:100%" preserveAspectRatio="xMidYMid slice"><path d="${MARK}" fill="${core.red}" fill-rule="evenodd"/></svg>`, 'La croix géante', 'Cadrée, elle sort de la page')}
      ${t(`<div style="display:flex;height:74%;gap:0;align-items:stretch">${half('l')}<div style="width:120px;background:url(${SHOTS}/feel/02-800.webp) center/cover"></div>${half('r')}</div>`, 'Le volet', "Le symbole s'ouvre sur une image")}
      ${t(`<p style="font-family:Anton;font-size:150px;line-height:.8;text-transform:uppercase;position:absolute;left:-4px;bottom:-12px;white-space:nowrap">Outils</p>`, 'Le mot géant', 'Un seul mot, en Anton, à fond perdu')}
      ${t(`<div style="position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);background:${core.red};color:${core.ink};padding:8px 0;white-space:nowrap;display:flex;align-items:center;gap:12px;font-family:Anton;font-size:38px;text-transform:uppercase;line-height:1"><span style="margin-left:-60px">jules.gilli@live.fr</span>${L(symbol(core.ink), 26)}<span>jules.gilli@live.fr</span>${L(symbol(core.ink), 26)}</div>`, 'Le bandeau', 'Rouge, défilant, ponctué du symbole', 'ink')}
      ${t(`<div style="align-self:stretch;width:100%;display:flex;flex-direction:column;justify-content:center;gap:6px;padding:0 8px"><p style="font-family:Anton;font-size:46px;line-height:1;text-transform:uppercase;display:flex;justify-content:space-between"><span>[II]</span><span>Jeux</span></p><p class="label" style="font-size:13px;display:flex;justify-content:space-between"><span>( 2 – 6 )</span><span>+ Jeux</span><span>Jour / Nuit</span></p></div>`, 'La numérotation', 'Chiffres romains entre crochets, compteurs entre parenthèses')}
    </div>`,
  });
}

export function surfaces() {
  const spec = [
    ['Arrondi', `${shape.radius} px, partout`],
    ['Ombre', 'Aucune'],
    ['Dégradé', 'Aucun'],
    ['Filet', `${shape.border.hairline} px, couleur du texte`],
    ['Filet intérieur', `${shape.border.hairline} px, couleur « bordure »`],
    ['Focus clavier', `${shape.focusRing.width} px rouge, à ${shape.focusRing.offset} px`],
    ['Carte', 'Aplat « carte », sans bordure'],
  ]
    .map(([a, b]) => `<tr><td style="width:110px" class="mute">${a}</td><td><b>${b}</b></td></tr>`)
    .join('');
  const btn = (bg, fg, text, extra = '') => `<span style="display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px;background:${bg};color:${fg};font-weight:600;font-size:11px;letter-spacing:.06em;text-transform:uppercase;${extra}">${text}</span>`;
  const shot = (src, chip, extra = '') => `<div style="position:relative;flex:1;min-height:0;overflow:hidden;${extra}"><img src="${SHOTS}/${src}" style="width:100%;height:100%;object-fit:cover;display:block"><span style="position:absolute;left:8px;top:8px;background:${core.paper};color:${core.ink};padding:3px 7px" class="label">${chip}</span></div>`;
  return sheet({
    section: 4,
    title: 'Surfaces et visuels',
    lead: `Des aplats, des filets d'un pixel, des captures brutes. Rien qui brille. ${tagOld}`,
    body: `<div class="col" style="flex:1">
      <table><tbody>${spec}</tbody></table>
      <div class="tile paper" style="margin-top:12px;flex:1;gap:12px;justify-content:center">
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">${btn(core.red, core.paper, `Jouer ici ${ico('lire', 11)}`)}${btn('transparent', core.ink, `Asset Store ${ico('sortir', 11)}`, `box-shadow:inset 0 0 0 1px ${core.ink}`)}${btn(core.ink, core.paper, 'Menu', `outline:${shape.focusRing.width}px solid ${core.red};outline-offset:${shape.focusRing.offset}px`)}</div>
        <div style="display:flex;gap:10px;align-items:stretch">
          <div style="background:${core.card};padding:10px;flex:1"><p class="label">( 1 – 6 ) &nbsp;Utilitaires</p><p class="sub" style="margin-top:8px">Class Diagram Generator</p><p style="font-family:Anton;font-size:34px;line-height:1;margin-top:12px">6 000+</p></div>
          <div style="flex:1;border-top:1px solid ${core.ink}"><div class="row"><span class="label mute">Rôle</span><span style="margin-left:auto">Solo</span></div><div class="row"><span class="label mute">Moteur</span><span style="margin-left:auto">Unity · C#</span></div><div class="row"><span class="label mute">Année</span><span style="margin-left:auto">2026</span></div></div>
        </div>
      </div>
    </div>
    <div class="col" style="flex:1.15;gap:10px">
      <p class="label sq" style="border-top:1px solid currentColor;padding-top:10px">Le style des visuels</p>
      <div style="display:flex;gap:10px;flex:1;min-height:0">${shot('feel/02-800.webp', 'Feel')}${shot('hello-garden/01-800.webp', 'En développement')}</div>
      <div style="display:flex;gap:18px">
        <div style="flex:1">${['Capture réelle du jeu ou de l\'outil, plein cadre.', 'Une étiquette papier, en haut à gauche.', "Sous un titre : un voile d'encre à 55 %."].map((s) => `<p class="yes" style="font-size:11.5px;padding:3px 0">${s}</p>`).join('')}</div>
        <div style="flex:1">${['Écran incliné, maquette de téléphone ou d\'ordinateur.', 'Ombre portée, reflet, coins arrondis.', 'Image de banque, illustration générique.'].map((s) => `<p class="nope" style="font-size:11.5px;padding:3px 0">${s}</p>`).join('')}</div>
      </div>
    </div>`,
  });
}

