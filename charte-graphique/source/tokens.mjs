// Single source of truth for the brand. build.mjs turns this into tokens.json, tokens.css,
// the Unity USS variables and every value printed in the PDF, so they can never disagree.

export const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h) => {
  const [r, g, b] = hexToRgb(h).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** WCAG contrast ratio between two hex colours. */
export const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/** `amount` of `a` laid over `b` (0..1), as a flat hex. */
export const mix = (a, b, amount) => {
  const [ra, rb] = [hexToRgb(a), hexToRgb(b)];
  return '#' + ra.map((v, i) => Math.round(v * amount + rb[i] * (1 - amount)).toString(16).padStart(2, '0')).join('').toUpperCase();
};

export const VERSION = '1.0';
export const DATE = '2026-12-05';

// ---------------------------------------------------------------- colour
export const core = {
  paper: '#F2EFE6',
  ink: '#121212',
  red: '#C8321F',
  redBright: '#E8563F',
  card: '#E3DFD4',
  night: '#141414',
};

/** The two themes of the brand's own surfaces (site, documents, images). */
export const theme = {
  light: {
    bg: core.paper,
    surface: core.card,
    border: '#C9C4B6',
    borderStrong: core.ink,
    text: core.ink,
    textMuted: '#4A4842',
    textFaint: '#777671',
    accent: core.red,
    onAccent: core.paper,
    focus: core.red,
  },
  dark: {
    bg: core.night,
    surface: '#1F1F1D',
    border: '#3A3936',
    borderStrong: core.paper,
    text: core.paper,
    textMuted: '#B5B1A7',
    textFaint: '#8A877F',
    accent: core.redBright,
    onAccent: core.ink,
    focus: core.redBright,
  },
};

const fn = (fg, base) => ({ fg, bg: mix(fg, base, 0.14) });
export const functional = {
  light: {
    success: fn('#17603C', core.paper),
    warning: fn('#6B4700', core.paper),
    error: fn('#A3123C', core.paper),
    info: fn('#1F4FA8', core.paper),
  },
  dark: {
    success: fn('#5CC48A', theme.dark.surface),
    warning: fn('#F2C230', theme.dark.surface),
    error: fn('#FF7A93', theme.dark.surface),
    info: fn('#8AB0F7', theme.dark.surface),
  },
};

/**
 * Inside the Unity Editor the window keeps the editor's own greys (use Unity's USS variables for
 * them); only these come from the brand. The greys below are the editor's defaults, printed so a
 * mock-up or a screenshot can be checked, not to be hard-coded in a tool.
 */
export const unity = {
  dark: {
    editor: { window: '#383838', inset: '#2A2A2A', toolbar: '#3C3C3C', tabBar: '#282828', border: '#232323', text: '#D2D2D2', textMuted: '#9A9A9A', button: '#585858' },
    brand: { header: core.ink, onHeader: core.paper, accent: core.red, onAccent: core.paper, accentGraphic: core.redBright, focus: core.redBright, ...Object.fromEntries(Object.entries(functional.dark).map(([k, v]) => [k, v.fg])) },
  },
  light: {
    editor: { window: '#C8C8C8', inset: '#F0F0F0', toolbar: '#CBCBCB', tabBar: '#A5A5A5', border: '#999999', text: '#090909', textMuted: '#4D4D4D', button: '#E4E4E4' },
    brand: { header: core.ink, onHeader: core.paper, accent: core.red, onAccent: core.paper, accentGraphic: core.red, focus: core.red, ...Object.fromEntries(Object.entries(functional.light).map(([k, v]) => [k, v.fg])) },
  },
};

/** Share of a composition each ink should take, in percent. */
export const proportions = { paper: 70, ink: 22, red: 8 };

// ---------------------------------------------------------------- type
export const font = {
  family: {
    display: { name: 'Anton', stack: "Anton, 'Archivo', 'Arial Narrow', sans-serif", file: 'Anton/Anton-Regular.ttf', role: 'Titres' },
    text: { name: 'Archivo', stack: "Archivo, 'Helvetica Neue', Arial, sans-serif", file: 'Archivo/Archivo[wdth,wght].ttf', role: 'Texte, interface, étiquettes' },
    mono: { name: 'JetBrains Mono', stack: "'JetBrains Mono', Consolas, monospace", file: 'JetBrainsMono/JetBrainsMono[wght].ttf', role: 'Code, chemins, valeurs' },
    editorial: { name: 'Newsreader', stack: 'Newsreader, Georgia, serif', file: 'Newsreader/Newsreader-Italic[opsz,wght].ttf', role: 'Accroches en italique (facultatif)' },
  },
  weight: { regular: 400, medium: 500, semibold: 600, bold: 700 },
  /** Fixed sizes in px for documents, images and tools. On the site the titles are fluid (clamp). */
  style: {
    display: { family: 'display', size: 96, lineHeight: 0.86, letterSpacing: 0, weight: 400, uppercase: true, use: 'Mot géant, couverture' },
    h1: { family: 'display', size: 64, lineHeight: 0.9, letterSpacing: 0, weight: 400, uppercase: true, use: 'Titre de page' },
    h2: { family: 'display', size: 40, lineHeight: 0.95, letterSpacing: 0, weight: 400, uppercase: true, use: 'Titre de section' },
    h3: { family: 'text', size: 28, lineHeight: 1.12, letterSpacing: -0.025, weight: 400, use: 'Sous-titre, chapeau' },
    bodyLarge: { family: 'text', size: 19, lineHeight: 1.35, letterSpacing: 0, weight: 400, use: 'Texte courant du site' },
    body: { family: 'text', size: 15, lineHeight: 1.4, letterSpacing: 0, weight: 400, use: 'Texte courant, interface' },
    caption: { family: 'text', size: 13, lineHeight: 1.3, letterSpacing: 0, weight: 400, use: 'Légende' },
    label: { family: 'text', size: 13, lineHeight: 1.25, letterSpacing: 0.01, weight: 500, stretch: 62, uppercase: true, use: 'Étiquette, métadonnée' },
    mono: { family: 'mono', size: 13, lineHeight: 1.5, letterSpacing: 0, weight: 400, use: 'Code, chemin de fichier' },
  },
};

// ---------------------------------------------------------------- shape and space
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 6: 24, 8: 32, 12: 48, 16: 64, 24: 96 };
export const layout = { pagePadding: { mobile: 12, desktop: 16 }, gap: 12, headerHeight: { mobile: 56, desktop: 64 }, contentMax: 1344, columns: 12, gutter: 24 };
export const shape = {
  radius: 0,
  shadow: 'none',
  gradient: 'none',
  border: { hairline: 1, strong: 2 },
  focusRing: { width: 2, offset: 3 },
  square: 9,
};
export const icon = { grid: 16, stroke: 2, cap: 'square', join: 'miter', padding: 1, fill: 'none, sauf triangles et carrés pleins' };

// ---------------------------------------------------------------- motion
export const motion = {
  easing: {
    inOut: { value: [0.76, 0, 0.24, 1], use: 'Coupes franches : menu, masques, volets' },
    out: { value: [0.16, 1, 0.3, 1], use: 'Apparitions et survols : lignes qui montent, zoom' },
    linear: { value: [0, 0, 1, 1], use: 'Bandeaux défilants' },
    standard: { value: [0.25, 0.1, 0.25, 1], use: 'Fondus de couleur (ease)' },
  },
  duration: {
    instant: { ms: 120, use: "Inversion d'une ligne au survol" },
    fast: { ms: 250, use: 'Couleur au survol' },
    base: { ms: 400, use: 'Soulignement, décalage' },
    menuOut: { ms: 480, use: 'Le menu remonte' },
    menuIn: { ms: 650, use: 'Le menu descend' },
    slow: { ms: 700, use: 'Passage clair/sombre, mise au point' },
    reveal: { ms: 1000, use: 'Ligne de titre qui monte' },
    draw: { ms: 1400, use: 'Le symbole se trace' },
  },
  stagger: { line: 70, word: 18, letter: 45 },
  marquee: { seconds: [40, 70] },
};

// ---------------------------------------------------------------- logo
export const logo = {
  /** The symbol is drawn on a 30 x 30 grid; one arm is 10 units wide. */
  grid: 30,
  arm: 10,
  clearspace: 'un bras du symbole (1/3 de sa hauteur) sur les quatre côtés',
  minSize: { symbolPx: 24, symbolSimplifiedPx: 12, lockupHeightPx: 16, symbolMm: 8, lockupHeightMm: 5 },
};

export const tokens = { meta: { name: 'Jules Gilli', product: 'JulesTools', version: VERSION, date: DATE }, color: { core, theme, functional, unity, proportions }, font, space, layout, shape, icon, motion, logo };
