// How a site looks, kept apart from what's on it. Any style goes with any template.
// Colors are [paper, ink, soft ink, line, accent], for light and then dark. Ink, soft ink and accent
// all read at 4.5:1 or better on their paper, and tests/maker.test.mjs checks every one.
export const PALETTES = {
  meadow: { name: 'Meadow', light: ['#fbfdfb', '#1c1c1c', '#595959', '#dbe2dc', '#137a38'], dark: ['#0b0f0c', '#ececec', '#a9aeaa', '#263029', '#4ade80'] },
};

const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const TYPES = {
  plain: { name: 'Plain', display: { font: SANS, weight: 650, track: '-0.02em', lead: 1.08 }, text: { font: SANS, size: 1.0625, lead: 1.55 } },
};
export const CORNERS = { square: ['Square', '0'], soft: ['Soft', '0.5rem'], round: ['Round', '1.25rem'] };
export const SPACES = { snug: ['Snug', 0.8], easy: ['Easy', 1], airy: ['Airy', 1.3] };
export const PAPERS = {
  plain: { name: 'Plain' },
  dots: { name: 'Dots', css: 'background-image: radial-gradient(circle at 1px 1px, var(--line) 1px, transparent 0); background-size: 1.5rem 1.5rem;' },
  ruled: { name: 'Ruled', css: 'background-image: linear-gradient(transparent calc(100% - 1px), var(--line) 0); background-size: 100% 2rem;' },
  squares: { name: 'Squares', css: 'background-image: linear-gradient(var(--line) 1px, transparent 0), linear-gradient(90deg, var(--line) 1px, transparent 0); background-size: 1.5rem 1.5rem;' },
};
export const PLAIN = { palette: 'meadow', type: 'plain', corner: 'soft', space: 'easy', paper: 'plain' };

const own = (all, id, or) => (Object.hasOwn(all, id ?? '') ? id : or);
// Whatever comes in, a style that exists comes out
export const styleOf = (s = {}, base = PLAIN) => ({
  palette: own(PALETTES, s.palette, base.palette), type: own(TYPES, s.type, base.type), corner: own(CORNERS, s.corner, base.corner),
  space: own(SPACES, s.space, base.space), paper: own(PAPERS, s.paper, base.paper),
});

export function tokens(style) {
  const p = PALETTES[style.palette], t = TYPES[style.type], [light, dark] = [p.light, p.dark], paper = PAPERS[style.paper].css;
  const color = (name, i) => `  --${name}: light-dark(${light[i]}, ${dark[i]});`;
  return `/* Your colors, as light-dark(on light screens, on dark ones) */
:root {
  color-scheme: light dark;
${['paper', 'ink', 'soft', 'line', 'accent'].map(color).join('\n')}

  /* Your letters */
  --display: ${t.display.font};
  --display-weight: ${t.display.weight};
  --display-track: ${t.display.track};
  --display-lead: ${t.display.lead};
  --text: ${t.text.font};
  --text-size: ${t.text.size}rem;
  --text-lead: ${t.text.lead};

  /* Corners, and how much room everything gets */
  --corner: ${CORNERS[style.corner][1]};
  --space: ${SPACES[style.space][1]}rem;
}
:root[data-theme="light"] { color-scheme: light; }
:root[data-theme="dark"] { color-scheme: dark; }
${paper ? `body { ${paper} }\n` : ''}`;
}
