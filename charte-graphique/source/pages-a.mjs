// Base styles, helpers, and the first pages: cover, principles, logo.
import { core, theme, VERSION, logo } from './tokens.mjs';
import { CROSS, MARK, INKS, horizontal, stacked, symbol, tile, mark } from './logos.mjs';

export const TOTAL = 25;
const enc = (p) => p.replace(/\[/g, '%5B').replace(/\]/g, '%5D').replace(/,/g, '%2C');
const F = (p) => `url("../polices/${enc(p)}") format("truetype")`;
export const SHOTS = '../../public/images/shots-web';

export const css = `
@font-face { font-family: Anton; src: ${F('Anton/Anton-Regular.ttf')}; font-weight: 400; }
@font-face { font-family: Archivo; src: ${F('Archivo/Archivo[wdth,wght].ttf')}; font-weight: 100 900; font-stretch: 62% 125%; font-style: normal; }
@font-face { font-family: Archivo; src: ${F('Archivo/Archivo-Italic[wdth,wght].ttf')}; font-weight: 100 900; font-stretch: 62% 125%; font-style: italic; }
@font-face { font-family: 'JetBrains Mono'; src: ${F('JetBrainsMono/JetBrainsMono[wght].ttf')}; font-weight: 100 800; }
@font-face { font-family: Newsreader; src: ${F('Newsreader/Newsreader[opsz,wght].ttf')}; font-weight: 200 800; font-style: normal; }
@font-face { font-family: Newsreader; src: ${F('Newsreader/Newsreader-Italic[opsz,wght].ttf')}; font-weight: 200 800; font-style: italic; }
@page { size: 297mm 210mm; margin: 0; }
:root { --paper: ${core.paper}; --ink: ${core.ink}; --red: ${core.red}; --red2: ${core.redBright}; --card: ${core.card}; --night: ${core.night}; --rule: ${theme.light.border}; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: Archivo, Arial, sans-serif; font-size: 12px; line-height: 1.4; color: var(--ink); background: #77746c; }
svg { display: block; }
.sheet { width: 297mm; height: 210mm; position: relative; overflow: hidden; background: var(--paper); color: var(--ink); padding: 30px 40px 26px; display: flex; flex-direction: column; break-after: page; page-break-after: always; }
.sheet.dark { background: var(--night); color: var(--paper); }
.top { display: flex; justify-content: space-between; align-items: baseline; gap: 24px; border-bottom: 1px solid currentColor; padding-bottom: 8px; flex: none; }
.foot { margin-top: auto; display: flex; justify-content: space-between; align-items: center; padding-top: 10px; flex: none; }
.foot .lg { height: 14px; }
.label { font-stretch: 62%; font-weight: 500; font-size: 10.5px; line-height: 1.25; letter-spacing: 0.01em; text-transform: uppercase; }
.h1 { font-family: Anton, sans-serif; font-weight: 400; font-size: 58px; line-height: 0.9; text-transform: uppercase; }
.h2 { font-family: Anton, sans-serif; font-weight: 400; font-size: 26px; line-height: 0.95; text-transform: uppercase; }
.sub { font-size: 17px; line-height: 1.18; letter-spacing: -0.025em; }
.p { font-size: 12px; line-height: 1.42; max-width: 62ch; }
.mute { opacity: 0.6; }
.red { color: var(--red); }
.mono { font-family: 'JetBrains Mono', monospace; font-size: 10.5px; letter-spacing: 0; }
/* the brand writes code as typed: no ligatures */
.mono, pre, [style*='JetBrains Mono'] { font-variant-ligatures: none; }
.sq::before { content: ''; display: inline-block; width: 7px; height: 7px; margin-right: 7px; background: var(--red); vertical-align: 0; }
.tag { display: inline-block; font-stretch: 62%; font-weight: 600; font-size: 9px; letter-spacing: 0.04em; text-transform: uppercase; padding: 1px 5px 0; border: 1px solid currentColor; vertical-align: 2px; white-space: nowrap; }
.tag.new { background: var(--red); border-color: var(--red); color: var(--paper); }
.head { display: flex; justify-content: space-between; align-items: flex-end; gap: 32px; padding: 20px 0 16px; flex: none; }
.head .sub { max-width: 46ch; text-align: right; }
.body { flex: 1; min-height: 0; display: flex; gap: 20px; }
.col { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.grid { display: grid; gap: 12px; }
.tile { background: var(--card); padding: 12px; display: flex; flex-direction: column; min-height: 0; position: relative; }
.tile.line { background: none; border: 1px solid var(--rule); }
.tile.ink { background: var(--ink); color: var(--paper); }
.tile.night { background: var(--night); color: var(--paper); }
.tile.redbg { background: var(--red); color: var(--ink); }
.tile.paper { background: var(--paper); border: 1px solid var(--rule); }
.stage { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; }
.lg { display: inline-block; line-height: 0; }
.lg svg { height: 100%; width: auto; }
.cap { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; padding-top: 8px; }
.rule-t { border-top: 1px solid currentColor; }
.rule-b { border-bottom: 1px solid currentColor; }
.row { display: flex; align-items: center; gap: 12px; padding: 6px 0; border-bottom: 1px solid var(--rule); }
.dark .row { border-color: #3a3936; }
table { border-collapse: collapse; width: 100%; }
th { text-align: left; font-stretch: 62%; font-weight: 500; font-size: 10.5px; letter-spacing: 0.01em; text-transform: uppercase; opacity: 0.6; padding: 0 10px 6px 0; border-bottom: 1px solid currentColor; }
td { padding: 6px 10px 6px 0; border-bottom: 1px solid var(--rule); vertical-align: middle; font-size: 11.5px; }
.dark td { border-color: #3a3936; }
.sw { display: inline-block; width: 22px; height: 22px; vertical-align: middle; border: 1px solid rgba(128,128,128,0.35); }
.no { position: relative; }
.no::after { content: ''; position: absolute; left: 6%; right: 6%; top: 50%; height: 3px; background: var(--red); transform: rotate(-24deg); }
.yes::before, .nope::before { content: ''; display: inline-block; width: 7px; height: 7px; margin-right: 6px; }
.yes::before { background: var(--ink); }
.nope::before { background: none; box-shadow: inset 0 0 0 1.5px var(--red); }
.note { border-left: 2px solid var(--red); padding: 2px 0 2px 10px; font-size: 11px; line-height: 1.4; }
`;

export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(' ');
export const L = (svg, h, style = '') => `<span class="lg" style="height:${h}px;${style}">${svg}</span>`;
export const tagOld = '<span class="tag">En place</span>';
export const tagNew = '<span class="tag new">Nouveau</span>';
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
export const SECTIONS = ['Logo', 'Couleurs', 'Typographie', 'Éléments graphiques', 'Mise en page', 'Motion', 'Applications', 'Ressources'];
const pad = (n) => String(n).padStart(2, '0');

let page = 0;
/** One A4 landscape page. `section` is 1-based (0 for front matter). */
export function sheet({ section = 0, title, lead, body, tone = '', bare = false }) {
  page += 1;
  const fill = tone === 'dark' ? core.paper : core.ink;
  const left = section ? `[${ROMAN[section - 1]}] ${SECTIONS[section - 1]}` : 'Jules Gilli';
  return `<section class="sheet ${tone}">
  <div class="top label"><span>${left}</span><span class="mute">Charte graphique · v${VERSION}</span></div>
  ${bare ? '' : `<div class="head"><h2 class="h1">${title}</h2>${lead ? `<p class="sub">${lead}</p>` : ''}</div>`}
  <div class="body">${body}</div>
  <div class="foot label">${L(symbol(fill, { plain: true }), 12)}<span class="mute">( ${pad(page)} – ${TOTAL} )</span></div>
</section>`;
}
export const pageCount = () => page;

// ------------------------------------------------------------------ cover
export function cover() {
  return sheet({
    bare: true,
    body: `<div class="col" style="justify-content:space-between;padding-top:18px;position:relative">
      <h1 class="h1" style="font-size:212px;line-height:0.84;margin-left:-6px">Charte<br>graphique</h1>
      ${L(symbol(core.red), 244, 'position:absolute;right:0;bottom:52px')}
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:20px;border-top:1px solid currentColor;padding-top:10px">
        <p class="label sq">Jules Gilli &amp; JulesTools</p>
        <p class="label">Portfolio · outils Unity · YouTube</p>
        <p class="label" style="text-align:right">Version ${VERSION} — 5 décembre 2026</p>
      </div>
    </div>`,
  });
}

// ------------------------------------------------------------------ contents and principles
export function principles() {
  const pages = [3, 8, 12, 15, 18, 19, 20, 25];
  const toc = SECTIONS.map(
    (s, i) => `<div class="row" style="align-items:baseline;padding:7px 0"><span class="h2" style="width:64px">[${ROMAN[i]}]</span><span class="h2" style="flex:1">${s}</span><span class="label mute">p. ${pad(pages[i])}</span></div>`,
  ).join('');
  const rules = [
    ['Trois encres', "Papier, encre, et un seul rouge. Le rouge est rare : c'est ce qui le rend visible."],
    ['Un symbole', 'La croix directionnelle, ses quatre flèches découpées : le geste du joueur, lisible à 24 pixels.'],
    ['Imprimé, pas « appli »', "Aucun arrondi, aucune ombre, aucun dégradé. Des aplats et des filets d'un pixel."],
    ['Deux voix', 'Anton crie les titres, en capitales. Archivo dit tout le reste, calmement.'],
  ]
    .map(([t, d]) => `<div style="padding:10px 0;border-top:1px solid currentColor"><p class="label sq">${t}</p><p class="sub" style="margin-top:6px;max-width:34ch">${d}</p></div>`)
    .join('');
  return sheet({
    title: 'Sommaire',
    lead: "Une seule identité pour le portfolio, les outils Unity et la chaîne YouTube. Elle part du site en ligne et le prolonge là où il ne disait rien.",
    body: `<div class="col" style="flex:1.05">${toc}</div>
    <div class="col" style="flex:1">
      ${rules}
      <div style="margin-top:auto;border-top:1px solid currentColor;padding-top:10px">
        <p class="label mute" style="margin-bottom:6px">Comment lire cette charte</p>
        <p class="p">${tagOld} &nbsp;vient du site gillijules.com tel qu'il est en ligne : rien n'a été modifié.</p>
        <p class="p" style="margin-top:4px">${tagNew} &nbsp;est défini par cette charte, dans la logique du site : une proposition, à valider ou à corriger.</p>
      </div>
    </div>`,
  });
}

// ------------------------------------------------------------------ [I] logo
function construction() {
  const g = [];
  for (let i = 0; i <= 30; i += 1) {
    const w = i % 10 === 0 ? 0.12 : 0.04;
    g.push(`<path d="M${i} 0V30M0 ${i}H30" stroke="${core.ink}" stroke-width="${w}" opacity="${i % 10 === 0 ? 0.55 : 0.3}"/>`);
  }
  const dim = (d, tx, ty, t, anchor = 'middle') =>
    `<path d="${d}" stroke="${core.red}" stroke-width="0.14" fill="none"/><text x="${tx}" y="${ty}" font-size="1.25" font-family="Archivo" font-stretch="62%" font-weight="500" fill="${core.red}" text-anchor="${anchor}" style="text-transform:uppercase">${t}</text>`;
  return `<svg viewBox="-5 -4.6 40 39.4" style="height:100%;width:auto">
    ${g.join('')}
    <path d="${MARK}" fill="${core.ink}" fill-rule="evenodd" opacity="0.92"/>
    ${dim('M10 -1.6H20M10 -2.2V-1M20 -2.2V-1', 15, -2.6, '1 bras = 10')}
    ${dim('M0 32H30M0 31.4V32.6M30 31.4V32.6', 15, 34, '3 bras = 30')}
    ${dim('M-1.6 12V18M-2.2 12H-1M-2.2 18H-1', -2.4, 15.5, '6', 'end')}
    ${dim('M3 21.6H6.5M3 21V22.2M6.5 21V22.2', 4.75, 23.6, '3,5')}
    ${dim('M0 8.4H3M0 7.8V9M3 7.8V9', 1.5, 7.4, '3')}
  </svg>`;
}

export function logoSymbol() {
  return sheet({
    section: 1,
    title: 'Le symbole',
    lead: "Une croix directionnelle, dont les quatre flèches sont découpées. C'est la manette : le geste de celui qui joue.",
    body: `<div class="tile paper" style="flex:1.15;padding:10px"><div class="stage">${construction()}</div></div>
    <div class="col" style="flex:1;gap:0">
      <div style="border-top:1px solid currentColor;padding:10px 0"><p class="label sq">Construction ${tagOld}</p>
        <p class="p" style="margin-top:6px">Le symbole tient dans un carré de 30 unités. Chaque bras fait 10 unités de large : la croix est un carré central et quatre carrés identiques. Les flèches sont des triangles pleins de 3,5 sur 6, posés à 3 unités du bord. Tous les angles sont vifs.</p></div>
      <div style="border-top:1px solid currentColor;padding:10px 0"><p class="label sq">Le logo ${tagNew}</p>
        <p class="p" style="margin-top:6px">Le logo associe ce symbole au nom, composé en Anton, en capitales. Sur le site, les deux vivent déjà côte à côte dans l'en-tête ; la charte fixe leur assemblage.</p>
        <div style="display:flex;align-items:center;gap:26px;margin-top:14px">${L(horizontal('julesgilli', INKS.black), 30)}${L(horizontal('julestools', INKS.color), 30)}</div></div>
      <div style="border-top:1px solid currentColor;padding:10px 0"><p class="label sq">Deux noms, un symbole ${tagNew}</p>
        <p class="p" style="margin-top:6px"><b>Jules Gilli</b> signe le portfolio et la chaîne YouTube. <b>JulesTools</b> signe les outils sur l'Asset Store : même symbole, même police, et « Tools » passe en rouge dans la version couleur.</p></div>
      <div style="margin-top:auto" class="note">Le symbole n'est jamais redessiné. Les fichiers du dossier <span class="mono">logos/</span> sont la seule source.</div>
    </div>`,
  });
}

export function logoVersions() {
  const cell = (name, use, art, cls = 'paper') => `<div class="tile ${cls}"><div class="stage">${art}</div><div class="cap rule-t"><span class="label">${name}</span><span class="label mute" style="text-align:right">${use}</span></div></div>`;
  const row = (brand) =>
    cell('Principale', 'Couvertures, fin de vidéo', L(stacked(brand, INKS.color), 96)) +
    cell('Horizontale', 'En-têtes, bandeaux, signatures', L(horizontal(brand, INKS.color), 30)) +
    (brand === 'julesgilli'
      ? cell('Symbole seul', "Quand le nom est déjà écrit à côté", L(symbol(core.red), 84))
      : cell('Symbole en contour', 'En grand, comme décor', L(symbol(core.red, { outline: true }), 84)));
  return sheet({
    section: 1,
    title: 'Les versions',
    lead: `Quatre formes, pour quatre situations. ${tagNew}`,
    body: `<div class="col" style="gap:12px">
      <div class="grid" style="grid-template-columns:1fr 1.25fr 0.8fr;flex:1;min-height:0">${row('julesgilli')}</div>
      <div class="grid" style="grid-template-columns:1fr 1.25fr 0.8fr;flex:1;min-height:0">${row('julestools')}</div>
    </div>
    <div class="col" style="flex:0 0 250px;gap:12px">
      <div class="tile paper" style="flex:1"><div class="stage" style="gap:14px;align-items:flex-end">
        ${L(tile(core.ink, core.paper), 96)}${L(tile(core.ink, core.paper), 32)}${L(tile(core.ink, core.paper, { ratio: 0.75, plain: true }), 16)}</div>
        <div class="cap rule-t"><span class="label">Favicon</span><span class="label mute" style="text-align:right">Papier sur encre</span></div>
        <p class="p" style="margin-top:6px;font-size:11px">À 16 pixels, les flèches disparaissent : on utilise la croix pleine, un peu plus grande dans son carré.</p></div>
      <div class="tile paper" style="flex:1"><div class="stage" style="gap:16px">
        ${L(tile(core.red, core.ink, { ratio: 0.5 }), 96)}<span style="display:inline-block;width:96px;height:96px;border-radius:50%;overflow:hidden">${L(tile(core.red, core.ink, { ratio: 0.5 }), 96)}</span></div>
        <div class="cap rule-t"><span class="label">Avatar</span><span class="label mute" style="text-align:right">Encre sur rouge</span></div>
        <p class="p" style="margin-top:6px;font-size:11px">YouTube, Asset Store, GitHub. Le symbole occupe la moitié du carré, pour survivre au recadrage en cercle.</p></div>
    </div>`,
  });
}

export function logoColours() {
  const t = (cls, art, name, use, extra = '') => `<div class="tile ${cls}" ${extra}><div class="stage">${art}</div><div class="cap rule-t"><span class="label">${name}</span><span class="label" style="text-align:right;opacity:.65">${use}</span></div></div>`;
  return sheet({
    section: 1,
    title: 'Les déclinaisons',
    lead: `Couleur, noir, blanc. Le nom n'est jamais rouge ; seul le symbole peut l'être. ${tagNew}`,
    body: `<div class="grid" style="grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 1fr;flex:1">
      ${t('paper', L(stacked('julesgilli', INKS.color), 104), 'Couleur', 'Sur papier — la version par défaut')}
      ${t('', L(stacked('julesgilli', INKS.black), 104), 'Noir', "Une seule encre, gravure, tampon")}
      ${t('night', L(stacked('julesgilli', INKS.colorOnDark), 104), 'Couleur sur fond sombre', 'Fin de page, vidéo')}
      ${t('ink', L(stacked('julesgilli', INKS.white), 104), 'Blanc', 'Sur encre')}
      ${t('redbg', L(stacked('julesgilli', INKS.black), 104), 'Noir sur rouge', 'Le rouge porte le noir, pas le blanc')}
      ${t('ink', `<img src="${SHOTS}/feel/01-800.webp" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"><div style="position:absolute;inset:0;background:${core.ink};opacity:.55"></div><span style="position:relative">${L(stacked('julesgilli', INKS.white), 104)}</span>`, 'Blanc sur image', "Toujours avec un voile d'encre à 55 %", 'style="padding:12px"')}
    </div>`,
  });
}

export function logoSpace() {
  // clear space: one arm (10 units) around the horizontal lockup, drawn in the lockup's own units
  const lock = horizontal('julesgilli', INKS.black);
  const vb = lock.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  const [w, h] = [Number(vb[1]), Number(vb[2])];
  const inner = lock.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const guide = `<svg viewBox="-14 -14 ${w + 28} ${h + 28}" style="width:100%;height:auto">
    <rect x="-10" y="-10" width="${w + 20}" height="${h + 20}" fill="none" stroke="${core.red}" stroke-width="0.35" stroke-dasharray="1.6 1.2"/>
    ${[[-10, 10.4], [w, 10.4]].map(([x, y]) => `<g transform="translate(${x} ${y})" opacity="0.9">${mark(0, 0, 10, core.red, { plain: true })}</g>`).join('')}
    ${[[10.2, -10], [10.2, h]].map(([x, y]) => `<g transform="translate(${x} ${y})" opacity="0.9">${mark(0, 0, 10, core.red, { plain: true })}</g>`).join('')}
    <rect x="0" y="0" width="${w}" height="${h}" fill="none" stroke="${core.ink}" stroke-width="0.15" opacity="0.4"/>
    ${inner}
  </svg>`;
  const m = logo.minSize;
  const size = (art, px, name, note) => `<tr><td style="width:150px;height:40px">${art}</td><td><b>${px}</b></td><td>${name}</td><td class="mute">${note}</td></tr>`;
  return sheet({
    section: 1,
    title: 'Protection et tailles',
    lead: `Le logo respire d'un bras du symbole sur chaque côté. Rien n'entre dans cette zone. ${tagNew}`,
    body: `<div class="col" style="flex:1.2">
      <div class="tile paper" style="flex:1;padding:18px 26px"><div class="stage">${guide}</div>
        <div class="cap rule-t"><span class="label">Zone de protection</span><span class="label mute">1 bras = un tiers de la hauteur du symbole</span></div></div>
    </div>
    <div class="col" style="flex:1">
      <p class="label sq" style="border-top:1px solid currentColor;padding-top:10px">Tailles minimum à l'écran</p>
      <table style="margin-top:8px"><tbody>
        ${size(L(symbol(core.ink), m.symbolPx), `${m.symbolPx} px`, 'Symbole complet', 'En dessous, les flèches se bouchent')}
        ${size(L(symbol(core.ink, { plain: true }), m.symbolSimplifiedPx), `${m.symbolSimplifiedPx} px`, 'Symbole simplifié', 'Croix pleine, sans flèches')}
        ${size(L(horizontal('julesgilli', INKS.black).replace(MARK, CROSS), m.lockupHeightPx), `${m.lockupHeightPx} px de haut`, 'Version horizontale', 'Symbole simplifié en dessous de 24 px')}
        ${size(L(stacked('julesgilli', INKS.black), 44), '44 px de haut', 'Version principale', 'Le nom reste lisible')}
      </tbody></table>
      <p class="label sq" style="border-top:1px solid currentColor;padding-top:10px;margin-top:16px">Tailles minimum imprimées</p>
      <table style="margin-top:8px"><tbody>
        <tr><td style="width:150px"><b>${m.symbolMm} mm</b></td><td>Symbole complet</td></tr>
        <tr><td><b>${m.lockupHeightMm} mm de haut</b></td><td>Version horizontale</td></tr>
      </tbody></table>
      <div class="note" style="margin-top:auto">Entre le symbole et le nom, l'écart est fixe : un bras. Il ne se resserre pas quand le logo rétrécit, c'est tout le bloc qui change d'échelle.</div>
    </div>`,
  });
}

export function logoDonts() {
  const base = L(horizontal('julesgilli', INKS.black), 26);
  const item = (art, text, cls = 'paper') => `<div class="tile ${cls}"><div class="stage no">${art}</div><div class="cap rule-t"><span class="label">${text}</span></div></div>`;
  const purple = horizontal('julesgilli', { mark: '#7B3FF2', text: '#7B3FF2', second: '#7B3FF2' });
  const rounded = `<span style="display:flex;align-items:center;gap:9px"><svg viewBox="-2 -2 34 34" style="height:30px"><path d="${CROSS}" fill="${core.ink}" stroke="${core.ink}" stroke-width="4" stroke-linejoin="round"/></svg><span style="font-family:Anton;font-size:31px;line-height:1;text-transform:uppercase">Jules Gilli</span></span>`;
  const otherFont = `<span style="display:flex;align-items:center;gap:9px">${L(symbol(core.ink), 26)}<span style="font-family:Newsreader,Georgia,serif;font-style:italic;font-size:30px;line-height:1">Jules Gilli</span></span>`;
  const redName = L(horizontal('julesgilli', { mark: core.ink, text: core.red, second: core.red }), 26);
  return sheet({
    section: 1,
    title: 'Les interdits',
    lead: 'Huit façons d\'abîmer le logo. Aucune n\'est permise, même « juste pour cette fois ».',
    body: `<div class="grid" style="grid-template-columns:repeat(4,1fr);grid-template-rows:1fr 1fr;flex:1">
      ${item(`<span style="transform:scaleX(1.45)">${base}</span>`, 'Étirer ou écraser')}
      ${item(`<span style="transform:rotate(-12deg)">${base}</span>`, 'Incliner')}
      ${item(L(purple, 26), 'Changer de couleur')}
      ${item(redName, 'Mettre le nom en rouge')}
      ${item(`<span style="filter:drop-shadow(4px 5px 3px rgba(0,0,0,.45))">${base}</span>`, 'Ajouter une ombre ou un effet')}
      ${item(rounded, 'Arrondir les angles')}
      ${item(otherFont, 'Composer le nom autrement')}
      ${item(`<img src="${SHOTS}/hello-garden/01-800.webp" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"><span style="position:relative">${L(horizontal('julesgilli', INKS.white), 26)}</span>`, 'Poser sur une image sans voile', 'ink')}
    </div>`,
  });
}
