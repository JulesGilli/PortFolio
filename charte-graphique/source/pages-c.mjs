// Layout, motion, applications, resources. The application artboards are also exported as PNG templates.
import { core, theme, unity, functional, space, layout, motion, VERSION } from './tokens.mjs';
import { MARK, INKS, horizontal, stacked, symbol, tile } from './logos.mjs';
import { sheet, L, tagOld, tagNew, SHOTS } from './pages-a.mjs';
import { ico } from './pages-b.mjs';

const fr = (n) => String(n).replace('.', ',');

// ------------------------------------------------------------------ [V] layout
export function layoutPage() {
  const bars = Object.entries(space)
    .map(([k, v]) => `<div style="display:flex;align-items:center;gap:10px;padding:3px 0"><span class="mono" style="width:54px">space-${k}</span><span style="display:inline-block;height:12px;width:${v * 1.6}px;background:${core.ink}"></span><span class="mono mute">${v} px</span></div>`)
    .join('');
  const wire = `<div style="position:relative;aspect-ratio:16/10;flex:none;background:${core.ink};color:${core.paper};overflow:hidden">
      <img src="${SHOTS}/feel/01-800.webp" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.45">
      <div style="position:absolute;inset:0;padding:10px 12px;display:flex;flex-direction:column">
        <div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center"><span style="font-family:Anton;font-size:15px;text-transform:uppercase">Jules Gilli</span>${L(symbol(core.paper), 20)}<span style="text-align:right;font-size:10px">Contact &nbsp; Menu</span></div>
        <div style="flex:1;display:flex;align-items:center;justify-content:center;gap:26px"><span style="font-size:8.5px;max-width:14ch">Développeur de jeux<br>Unity · C#</span><p style="font-family:Anton;font-size:62px;line-height:.86;text-transform:uppercase;text-align:center;white-space:nowrap">Je fais<br>des jeux</p><span style="font-size:8.5px;max-width:16ch;text-align:right">10 jeux, dont 4 jouables dans cette page</span></div>
        <div style="display:flex;justify-content:space-between" class="label"><span class="sq" style="font-size:8px">À l'image : Feel, 2026</span><span style="font-size:8px">Entrer dans le musée</span></div>
      </div>
      ${[['left:12px;top:0;bottom:0;width:0;border-left:1px dashed', ''], ['right:12px;top:0;bottom:0;width:0;border-left:1px dashed', '']].map(([s]) => `<div style="position:absolute;${s} ${core.redBright}"></div>`).join('')}
    </div>`;
  const rule = (n, t, d) => `<div style="display:flex;gap:10px;padding:7px 0;border-top:1px solid ${theme.light.border}"><span class="h2" style="font-size:18px;width:26px">${n}</span><p class="p" style="font-size:11.5px"><b>${t}.</b> ${d}</p></div>`;
  return sheet({
    section: 5,
    title: 'Mise en page',
    lead: `Une échelle d'espacements, une marge étroite, et beaucoup de vide autour des titres. ${tagOld}`,
    body: `<div class="col" style="flex:0 0 250px">
      <p class="label sq" style="border-top:1px solid currentColor;padding-top:10px;margin-bottom:8px">Espacements</p>${bars}
      <p class="label sq" style="border-top:1px solid currentColor;padding-top:10px;margin:14px 0 8px">Repères</p>
      <table><tbody>
        <tr><td class="mute">Marge de page</td><td><b>${layout.pagePadding.desktop} px</b> (${layout.pagePadding.mobile} sur mobile)</td></tr>
        <tr><td class="mute">Entre deux cartes</td><td><b>${layout.gap} px</b></td></tr>
        <tr><td class="mute">Dans une carte</td><td><b>16 px</b></td></tr>
        <tr><td class="mute">En-tête</td><td><b>${layout.headerHeight.desktop} px</b> (${layout.headerHeight.mobile} sur mobile)</td></tr>
        <tr><td class="mute">Entre deux sections</td><td><b>14 à 22 %</b> de l'écran</td></tr>
      </tbody></table>
    </div>
    <div class="col" style="flex:1.7;gap:8px">${wire}<p class="label mute">La couverture du site : marge de ${layout.pagePadding.desktop} px (en pointillé), tout le reste est suspendu aux bords.</p></div>
    <div class="col" style="flex:1">
      ${rule('1', 'Le nom à gauche, le symbole au centre', "Dans un en-tête, le nom en Anton s'aligne à gauche, le symbole seul se place au milieu, les actions à droite.")}
      ${rule('2', 'Un titre, pas deux', "Une seule ligne en Anton par écran ou par image. Elle est centrée, ou collée au bord gauche.")}
      ${rule('3', 'Les étiquettes aux angles', 'Les informations secondaires vont dans les coins, en petites capitales. Le centre reste libre.')}
      ${rule('4', "Le vide est l'ornement", "Entre deux blocs, on préfère un grand blanc à un filet, et un filet à un cadre.")}
      ${rule('5', 'Aligné, jamais incliné', 'Tout est horizontal ou vertical. Les blocs se touchent par leurs bords, sans se chevaucher.')}
    </div>`,
  });
}

// ------------------------------------------------------------------ [VI] motion
export function motionPage() {
  const curve = ([x1, y1, x2, y2]) =>
    `<svg viewBox="-4 -14 108 128" style="width:100%;height:auto"><rect x="0" y="0" width="100" height="100" fill="none" stroke="${theme.light.border}" stroke-width="0.6"/><path d="M0 100L100 0" stroke="${theme.light.border}" stroke-width="0.6" stroke-dasharray="2 2"/><path d="M0 100C${x1 * 100} ${100 - y1 * 100} ${x2 * 100} ${100 - y2 * 100} 100 0" fill="none" stroke="${core.red}" stroke-width="2.4" stroke-linecap="square"/><rect x="-3" y="97" width="6" height="6" fill="${core.ink}"/><rect x="97" y="-3" width="6" height="6" fill="${core.ink}"/></svg>`;
  const names = { inOut: 'Coupe', out: 'Sortie', linear: 'Linéaire', standard: 'Fondu' };
  const easings = Object.entries(motion.easing)
    .map(([k, e]) => `<div style="flex:1;min-width:0">${curve(e.value)}<p class="label" style="margin-top:2px">${names[k]}</p><p class="mono" style="font-size:8.5px;opacity:.7">${e.value.map(fr).join(' · ')}</p><p style="font-size:10.5px;line-height:1.3;margin-top:3px">${e.use}</p></div>`)
    .join('');
  const max = 1400;
  const durations = Object.values(motion.duration)
    .map((d) => `<div style="display:flex;align-items:center;gap:10px;padding:3.5px 0"><span class="mono" style="width:54px;text-align:right">${d.ms} ms</span><span style="display:inline-block;height:10px;width:${(d.ms / max) * 150}px;background:${core.ink};flex:none"></span><span style="font-size:11px">${d.use}</span></div>`)
    .join('');
  const half = (part, color) => `<svg viewBox="${part === 'l' ? '0 0 15 30' : '15 0 15 30'}" style="height:100%;width:auto;flex:none"><path d="${MARK}" fill="${color}" fill-rule="evenodd"/></svg>`;
  const open = [0, 12, 34, 62]
    .map((gap) => `<div style="flex:1;height:54px;background:${core.ink};display:flex;align-items:center;justify-content:center"><div style="height:34px;display:flex">${half('l', core.paper)}<div style="width:${gap}px;background:url(${SHOTS}/feel/02-400.webp) center/cover"></div>${half('r', core.paper)}</div></div>`)
    .join('');
  const draw = [[0.92, 0.05], [0.95, 0.4], [0.98, 0.8], [1, 1]]
    .map(([s, o]) => `<div style="flex:1;height:54px;background:${core.night};display:flex;align-items:center;justify-content:center"><span style="height:36px;opacity:${o};transform:scale(${s})">${L(symbol(core.redBright, { outline: true }), 36)}</span></div>`)
    .join('');
  return sheet({
    section: 6,
    title: 'Motion',
    lead: `Le mouvement révèle, puis s'arrête. Rien ne rebondit, rien ne tourne en boucle sauf un bandeau. ${tagOld}`,
    body: `<div class="col" style="flex:1.1">
      <p class="label sq" style="border-top:1px solid currentColor;padding-top:10px;margin-bottom:8px">Quatre courbes</p>
      <div style="display:flex;gap:14px">${easings}</div>
      <p class="label sq" style="border-top:1px solid currentColor;padding-top:10px;margin:14px 0 6px">Durées types</p>${durations}
      <p class="mono mute" style="margin-top:6px;font-size:9.5px">Décalage entre deux éléments : ${motion.stagger.line} ms par ligne, ${motion.stagger.letter} ms par lettre, ${motion.stagger.word} ms par mot.</p>
    </div>
    <div class="col" style="flex:1">
      <p class="label sq" style="border-top:1px solid currentColor;padding-top:10px;margin-bottom:8px">Le logo s'ouvre</p>
      <div style="display:flex;gap:6px">${open}</div>
      <p class="p" style="font-size:11px;margin-top:6px">Le symbole se fend en deux et s'écarte sur l'image : 800 ms, courbe « coupe ». À l'envers, il se referme pour conclure une vidéo.</p>
      <p class="label sq" style="border-top:1px solid currentColor;padding-top:10px;margin:14px 0 8px">Le logo se trace</p>
      <div style="display:flex;gap:6px">${draw}</div>
      <p class="p" style="font-size:11px;margin-top:6px">En contour rouge, il passe de 92 % à 100 % de sa taille en apparaissant : 1 400 ms, courbe « sortie ».</p>
      <p class="label sq" style="border-top:1px solid currentColor;padding-top:10px;margin:14px 0 6px">Les transitions</p>
      <p class="p" style="font-size:11px"><b>Les titres montent</b> de sous un masque, ligne après ligne. <b>Les volets</b> (menu, lecteur) glissent d'un bord, sans fondu. <b>Les couleurs</b> changent en fondu, jamais les positions en même temps.</p>
      <p class="note" style="margin-top:auto">Si le lecteur demande moins de mouvement (réglage du système), tout apparaît d'un coup : aucune animation n'est indispensable pour comprendre.</p>
    </div>`,
  });
}

// ------------------------------------------------------------------ artboards
/** A fixed-size artboard, designed at `dw` wide and scaled to its real pixel size `w` x `h`. */
function board(name, w, h, dw, inner, bg = core.paper) {
  const dh = (h * dw) / w;
  return { name, w, h, html: `<div style="width:${w}px;height:${h}px;overflow:hidden;background:${bg}"><div style="zoom:${w / dw};width:${dw}px;height:${dh}px;position:relative;overflow:hidden;font-family:Archivo,sans-serif;line-height:1.3">${inner}</div></div>` };
}
/** The artboard shown `width` px wide on a page. */
const show = (b, width) => `<div style="width:${width}px;height:${(width * b.h) / b.w}px;flex:none;overflow:hidden"><div style="zoom:${width / b.w}">${b.html}</div></div>`;

const A = (size, lh = 0.86) => `font-family:Anton,sans-serif;font-size:${size}px;line-height:${lh};text-transform:uppercase;font-weight:400`;
const LABEL = (size) => `font-stretch:62%;font-weight:500;font-size:${size}px;letter-spacing:.01em;text-transform:uppercase;line-height:1.2`;
const sq = (size, color = core.red) => `<span style="display:inline-block;width:${size}px;height:${size}px;background:${color};margin-right:${size}px"></span>`;

/** A JulesTools editor window, in the Editor's dark or light skin. Designed at 860 x 520. */
const UI = {
  fr: { tabs: ['Analyse', 'Règles', 'Aperçu'], filter: 'Filtrer', source: 'Source', folder: 'Dossier', target: 'Destination', options: 'Options', checks: ['Trier par type de fichier', 'Conserver les fichiers .meta', 'Inclure les dossiers Plugins'], info: "Aperçu : rien n'est encore écrit.", preview: 'Aperçu — 42 fichiers, 5 dossiers', files: 'fichiers', warn: '3 fichiers portent le même nom et seront renommés.', ok: 'Aucune référence cassée détectée.', ready: 'Prêt. Annulable avec Ctrl+Z.', cancel: 'Annuler', go: 'Organiser' },
  en: { tabs: ['Scan', 'Rules', 'Preview'], filter: 'Filter', source: 'Source', folder: 'Folder', target: 'Target', options: 'Options', checks: ['Sort by file type', 'Keep .meta files', 'Include Plugins folders'], info: 'Preview: nothing is written yet.', preview: 'Preview — 42 files, 5 folders', files: 'files', warn: '3 files share a name and will be renamed.', ok: 'No broken reference found.', ready: 'Ready. Undo with Ctrl+Z.', cancel: 'Cancel', go: 'Organize' },
};
export function toolWindow(mode, { w = 860, h = 520, lang = 'fr' } = {}) {
  const T = UI[lang];
  const e = unity[mode].editor;
  const b = unity[mode].brand;
  const f = functional[mode];
  const ui = `font-family:Inter,'Segoe UI',Arial,sans-serif;font-size:12px;line-height:1.3`;
  const section = (t) => `<p style="font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${e.textMuted};margin:0 0 6px">${t}</p>`;
  const field = (label, value, focus) => `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><span style="width:86px">${label}</span><span style="flex:1;background:${e.inset};border:1px solid ${e.border};padding:3px 7px;font-family:'JetBrains Mono',monospace;font-size:11px;${focus ? `outline:2px solid ${b.focus};outline-offset:1px;` : ''}">${value}</span></div>`;
  const check = (on, label) => `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><span style="width:14px;height:14px;flex:none;display:inline-flex;align-items:center;justify-content:center;${on ? `background:${b.accent};color:${b.onAccent}` : `background:${e.inset};border:1px solid ${e.border}`}">${on ? ico('valider', 12) : ''}</span>${label}</div>`;
  const box = (kind, glyph, text) => `<div style="border-left:2px solid ${f[kind].fg};background:${mode === 'dark' ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.35)'};padding:6px 9px;display:flex;gap:7px;align-items:center;color:${f[kind].fg}">${ico(glyph, 14)}<span style="color:${e.text}">${text}</span></div>`;
  const rows = [
    ['Scripts/Player', 14, false],
    ['Scripts/UI', 9, true],
    ['Prefabs/Enemies', 11, false],
    ['Textures/Environment', 6, false],
    ['Audio/SFX', 2, false],
  ]
    .map(([p, n, sel]) => `<div style="display:flex;align-items:center;gap:8px;padding:5px 8px;${sel ? `background:${b.accent};color:${b.onAccent}` : `border-bottom:1px solid ${e.border}`}">${ico('dossier', 14)}<span style="font-family:'JetBrains Mono',monospace;font-size:11px;flex:1">${p}</span><span style="font-variant-numeric:tabular-nums;opacity:.85">${n} ${T.files}</span></div>`)
    .join('');
  return `<div style="width:${w}px;height:${h}px;background:${e.window};color:${e.text};${ui};display:flex;flex-direction:column;border:1px solid ${e.border}">
    <div style="background:${e.tabBar};height:24px;display:flex;align-items:flex-end;padding-left:4px"><span style="background:${e.window};padding:4px 12px 5px;display:flex;align-items:center;gap:6px">${L(symbol(e.text, { plain: true }), 10)}Project Organizer</span></div>
    <div style="background:${b.header};color:${b.onHeader};height:44px;display:flex;align-items:center;gap:10px;padding:0 12px;flex:none">${L(symbol(b.onHeader), 22)}<span style="${A(23, 1)}">Project Organizer</span><span style="margin-left:auto;${LABEL(11)};opacity:.65">JulesTools · v2.0.1</span></div>
    <div style="background:${e.toolbar};border-bottom:1px solid ${e.border};height:30px;display:flex;align-items:stretch;padding:0 12px;gap:18px;flex:none">
      ${T.tabs.map((t, i) => `<span style="display:flex;align-items:center;${i === 2 ? `box-shadow:inset 0 -2px 0 ${b.accentGraphic};font-weight:600` : `color:${e.textMuted}`}">${t}</span>`).join('')}
      <span style="margin-left:auto;align-self:center;background:${e.inset};border:1px solid ${e.border};padding:2px 8px;display:flex;align-items:center;gap:6px;color:${e.textMuted};width:150px">${ico('chercher', 12)}${T.filter}</span>
    </div>
    <div style="flex:1;display:flex;min-height:0">
      <div style="width:300px;padding:12px;border-right:1px solid ${e.border};display:flex;flex-direction:column">
        ${section(T.source)}${field(T.folder, 'Assets/', true)}${field(T.target, 'Assets/_Project/')}
        <div style="height:10px"></div>${section(T.options)}${check(true, T.checks[0])}${check(true, T.checks[1])}${check(false, T.checks[2])}
        <div style="margin-top:auto">${box('info', 'info', T.info)}</div>
      </div>
      <div style="flex:1;padding:12px;display:flex;flex-direction:column;min-width:0">
        ${section(T.preview)}
        <div style="border:1px solid ${e.border};background:${e.inset}">${rows}</div>
        <div style="margin-top:10px;display:flex;flex-direction:column;gap:6px">${box('warning', 'alerte', T.warn)}${box('success', 'valider', T.ok)}</div>
      </div>
    </div>
    <div style="border-top:1px solid ${e.border};background:${e.toolbar};height:42px;display:flex;align-items:center;gap:8px;padding:0 12px;flex:none">
      <span style="color:${e.textMuted}">${T.ready}</span>
      <span style="margin-left:auto;background:${e.button};border:1px solid ${e.border};padding:5px 14px">${T.cancel}</span>
      <span style="background:${b.accent};color:${b.onAccent};padding:6px 16px;font-weight:600;display:flex;align-items:center;gap:7px">${T.go} ${ico('lire', 10)}</span>
    </div>
  </div>`;
}

const SLOGAN = 'Sort your Assets folder in one click.';
const B = {
  cover: () =>
    board(
      'asset-store-cover-1950x1300',
      1950,
      1300,
      975,
      `<div style="position:absolute;left:38px;top:34px;${LABEL(15)}">${sq(11)}Editor tool for Unity</div>
       <p style="position:absolute;left:34px;top:86px;${A(128)}">Project<br>Organizer</p>
       <p style="position:absolute;left:38px;top:352px;font-size:27px;letter-spacing:-.025em;max-width:11em;line-height:1.12">${SLOGAN}</p>
       <div style="position:absolute;left:38px;bottom:34px">${L(horizontal('julestools', INKS.color), 30)}</div>
       <div style="position:absolute;left:452px;top:384px;zoom:.9">${toolWindow('dark', { lang: 'en' })}</div>`,
    ),
  card: () =>
    board(
      'asset-store-card-420x280',
      420,
      280,
      420,
      `<div style="position:absolute;left:16px;top:14px;${LABEL(10.5)}">${sq(7)}JulesTools</div>
       <p style="position:absolute;left:14px;top:48px;${A(84)}">Project<br>Organizer</p>
       <p style="position:absolute;left:16px;bottom:14px;font-size:13px;letter-spacing:-.02em;max-width:16em;line-height:1.15">${SLOGAN}</p>
       <div style="position:absolute;right:16px;bottom:16px">${L(symbol(core.red), 46)}</div>`,
    ),
  icon: () =>
    board('asset-store-icon-160x160', 160, 160, 160, `<span style="position:absolute;left:14px;top:14px;width:14px;height:14px;background:${core.red}"></span><p style="position:absolute;left:0;right:0;top:44px;text-align:center;color:${core.paper};${A(90, 1)}">PO</p>`, core.ink),
  social: () =>
    board(
      'asset-store-social-1200x630',
      1200,
      630,
      1200,
      `<svg viewBox="0 0 30 30" style="position:absolute;right:-250px;top:15px;height:600px"><path d="${MARK}" fill="${core.red}" fill-rule="evenodd"/></svg>
       <div style="position:absolute;left:44px;top:40px;color:${core.paper};${LABEL(18)}">${sq(13)}Editor tool for Unity</div>
       <p style="position:absolute;left:40px;top:150px;color:${core.paper};${A(176)}">Project<br>Organizer</p>
       <div style="position:absolute;left:44px;bottom:42px">${L(horizontal('julestools', INKS.colorOnDark), 36)}</div>`,
      core.ink,
    ),
  capture: () =>
    board(
      'asset-store-capture-1920x1080',
      1920,
      1080,
      960,
      `<div style="position:absolute;inset:0 0 70px 0;display:flex;align-items:center;justify-content:center;background:${core.ink}"><div style="zoom:.86">${toolWindow('dark', { lang: 'en' })}</div></div>
       <div style="position:absolute;left:0;right:0;bottom:0;height:70px;background:${core.paper};display:flex;align-items:center;padding:0 28px;gap:18px"><span style="font-size:22px;letter-spacing:-.025em">${sq(11)}Preview every move before anything is written.</span><span style="margin-left:auto">${L(horizontal('julestools', INKS.color), 24)}</span></div>`,
    ),
  thumbnail: () =>
    board(
      'youtube-miniature-1280x720',
      1280,
      720,
      1280,
      `<img src="${SHOTS}/feel/07-1600.webp" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"><div style="position:absolute;inset:0;background:${core.ink};opacity:.45"></div>
       <span style="position:absolute;left:48px;top:44px;background:${core.red};color:${core.paper};padding:9px 18px 7px;${LABEL(36)}">Feel — devlog 06</span>
       <p style="position:absolute;left:44px;bottom:36px;color:${core.paper};${A(212)}">Le ciel<br>en laiton</p>
       <div style="position:absolute;right:48px;bottom:48px">${L(symbol(core.paper), 96)}</div>`,
      core.ink,
    ),
  banner: () => {
    const half = (part) => `<svg viewBox="${part === 'l' ? '0 0 15 30' : '15 0 15 30'}" style="height:100%;width:auto;display:block"><path d="${MARK}" fill="${core.red}" fill-rule="evenodd"/></svg>`;
    return board(
      'youtube-banniere-2560x1440',
      2560,
      1440,
      1280,
      `<div style="position:absolute;left:0;top:110px;height:500px">${half('l')}</div><div style="position:absolute;right:0;top:110px;height:500px">${half('r')}</div>
       <div style="position:absolute;left:253px;top:254px;width:774px;height:212px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:${core.paper}">
         <p style="${A(132, 0.9)}">Jules Gilli</p><p style="${LABEL(22)};margin-top:14px">Jeux · outils Unity · devlogs</p></div>`,
      core.ink,
    );
  },
};

/** The PNG templates written to gabarits/. */
export function artboards() {
  return Object.values(B).map((f) => f());
}

// ------------------------------------------------------------------ [VII] applications
function unityPage(mode) {
  const dark = mode === 'dark';
  const notes = dark
    ? [
        ["L'en-tête", "Une bande d'encre, le symbole, le nom de l'outil en Anton. Identique dans les deux thèmes : c'est la signature."],
        ["L'onglet actif", "Un filet de 2 px, dans le rouge d'accent du thème."],
        ['Les titres de groupe', "En petites capitales grasses, dans le gris secondaire de l'éditeur."],
        ['La sélection', 'Aplat rouge, texte papier. Elle remplace le bleu de l\'éditeur dans les listes de l\'outil.'],
        ['Un seul bouton rouge', "L'action principale, et elle seule. Les autres boutons gardent le gris de l'éditeur."],
        ['Les messages', 'Un filet coloré à gauche, une icône, un texte dans la couleur normale.'],
      ]
    : [
        ['Ce qui ne change pas', "L'en-tête d'encre, le rouge des aplats, les formes, les espacements."],
        ['Ce qui change', "Les gris viennent de l'éditeur. Le rouge des traits passe du rouge vif au rouge de base. Les quatre couleurs de message prennent leur version sombre, pour rester lisibles sur gris clair."],
        ['Zéro arrondi', "Unity arrondit ses boutons et ses champs de 3 px. Les outils JulesTools remettent ce rayon à zéro : c'est le détail qui les fait reconnaître."],
        ['La police', "Le texte courant reste dans la police de l'éditeur. Seul le nom de l'outil est en Anton."],
        ['Les espacements', '4, 8 et 12 px entre les contrôles ; 12 px de marge dans un panneau.'],
      ];
  return sheet({
    section: 7,
    title: dark ? 'Un outil, en sombre' : 'Le même, en clair',
    lead: dark ? `La fenêtre d'un outil JulesTools dans l'éditeur Unity, thème sombre. ${tagNew}` : `Thème clair de l'éditeur : mêmes formes, mêmes rôles. ${tagNew}`,
    body: `<div class="col" style="flex:0 0 760px;justify-content:flex-start">${`<div style="width:760px;height:${(760 * 522) / 862}px;overflow:hidden"><div style="zoom:${760 / 862}">${toolWindow(mode)}</div></div>`}
      <p class="label mute" style="margin-top:8px">Maquette de principe. Les gris sont ceux de l'éditeur, repris par ses variables ; les valeurs de la marque sont dans <span class="mono" style="text-transform:none">tokens/julestools.uss</span>.</p></div>
    <div class="col" style="flex:1">${notes.map(([t, d], i) => `<div style="padding:7px 0;border-top:1px solid ${i ? theme.light.border : 'currentColor'}"><p class="label sq">${t}</p><p class="p" style="font-size:11.5px;margin-top:4px">${d}</p></div>`).join('')}</div>`,
  });
}
export const unityDark = () => unityPage('dark');
export const unityLight = () => unityPage('light');

const captioned = (art, name, size) => `<div style="display:flex;flex-direction:column;gap:6px;flex:none">${art}<p class="label"><span>${name}</span> <span class="mute">${size}</span></p></div>`;

export function assetStore() {
  return sheet({
    section: 7,
    title: 'Asset Store',
    lead: `Les images d'une fiche : le nom en Anton, une phrase, la fenêtre de l'outil, la signature. ${tagNew}`,
    body: `<div class="col" style="flex:0 0 520px;gap:12px">
      ${captioned(show(B.cover(), 520), 'Image de couverture', '1950 × 1300')}
      <div style="display:flex;gap:12px;align-items:flex-end">${captioned(show(B.card(), 250), 'Carte', '420 × 280')}${captioned(show(B.icon(), 96), 'Icône', '160 × 160')}</div>
    </div>
    <div class="col" style="flex:1;gap:12px">
      ${captioned(show(B.social(), 250), 'Réseaux sociaux', '1200 × 630')}
      ${captioned(show(B.capture(), 250), 'Capture', '1920 × 1080')}
    </div>
    <div class="col" style="flex:1">
      ${[
        ['Le fond', 'Papier pour la couverture et la carte, encre pour le partage. Jamais de dégradé.'],
        ['Le titre', "Le nom de l'outil, en Anton, sur deux lignes au plus. Rien d'autre en grand."],
        ["L'icône", "Deux initiales en Anton sur encre, le carré rouge dans l'angle. Une icône par outil, toutes de la même famille."],
        ['La capture', "La vraie fenêtre de l'outil, droite, sur encre. Une bande papier porte une phrase : ce que l'on voit, pas un slogan."],
        ['La langue', "En anglais sur l'Asset Store, comme les fiches."],
      ]
        .map(([t, d], i) => `<div style="padding:7px 0;border-top:1px solid ${i ? theme.light.border : 'currentColor'}"><p class="label sq">${t}</p><p class="p" style="font-size:11.5px;margin-top:4px">${d}</p></div>`)
        .join('')}
      <p class="note" style="margin-top:auto">Dimensions indicatives : la documentation publique d'Unity ne les donne pas, et elles n'ont pas été contrôlées dans le portail éditeur. À vérifier là-bas avant d'exporter.</p>
    </div>`,
  });
}

export function youtube() {
  const banner = B.banner();
  const W = 400;
  const k = W / 2560;
  const guide = (w, h, label, color) => `<div style="position:absolute;left:${((2560 - w) / 2) * k}px;top:${((1440 - h) / 2) * k}px;width:${w * k}px;height:${h * k}px;border:1px dashed ${color}"><span class="label" style="position:absolute;left:4px;top:3px;color:${color};font-size:8.5px">${label}</span></div>`;
  return sheet({
    section: 7,
    title: 'YouTube',
    lead: `Une miniature se lit en une seconde, à la taille d'un timbre : une image, quatre mots. ${tagNew}`,
    body: `<div class="col" style="flex:0 0 400px;gap:12px">
      ${captioned(show(B.thumbnail(), 400), 'Miniature', '1280 × 720 au minimum, en 16:9')}
      <div style="display:flex;gap:14px;align-items:flex-end">
        ${captioned(show(B.thumbnail(), 168), 'Dans une liste', '168 px de large')}
        ${captioned(`<span style="display:inline-block;width:72px;height:72px;border-radius:50%;overflow:hidden">${L(tile(core.red, core.ink, { ratio: 0.5 }), 72)}</span>`, 'Avatar', '98 px')}
      </div>
    </div>
    <div class="col" style="flex:0 0 ${W}px;gap:8px">
      <div style="position:relative;width:${W}px;height:${1440 * k}px">${show(banner, W)}${guide(2560, 423, 'Ordinateur : 2560 × 423', core.paper)}${guide(1546, 423, 'Zone sûre : 1546 × 423', core.redBright)}</div>
      <p class="label"><span>Bannière</span> <span class="mute">2560 × 1440 — le nom tient dans la zone sûre</span></p>
      <div style="margin-top:4px">
      ${[
        ['La miniature', "Une capture du jeu sous un voile d'encre à 45 %. Le titre en Anton, papier, en bas à gauche : quatre mots au plus, deux lignes. L'étiquette rouge nomme la série et le numéro. Le symbole signe, en bas à droite."],
        ['La bannière', "Fond d'encre. Le symbole s'ouvre en deux moitiés rouges, le nom au centre. Sur un téléphone, seule la zone sûre reste : le nom doit s'y suffire."],
        ["L'avatar", "Le symbole encre sur rouge, à la moitié du carré. YouTube le découpe en cercle."],
      ]
        .map(([t, d], i) => `<div style="padding:6px 0;border-top:1px solid ${i ? theme.light.border : 'currentColor'}"><p class="label sq">${t}</p><p class="p" style="font-size:11px;margin-top:3px">${d}</p></div>`)
        .join('')}</div>
    </div>
    <div class="col" style="flex:1">
      <p class="label sq" style="border-top:1px solid currentColor;padding-top:10px;margin-bottom:6px">Pour une miniature</p>
      ${['Une seule image, plein cadre.', 'Le titre dit le sujet, pas « Devlog 6 ».', 'Lisible à 168 px de large.'].map((s) => `<p class="yes" style="font-size:11.5px;padding:3px 0">${s}</p>`).join('')}
      <div style="height:8px"></div>
      ${['Visage découpé, flèches, cercles rouges.', 'Contour ou ombre sous le texte.', 'Plus de deux couleurs de texte.'].map((s) => `<p class="nope" style="font-size:11.5px;padding:3px 0">${s}</p>`).join('')}
      <p class="note" style="margin-top:auto">Tailles tirées de l'aide de YouTube (décembre 2026) : miniature en 16:9, 640 px de large au minimum ; bannière de 2048 × 1152 au minimum, 2560 × 1440 conseillée ; zone sûre de 1235 × 338 à la taille minimum, soit 1546 × 423 ici.</p>
    </div>`,
  });
}

export function publisher() {
  const tools = [['Class Diagram', 'Generator', 'CD'], ['Project', 'Organizer', 'PO'], ['Animation Path', 'Visualizer', 'AP'], ['Smart', 'Localization', 'SL'], ['Code', 'Harvest', 'CH'], ['Smart Loc.', 'Lite', 'SL']];
  const card = ([a, b]) => `<div style="background:${core.paper};height:116px;position:relative;border:1px solid #d6d6d6"><span style="position:absolute;left:8px;top:7px;${LABEL(7.5)}">${sq(5)}JulesTools</span><p style="position:absolute;left:7px;top:24px;${A(31)}">${a}<br>${b}</p><span style="position:absolute;right:8px;bottom:8px">${L(symbol(core.red), 20)}</span></div>`;
  const page = `<div style="width:660px;background:#fff;color:#1c1c1c;font-family:Inter,'Segoe UI',Arial,sans-serif;font-size:11px;border:1px solid ${theme.light.border}">
    <div style="height:26px;background:#1c1c1c;color:#fff;display:flex;align-items:center;padding:0 12px;gap:14px;font-size:10px"><b>Asset Store</b><span style="opacity:.6">Outils</span><span style="opacity:.6">3D</span><span style="opacity:.6">2D</span><span style="margin-left:auto;opacity:.6">Rechercher</span></div>
    <div style="height:92px;background:${core.red};color:${core.ink};display:flex;align-items:center;gap:16px;overflow:hidden;white-space:nowrap;${A(54, 1)}"><span style="margin-left:-34px">Editor tools</span>${L(symbol(core.ink), 36)}<span>JulesTools</span>${L(symbol(core.ink), 36)}<span>Editor tools</span></div>
    <div style="display:flex;gap:14px;padding:0 16px;align-items:flex-end;margin-top:-26px">${L(tile(core.red, core.ink, { ratio: 0.5 }), 72, `outline:3px solid #fff`)}<div style="padding-bottom:4px"><p style="font-size:17px;font-weight:700">JulesTools</p><p style="opacity:.65">Editor tools for Unity, by Jules Gilli · gillijules.com</p></div></div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:14px 16px 16px">${tools.map(card).join('')}</div>
  </div>`;
  return sheet({
    section: 7,
    title: 'La page éditeur',
    lead: `Sur l'Asset Store, la page JulesTools rassemble tout : l'avatar, un bandeau, six cartes de la même famille. ${tagNew}`,
    body: `<div class="col" style="flex:0 0 660px">${page}<p class="label mute" style="margin-top:8px">Schéma de principe : la mise en page est celle de l'Asset Store, pas la nôtre.</p></div>
    <div class="col" style="flex:1">
      ${[
        ["L'image de profil", "L'avatar : symbole encre sur rouge. Le même que sur YouTube et GitHub."],
        ['Le bandeau promotionnel', "Affiché en haut de la page pendant une promotion. Le motif du bandeau rouge : le nom, le symbole, en Anton. Unity n'en publie pas les dimensions : reprendre celles que demande le portail."],
        ['Les cartes', "Toutes construites pareil : l'étiquette JulesTools, le nom sur deux lignes, le symbole rouge. Côte à côte, elles forment une collection."],
        ['Le nom et la phrase', '« JulesTools », en un mot. Dessous : « Editor tools for Unity, by Jules Gilli ».'],
      ]
        .map(([t, d], i) => `<div style="padding:7px 0;border-top:1px solid ${i ? theme.light.border : 'currentColor'}"><p class="label sq">${t}</p><p class="p" style="font-size:11.5px;margin-top:4px">${d}</p></div>`)
        .join('')}
      <p class="note" style="margin-top:auto">Les fiches actuelles gardent leurs anciennes images tant qu'elles ne sont pas refaites : mieux vaut les changer toutes le même jour, pour que la collection apparaisse d'un coup.</p>
    </div>`,
  });
}

// ------------------------------------------------------------------ [VIII] resources
export function resources() {
  const tree = [
    ['Charte-graphique-Jules-Gilli.pdf', 'ce document'],
    ['logos/svg/', '24 fichiers vectoriels : principal, horizontal, symbole, favicon, avatar'],
    ['logos/png/', 'les mêmes en PNG à fond transparent, 2000 px de large ou 512 et 1024 px'],
    ['polices/', 'Anton, Archivo, JetBrains Mono, Newsreader en TTF, avec leur licence'],
    ['tokens/tokens.json', 'couleurs, typographie, espacements, formes, motion : la source pour générer un thème'],
    ['tokens/tokens.css', 'les mêmes valeurs en variables CSS, thèmes clair et sombre'],
    ['tokens/julestools.uss', "les variables de la marque pour UI Toolkit, thèmes sombre et clair de l'éditeur"],
    ['gabarits/', 'les sept images de la section Applications, en PNG à leur taille réelle'],
    ['source/', 'de quoi tout régénérer'],
  ]
    .map(([f, d]) => `<tr><td class="mono" style="white-space:nowrap">${f}</td><td>${d}</td></tr>`)
    .join('');
  const sample = `{
  "color": {
    "core": {
      "paper": { "hex": "${core.paper}", "rgb": [242, 239, 230] },
      "ink":   { "hex": "${core.ink}", "rgb": [18, 18, 18] },
      "red":   { "hex": "${core.red}", "rgb": [200, 50, 31] }
    },
    "unity": { "dark": { "brand": { "accent": … } } }
  },
  "font":   { "style": { "h1": { "size": 64, … } } },
  "space":  { "1": 4, "2": 8, "3": 12, "4": 16, … },
  "shape":  { "radius": 0, "shadow": "none" },
  "motion": { "easing": { "inOut": … } }
}`;
  return sheet({
    section: 8,
    title: 'Ressources',
    lead: 'Tout ce qui est décrit ici existe en fichier, dans le dossier <span class="mono" style="font-size:14px">charte-graphique/</span>.',
    body: `<div class="col" style="flex:1.35"><table><thead><tr><th>Fichier</th><th>Contenu</th></tr></thead><tbody>${tree}</tbody></table>
      <p class="note" style="margin-top:auto">Une seule source : <span class="mono">source/tokens.mjs</span>. On y change une valeur, puis <span class="mono">node source/build.mjs --render</span> refait les tokens, les logos, les gabarits et ce PDF. Les fichiers générés ne se modifient pas à la main.</p></div>
    <div class="col" style="flex:1">
      <p class="label sq" style="border-top:1px solid currentColor;padding-top:10px;margin-bottom:8px">tokens.json, en bref</p>
      <pre class="mono" style="background:${core.ink};color:${core.paper};padding:12px;font-size:9.5px;line-height:1.5;white-space:pre-wrap">${sample}</pre>
      <p class="p" style="font-size:11.5px;margin-top:10px">Chaque couleur est donnée en HEX et en RGB. Les tailles sont en pixels, les durées en millisecondes, les courbes en quatre nombres.</p>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;border-top:1px solid currentColor;padding-top:10px">${L(stacked('julesgilli', INKS.color), 62)}<p class="label mute" style="text-align:right">Version ${VERSION} — 5 décembre 2026<br>gillijules.com</p></div>
    </div>`,
  });
}
