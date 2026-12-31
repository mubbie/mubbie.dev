// ─── The "Been there" sticker, printed ───

const PICTURE = `<defs>
  <path id="cut" d="M-105 14V9a105 102 0 0 1 210 0v5l11 3v60Q0 109-116 77V17Z"/>
  <clipPath id="sky"><path d="M-96 18V8a96 92 0 0 1 192 0v10Q0 42-96 18"/></clipPath>
  <path id="fir" d="M0 0l-13 1 7-10-5 1 7-12-5 2 6-11-3 1 6-16 6 16-3-1 6 11-5-2 7 12-5-1 7 10Z"/>
 </defs>
 <g>
  <use href="#cut" fill="#103f35" stroke="#fffdf2" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/>
  <g clip-path="url(#sky)">
   <path fill="#a3dfc6" d="M-97-90H97V40H-97z"/>
   <circle fill="#fff3b2" cx="29" cy="-44" r="26"/>
   <path fill="#fffef1" d="M-69-51h32l-5-3h-7q-6-9-13 0zM48-23h35l-9-6-6 1q-7-5-12 1z"/>
   <path fill="#539c83" d="M-99-22l21-9 25 14 24-9 40 11 28-11 44 20 19-9v46H-99Z"/>
   <path fill="#236858" d="M-95 0l44-27 25-22 14-2 6-6 8 5 10 3 12 15L75 0Z"/>
   <path fill="#fffbea" d="M-59-20l33-29 14-2 6-6 8 5 10 3 12 15 13 9-23-9-8-10 3 12-12-11-12 20 3-18-17 15 7-13Z"/>
   <path fill="#164d43" d="M-97-11L-62-9-35-17 3-5 35-9 67-18 99-8V17H-97Z"/>
   <path fill="#7ac5b7" d="M-98-3H97V38H-98Z"/>
   <path stroke="#fff4bf" stroke-width="1.5" d="M12 1h30M5 5h16m-6 5h23m-14 6h17m-89-11h35m-19 7h9"/>
   <g fill="#103f35">
    <path d="M-96-9Q-76 5-46 11T-8 19Q12 27 34 25Q54 21 68 11T96 5V40H-96Z"/>
    <use href="#fir" transform="translate(-76 9) scale(1.32)"/><use href="#fir" x="-56" y="11"/>
    <use href="#fir" transform="translate(-40 15) scale(.68)"/><use href="#fir" x="79" y="12"/>
    <use href="#fir" transform="translate(61 20) scale(.8)"/>
    <path d="M-53-65q6-2 9 2 3-6 9-5-6 2-9 9-3-5-9-6M-33-72q4 0 6 2 2-4 6-4l-6 7Z"/>
    <path d="M-16 10H21l-6 6h-25Z"/>
   </g>
   <path fill="#fffbea" d="M-12 10V5h5V1H9v4h7v5Z"/>
   <path stroke="#164d43" stroke-width="2.8" stroke-dasharray="3 2" d="M-10 8H15M-5 4H8"/>
   <path fill="#ef9149" d="M-3 1v-5h5v5Z"/>
  </g>
  <path fill="none" stroke="#ffd785" stroke-width="2" d="M-109 24Q0 53 109 24M-109 72Q0 101 109 72"/>
 </g>`;

// What it's cut to, as points round the edge, in its own units (240 by 194, from the middle)
const EDGE = [
  ...Array.from({ length: 25 }, (_, i) => { const a = Math.PI * (1 + i / 24); return [108 * Math.cos(a), 9 + 105 * Math.sin(a)]; }),
  [119, 15], [119.5, 79], ...Array.from({ length: 11 }, (_, i) => { const t = 1 - (i + 1) / 12; return [119 * (2 * t - 1), 80 * ((1 - t) ** 2 + t * t) + 2 * (1 - t) * t * 113]; }), [-119.5, 79], [-119, 15],
];
// The words, letter by letter along the banner
function words(g, news) {
  Object.assign(g, { font: `500 34px ${news}`, fillStyle: '#fff9df', textBaseline: 'alphabetic' });
  const text = 'Been there', on = (t) => [-108 + 216 * t, 61 + 58 * t * (1 - t)];
  const steps = [[0, 0]];
  for (let i = 1; i <= 200; i++) { const [a, b] = [on((i - 1) / 200), on(i / 200)]; steps.push([i / 200, steps[i - 1][1] + Math.hypot(b[0] - a[0], b[1] - a[1])]); }
  const long = steps[200][1], from = (long - g.measureText(text).width) / 2;
  [...text].forEach((letter, i) => {
    const mid = from + g.measureText(text.slice(0, i + 1)).width - g.measureText(letter).width / 2;
    const t = steps.find(([, l]) => l >= mid)[0];
    g.save(); g.translate(...on(t)); g.rotate(Math.atan2(58 * (1 - 2 * t), 216)); g.fillText(letter, -g.measureText(letter).width / 2, 0); g.restore();
  });
}

export const BEEN = {
  name: 'Been there sticker',
  wide: 240, high: 194, room: 18, picture: PICTURE, words, says: 'Been there', edge: EDGE,
  loose: [-0.76, -0.65],
  corner: (x, y) => x > 60 && y > 28,
  size: (m) => (m.tall ? m.W * 0.54 : Math.min(Math.max(m.W * 0.29, 190), 290)),
  spots: { wide: { x: 0.225, y: 0.165, rot: 5.5 }, tall: { x: 0.13, y: 0.235, rot: 5.5 } },
};
