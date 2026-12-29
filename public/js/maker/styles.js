// How a site looks, kept apart from what's on it, so any style goes with any template.
// The palettes, type and recipes are Astra's. tests/maker.test.mjs checks that every ink reads on its paper.

// [paper, ink, soft ink, line, accent]. On an accent, use the paper color for words
export const PALETTES = {
  postmark: { name: 'Postmark', light: ['#f3f5f8', '#14213a', '#4b586f', '#bcc6d4', '#c2182b'], dark: ['#121a29', '#f1f4f9', '#b2bdce', '#37445a', '#ff8088'] },
  tomato: { name: 'Tomato', light: ['#ff5138', '#180f0b', '#3a1a10', '#d13923', '#260f08'], dark: ['#1d1715', '#fff2e4', '#e1b7a7', '#50352f', '#ff674c'] },
  lichen: { name: 'Lichen', light: ['#eaf0df', '#152f23', '#425945', '#b5c5ab', '#245c32'], dark: ['#10251f', '#f0f4db', '#b8c8af', '#3c5647', '#c2ed6b'] },
  bindery: { name: 'Bindery', light: ['#17392e', '#f4f1e4', '#b9cabb', '#3f6153', '#ffb35c'], dark: ['#0f241d', '#f4f1e4', '#adc0b2', '#335145', '#ffb35c'] },
  glacier: { name: 'Glacier', light: ['#e4f2fb', '#112038', '#435871', '#b2c8da', '#0749a3'], dark: ['#0d2138', '#eaf6ff', '#a6c6dc', '#2c4967', '#83d5ff'] },
  carbon: { name: 'Carbon', light: ['#fafaf9', '#161615', '#575755', '#c9c9c6', '#292928'], dark: ['#171716', '#f5f5f2', '#bdbdb5', '#474744', '#ffffff'] },
  marmalade: { name: 'Marmalade', light: ['#ffb02e', '#2a1500', '#573200', '#cf8512', '#7a1d00'], dark: ['#2a1708', '#ffedcf', '#e0b27a', '#66401d', '#ffb02e'] },
  rosewood: { name: 'Rosewood', light: ['#ffc2cf', '#3a0b18', '#702f42', '#e394a6', '#8c0f35'], dark: ['#370d1b', '#ffe3e9', '#e5a8b6', '#6f3044', '#ff9db3'] },
  pool: { name: 'Pool', light: ['#ccf4ec', '#062e33', '#275959', '#88cec1', '#00535d'], dark: ['#042729', '#e2fff9', '#a3d2ca', '#2e5859', '#57ecda'] },
  blueprint: { name: 'Blueprint', light: ['#1c40d6', '#ffffff', '#d3dcff', '#5e78e6', '#ffec5c'], dark: ['#0a1c74', '#f3f5ff', '#bccbff', '#3f55b4', '#ffec5c'] },
  pollen: { name: 'Pollen', light: ['#ffe450', '#211f13', '#594b1b', '#cfaf20', '#6f280e'], dark: ['#242212', '#fff8d0', '#d3c792', '#585531', '#ffe450'] },
  studio: { name: 'Studio', light: ['#ffffff', '#111518', '#505b61', '#c4cbd0', '#b1210d'], dark: ['#111416', '#f7f8f9', '#b6bec4', '#374147', '#ff7e62'] },
};

// Letters come from the computer reading the page, or from four open fonts that travel with the site
// The number says how wide its letters run beside Helvetica's, for names set as big as the page
const face = (set, name, stack, ...files) => ({ set, stack: name ? `"${name}", ${stack}` : stack, name, files });
const SERIF = face(.95, 'Source Serif 4', 'Georgia, "Times New Roman", serif', ['source-serif-4-500.woff2', '500'], ['source-serif-4-500-italic.woff2', '500', 'italic']);
const PLEX = face(.98, 'IBM Plex Sans', 'system-ui, sans-serif', ['plex-sans-400-600.woff2', '400 600']);
const MONO = face(1.5, 'IBM Plex Mono', 'ui-monospace, Consolas, monospace', ['plex-mono-400.woff2', '400'], ['plex-mono-500.woff2', '500']);
const SCRIPT = face(.7, 'Caveat', '"Segoe Print", cursive', ['caveat-500.woff2', '500']);
const GEORGIA = face(1, '', 'Georgia, "Times New Roman", serif');
const ROMAN = face(.84, '', '"Times New Roman", Times, serif');
const BOOK = face(.95, '', '"Iowan Old Style", Palatino, "Palatino Linotype", Georgia, serif');
const GROTESK = face(1, '', '"Helvetica Neue", Helvetica, Arial, sans-serif');
const SYSTEM = face(1.02, '', 'system-ui, sans-serif');

// [face, smallest px, largest px, weight, line height, letter spacing in em]
export const TYPES = {
  dispatch: { name: 'Dispatch', display: [SERIF, 38, 72, 500, 1.05, -0.036], text: [SERIF, 20, 22, 500, 1.48, -0.012], small: [PLEX, 15, 16, 500, 1.4, 0] },
  broadside: { name: 'Broadside', display: [GROTESK, 60, 162, 700, 0.93, -0.057], text: [GROTESK, 21, 32, 500, 1.1, -0.034], small: [GROTESK, 16, 18, 500, 1.35, -0.01] },
  almanac: { name: 'Almanac', display: [BOOK, 40, 80, 400, 1.04, -0.042], text: [GEORGIA, 18, 21, 400, 1.56, -0.006], small: [SYSTEM, 15, 16, 500, 1.4, 0] },
  survey: { name: 'Survey', display: [GROTESK, 48, 96, 700, 1, -0.06], text: [SERIF, 19, 23, 500, 1.42, -0.012], small: [GROTESK, 15, 16, 500, 1.4, 0] },
  daily: { name: 'Daily', display: [PLEX, 36, 64, 600, 1.08, -0.04], text: [SYSTEM, 17, 19, 400, 1.55, 0], small: [PLEX, 15, 16, 500, 1.4, 0] },
  ledger: { name: 'Ledger', display: [MONO, 32, 56, 500, 1.1, -0.05], text: [PLEX, 17, 18, 400, 1.5, 0.002], small: [MONO, 15, 15, 400, 1.5, 0] },
  folio: { name: 'Folio', display: [ROMAN, 46, 92, 400, 1, -0.045], text: [GROTESK, 18, 20, 400, 1.5, -0.01], small: [GROTESK, 15, 16, 500, 1.4, 0] },
  margins: { name: 'Margins', display: [SCRIPT, 46, 84, 500, 1, 0], text: [GEORGIA, 18, 20, 400, 1.56, 0], small: [GEORGIA, 16, 17, 400, 1.45, 0] },
  signal: { name: 'Signal', display: [SYSTEM, 40, 76, 700, 1.02, -0.046], text: [MONO, 16, 17, 400, 1.6, -0.012], small: [SYSTEM, 15, 16, 500, 1.4, 0] },
};
export const SHAPES = { soft: { name: 'Soft', corner: '0.5rem', rule: '1px' }, cut: { name: 'Cut', corner: '0', rule: '1px' }, block: { name: 'Block', corner: '0', rule: '3px' } };
export const SPACES = { tight: { name: 'Tight', row: 0.5, gap: 1.75, gutter: 1 }, regular: { name: 'Regular', row: 0.875, gap: 3, gutter: 1.25 }, open: { name: 'Open', row: 1.25, gap: 4.5, gutter: 1.5 } };
const dot = (size, r, strength) => `radial-gradient(circle, color-mix(in srgb, var(--ink) ${strength}%, transparent) ${r}px, transparent ${r + 0.4}px) 0 0 / ${size}rem ${size}rem`;
export const PAPERS = {
  plain: { name: 'Plain' },
  fleck: { name: 'Fleck', css: [dot(3.1, 0.6, 14), dot(4.3, 0.5, 12), dot(5.7, 0.7, 10)].join(', ') },
  dots: { name: 'Dots', css: dot(1.5, 0.8, 16) },
};

export const PLAIN = { palette: 'studio', type: 'daily', shape: 'soft', space: 'regular', paper: 'plain' };
const ALL = { palette: PALETTES, type: TYPES, shape: SHAPES, space: SPACES, paper: PAPERS };
const HEX = /^#[\da-f]{6}$/i;
// Whatever comes in, a style that exists comes out
export const styleOf = (s = {}, base = PLAIN) => ({
  ...Object.fromEntries(Object.entries(ALL).map(([k, all]) => [k, [s[k], base[k], PLAIN[k]].find((id) => Object.hasOwn(all, id ?? ''))])),
  accent: HEX.test(s.accent ?? '') ? s.accent.toLowerCase() : '',
});

// ── A color of their own, moved toward the ink only as far as it takes to read ──
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const light = (hex) => rgb(hex).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const readable = (color, paper, ink) => { let t = 0; while (t < 1 && contrast(mix(color, ink, t), paper) < 4.6) t += 0.05; return mix(color, ink, Math.min(1, t)); };
export const colorsOf = (style) => {
  const p = PALETTES[style.palette], own = (set) => (style.accent ? [...set.slice(0, 4), readable(style.accent, set[0], set[1])] : set);
  return { light: own(p.light), dark: own(p.dark) };
};

// On paper the page is white, so whichever of the two is darker does the writing
export const printed = (style) => {
  const [paper, ink, , , accent] = colorsOf(style).light, dark = light(ink) < light(paper) ? ink : paper;
  return ['#ffffff', dark, mix(dark, '#ffffff', 0.25), mix(dark, '#ffffff', 0.7), readable(accent, '#ffffff', dark)];
};

const round = (n) => +n.toFixed(4);
const size = ([, min, max]) => (min === max ? `${round(min / 16)}rem` : `clamp(${round(min / 16)}rem, ${round((min - (max - min) / 3) / 16)}rem + ${round((max - min) / 9.6)}vw, ${round(max / 16)}rem)`);
export const facesOf = (style) => [...new Set(['display', 'text', 'small'].map((k) => TYPES[style.type][k][0]))].filter((f) => f.name);

// fontAt turns a file name into where it's kept: beside the page, on this site, or inside the page itself
// A band of color set the other way round: ink where the paper is, and paper for the words. On dark paper that
// would glare, so there it's the same paper one step up
const slab = ([paper, ink]) => (light(paper) > light(ink) ? [ink, paper] : [mix(paper, ink, 0.1), ink]);

export function tokens(style, fontAt = (file) => `fonts/${file}`) {
  const c = colorsOf(style), t = TYPES[style.type], shape = SHAPES[style.shape], space = SPACES[style.space], paper = PAPERS[style.paper].css;
  const fonts = facesOf(style).flatMap((f) => f.files.map(([file, weight, slant = 'normal']) => `@font-face { font-family: "${f.name}"; src: url(${fontAt(file)}) format("woff2"); font-weight: ${weight}; font-style: ${slant}; font-display: swap; }`));
  const letters = ['display', 'text', 'small'].flatMap((k) => [`  --${k}: ${t[k][0].stack};`, `  --${k}-size: ${size(t[k])};`, `  --${k}-weight: ${t[k][3]};`, `  --${k}-lead: ${t[k][4]};`, `  --${k}-track: ${t[k][5]}em;`]).concat(`  --display-set: ${t.display[0].set};`);
  return `${fonts.length ? `${fonts.join('\n')}\n\n` : ''}:root {
  color-scheme: light dark;

  /* Your colors, as light-dark(on light screens, on dark ones) */
${['paper', 'ink', 'soft', 'line', 'accent'].map((name, i) => `  --${name}: light-dark(${c.light[i]}, ${c.dark[i]});`).join('\n')}
  /* A band the other way round, and the words on it */
${['slab', 'on-slab'].map((name, i) => `  --${name}: light-dark(${slab(c.light)[i]}, ${slab(c.dark)[i]});`).join('\n')}

  /* Your letters. Display is for the big words, small for dates and labels */
${letters.join('\n')}

  /* Corners, lines, and how much room everything gets */
  --corner: ${shape.corner};
  --rule: ${shape.rule};
  --row: ${space.row}rem;
  --gap: ${space.gap}rem;
  --gutter: ${space.gutter}rem;
}
:root[data-theme="light"] { color-scheme: light; }
:root[data-theme="dark"] { color-scheme: dark; }
@media print {
  :root, :root[data-theme] {
${['paper', 'ink', 'soft', 'line', 'accent'].map((name, i) => `    --${name}: ${printed(style)[i]};`).join('\n')}
    --slab: #ffffff;
    --on-slab: ${printed(style)[1]};
  }
}
${paper ? `body { background: ${paper}; }\n` : ''}`;
}
