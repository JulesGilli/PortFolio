// The logo, built from the mark of the site (src/duo/Mark.tsx) and the name set in Anton, outlined
// once (anton-paths.json) so the SVG files need no font.
import { readFileSync } from 'node:fs';
import { core } from './tokens.mjs';

const anton = JSON.parse(readFileSync(new URL('./anton-paths.json', import.meta.url), 'utf8'));
/** Cap height of the outlines, which were taken at a font size of 1000. */
const CAP = (anton.capHeight / anton.unitsPerEm) * 1000;

export const CROSS = 'M10 0H20V10H30V20H20V30H10V20H0V10H10Z';
export const ARROWS = 'M3 15L6.5 12V18ZM27 15L23.5 12V18ZM15 3L12 6.5H18ZM15 27L12 23.5H18Z';
/** The mark: a d-pad with its four arrows cut out, on a 30 x 30 grid. */
export const MARK = CROSS + ARROWS;

const r = (n) => +n.toFixed(3);

/** The mark as an SVG fragment, `size` units square, its corner at (x, y). */
export function mark(x, y, size, fill, { plain = false, outline = false } = {}) {
  const t = `translate(${r(x)} ${r(y)}) scale(${r(size / 30)})`;
  if (outline) return `<path transform="${t}" d="${MARK}" fill="none" stroke="${fill}" stroke-width="${r(30 / size)}" />`;
  return `<path transform="${t}" d="${plain ? CROSS : MARK}" fill="${fill}" fill-rule="evenodd" />`;
}

/** A word in Anton whose capitals are `cap` units tall, its top-left corner at (x, y). Returns the fragment and its width. */
export function word(text, x, y, cap, fill) {
  const g = anton[text];
  if (!g) throw new Error(`no outline for "${text}"`);
  const s = cap / CAP;
  const width = (g.box[2] - g.box[0]) * s;
  return { svg: `<path transform="translate(${r(x - g.box[0] * s)} ${r(y + cap)}) scale(${r(s)})" d="${g.d}" fill="${fill}" />`, width, advance: g.adv * s };
}

const svg = (w, h, body, bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(w)} ${r(h)}" width="${r(w)}" height="${r(h)}">${bg ? `<rect width="${r(w)}" height="${r(h)}" fill="${bg}"/>` : ''}${body}</svg>`;

/**
 * The name: one word, or JULES + TOOLS in two inks.
 * Returns the fragment and its width for capitals `cap` tall.
 */
function name(brand, x, y, cap, c) {
  if (brand === 'julestools') {
    if (c.second === c.text) return word('JULESTOOLS', x, y, cap, c.text);
    const a = word('JULES', x, y, cap, c.text);
    // TOOLS starts at its own side bearing, as it does inside the single word
    const s = cap / CAP;
    const b2 = word('TOOLS', x + a.advance + anton.TOOLS.box[0] * s - anton.JULES.box[0] * s, y, cap, c.second);
    return { svg: a.svg + b2.svg, width: a.advance - anton.JULES.box[0] * s + anton.TOOLS.box[2] * s };
  }
  return word('JULES GILLI', x, y, cap, c.text);
}

/** Capitals overshoot their cap height slightly; the artboard keeps that sliver. */
const BLEED = 0.4;

/** Horizontal lockup: mark and capitals share one height (30), one arm (10) apart. */
export function horizontal(brand, c, bg) {
  const n = name(brand, 40, BLEED, 30, c);
  return svg(40 + n.width, 30 + BLEED * 2, mark(0, BLEED, 30, c.mark) + n.svg, bg);
}

/** Main logo: the mark above the name, twice the height of the capitals, half a capital apart. */
export function stacked(brand, c, bg) {
  const cap = 20;
  const probe = name(brand, 0, 0, cap, c);
  const w = probe.width;
  const n = name(brand, 0, 40 + 10, cap, c);
  return svg(w, 40 + 10 + cap + BLEED, mark((w - 40) / 2, 0, 40, c.mark) + n.svg, bg);
}

export function symbol(fill, { plain = false, outline = false } = {}) {
  return svg(30, 30, mark(0, 0, 30, fill, { plain, outline }));
}

/** A square tile: the mark at `ratio` of the side, centred. Favicon (paper on ink), avatar (ink on red). */
export function tile(bg, fill, { ratio = 0.62, plain = false } = {}) {
  const size = 64 * ratio;
  return svg(64, 64, mark((64 - size) / 2, (64 - size) / 2, size, fill, { plain }), bg);
}

export const INKS = {
  color: { mark: core.red, text: core.ink, second: core.red },
  colorOnDark: { mark: core.red, text: core.paper, second: core.red },
  black: { mark: core.ink, text: core.ink, second: core.ink },
  white: { mark: core.paper, text: core.paper, second: core.paper },
};

/** Every file of the logo kit: name -> svg source. */
export function kit() {
  const out = {};
  for (const [brand, label] of [['julesgilli', 'jules-gilli'], ['julestools', 'julestools']]) {
    for (const [ink, c] of Object.entries(INKS)) {
      const suffix = { color: 'couleur', colorOnDark: 'couleur-fond-sombre', black: 'noir', white: 'blanc' }[ink];
      out[`${label}-principal-${suffix}`] = stacked(brand, c);
      out[`${label}-horizontal-${suffix}`] = horizontal(brand, c);
    }
  }
  out['symbole-rouge'] = symbol(core.red);
  out['symbole-noir'] = symbol(core.ink);
  out['symbole-blanc'] = symbol(core.paper);
  out['symbole-contour-rouge'] = symbol(core.red, { outline: true });
  out['symbole-simplifie-noir'] = symbol(core.ink, { plain: true });
  out['favicon'] = tile(core.ink, core.paper);
  out['favicon-16'] = tile(core.ink, core.paper, { ratio: 0.75, plain: true });
  out['avatar'] = tile(core.red, core.ink, { ratio: 0.5 });
  return out;
}
