// ─── The Dartmouth pennant, printed ───
//
// A felt pennant like the ones on dorm walls, as a sticker. The letters are drawn here, as points in a box one
// wide and two high, and get smaller toward the tip the way they're sewn.

const HOIST = -132, TIP = 145, HALF = 52;
const LETTERS = {
  D: ['0-1 .72-1 1-.72 1 .72 .72 1 0 1 0 .78 .08 .78 .08-.78 0-.78', '.4-.76 .58-.76 .67-.64 .67 .64 .58 .76 .4 .76'],
  A: ['.28-1 .72-1 .93 .78 1 .78 1 1 .57 1 .57 .78 .64 .78 .61 .44 .39 .44 .36 .78 .43 .78 .43 1 0 1 0 .78 .07 .78', '.47-.62 .53-.62 .59 .18 .41 .18'],
  R: ['0-1 .7-1 .96-.78 .96-.2 .8-.01 .93 .2 .93 .78 1 .78 1 1 .62 1 .62 .28 .53 .13 .4 .13 .4 .78 .48 .78 .48 1 0 1 0 .78 .08 .78 .08-.78 0-.78', '.4-.76 .55-.76 .64-.65 .64-.25 .55-.13 .4-.13'],
  T: ['0-1 1-1 1-.4 .82-.4 .77-.76 .66-.76 .66 .78 .8 .78 .8 1 .2 1 .2 .78 .34 .78 .34-.76 .23-.76 .18-.4 0-.4'],
  M: ['0-1 .3-1 .5-.08 .7-1 1-1 1-.78 .94-.78 .94 .78 1 .78 1 1 .63 1 .63 .78 .69 .78 .69-.3 .55 .42 .45 .42 .31-.3 .31 .78 .37 .78 .37 1 0 1 0 .78 .06 .78 .06-.78 0-.78'],
  O: ['.26-1 .74-1 1-.74 1 .74 .74 1 .26 1 0 .74 0-.74', '.42-.76 .58-.76 .67-.64 .67 .64 .58 .76 .42 .76 .33 .64 .33-.64'],
  U: ['0-1 .46-1 .46-.78 .39-.78 .39 .64 .46 .76 .55 .76 .62 .64 .62-.78 .55-.78 .55-1 1-1 1-.78 .93-.78 .93 .76 .7 1 .3 1 .07 .76 .07-.78 0-.78'],
  H: ['0-1 .45-1 .45-.78 .38-.78 .38-.13 .62-.13 .62-.78 .55-.78 .55-1 1-1 1-.78 .93-.78 .93 .78 1 .78 1 1 .55 1 .55 .78 .62 .78 .62 .13 .38 .13 .38 .78 .45 .78 .45 1 0 1 0 .78 .07 .78 .07-.78 0-.78'],
};
const high = (x) => HALF * (TIP - x) / (TIP - HOIST) * 0.72;

function word(text, from, to) {
  // Each letter is as wide as its height there asks for, by however much fits
  const lay = (k) => {
    let x = from;
    const spots = [...text].map((c) => {
      const w = high(x) * k * (c === 'M' ? 1.3 : 1);
      const at = [c, x, w];
      x += w * (c === 'M' ? 1.12 : 1.16);
      return at;
    });
    return [spots, x];
  };
  let [a, b] = [0.2, 2];
  for (let i = 0; i < 30; i++) { const k = (a + b) / 2; if (lay(k)[1] > to) b = k; else a = k; }
  return lay(a)[0].map(([c, x0, w]) => LETTERS[c].map((line) => {
    const n = line.match(/-?[\d.]+/g).map(Number);
    let d = '';
    for (let i = 0; i < n.length; i += 2) { const x = x0 + n[i] * w; d += `${i ? 'L' : 'M'}${x.toFixed(2)} ${(n[i + 1] * high(x)).toFixed(2)}`; }
    return `${d}Z`;
  }).join('')).join('');
}

const FELT = `M${HOIST} ${-HALF}L${TIP} 0L${HOIST} ${HALF}Z`;
const CUT = `M-148-55H${HOIST}L${TIP} 0L${HOIST} 55H-148Z`;
const picture = `<path d="${CUT}" fill="#fffdf4" stroke="#fffdf4" stroke-width="8" stroke-linejoin="round"/>
  <path d="${FELT}" fill="#126a40"/>
  <path d="M${HOIST} ${-HALF}L${TIP} 0L${HOIST} ${-HALF + 9}Z" fill="#fff" opacity=".07"/>
  <path d="M${HOIST} ${HALF}L${TIP} 0L${HOIST} ${HALF - 9}Z" fill="#002a18" opacity=".16"/>
  <path d="M-149-56H${HOIST}V56H-149Z" fill="#f3efe1"/>
  <path d="M${HOIST}-52h5v104h-5Z" fill="#002a18" opacity=".2"/>
  <path d="M-146.5-54V54M${HOIST - 2.5}-54V54" stroke="#b9b29b" stroke-width=".9" stroke-dasharray="3 2.2" fill="none"/>
  <path d="${word('DARTMOUTH', -121, 78)}" fill="#fffdf4" fill-rule="evenodd"/>`;

// Under it, for whoever peels it off
const THAYER = {
  wide: 142, high: 54, room: 10, at: [-72, 0], says: 'Thayer', sans: 'School of Engineering',
  picture: `<rect x="-71" y="-27" width="142" height="54" rx="5" fill="#fffdf4"/>
    <rect x="-67" y="-23" width="134" height="46" rx="2.5" fill="none" stroke="#126a40" stroke-width="1.6"/>`,
  words(g, news, sans) {
    Object.assign(g, { fillStyle: '#126a40', textAlign: 'center', font: `500 25px ${news}` });
    g.fillText('Thayer', 0, -1.5);
    g.font = `600 11.7px ${sans}`;
    g.letterSpacing = '0px';
    g.fillText('School of Engineering', 0, 15, 128);
  },
};

export const DARTMOUTH = {
  name: 'Dartmouth sticker', under: THAYER,
  wide: 304, high: 120, room: 18, picture,
  edge: [
    [-152, -59], ...Array.from({ length: 21 }, (_, i) => [HOIST + 1 + (TIP + 1 - HOIST) * i / 20, -59 * (1 - i / 20) - 2 * i / 20]),
    [TIP + 4, 0], ...Array.from({ length: 21 }, (_, i) => [TIP + 2 - (TIP + 1 - HOIST) * i / 20, 59 * i / 20 + 2 * (1 - i / 20)]), [-152, 59], [-152, 0],
  ],
  // A finger's width more than the tip is
  grab: [[-160, -66], [100, -24], [160, -24], [160, 24], [100, 24], [-160, 66]],
  // The tip is what's come loose
  loose: [-0.985, -0.174],
  corner: (x) => x > 80,
  // On a phone it lets go sooner, or the tip would leave the page
  off: (m) => (m.tall ? 0.64 : 0.88),
  size: (m) => (m.tall ? m.W * 0.68 : Math.min(Math.max(m.W * 0.375, 240), 370)),
  spots: { wide: { x: -0.215, y: -0.02, rot: -9 }, tall: { x: -0.08, y: -0.09, rot: -9 } },
};
