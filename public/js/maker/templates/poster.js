import { html } from '../html.js';
import { find, intro, wide } from '../parts.js';

const ring = (n, draw) => Array.from({ length: n }, (_, i) => html`<g transform="rotate(${360 * i / n})">${draw(i)}</g>\n`);
const hole = (r) => html`<circle r="${r}" fill="var(--paper)"/>`;

// Six symbols, each drawn a little differently for each name. n is how many times it repeats, seed the rest
const draw = {
  wheel: (n) => html`<circle r="174" stroke="currentColor" stroke-width="44" fill="none"/>
${ring(n, () => html`<path d="M-14 -174H18L51 -4H-8Z"/>`)}
<circle r="62"/>
${hole(24)}`,
  flower: (n, seed) => html`${ring(n, () => html`<ellipse cy="-103" ry="95" rx="${Math.round(258 / n)}"/>`)}
<circle r="75"/>
${hole(44 + seed % 22)}
<circle r="16"/>`,
  record: (n, seed) => html`<circle r="197"/>
${Array.from({ length: 12 }, (_, i) => html`<circle r="${86 + 9 * i}" stroke="var(--paper)" stroke-dasharray="${60 + seed % 77} 42 90 194" stroke-width="3" fill="none"/>\n`)}
${hole(71)}
<circle r="12"/>`,
  orbit: (n, seed) => html`${ring(5 + seed % 4, () => html`<ellipse cy="-53" rx="84" ry="136" stroke="currentColor" stroke-width="18" fill="none"/>`)}
<circle r="33"/>`,
  orange: (n, seed) => html`<circle r="191"/>
${hole(170)}
${ring(8, () => html`<path d="M-49 -148Q0 -166 49 -148Q60 -144 53 -128L9 -22Q0 -7 -9 -22L-53 -128Q-60 -144 -49 -148"/>
<ellipse rx="5" ry="16" cy="${-52 - seed % 33}" fill="var(--paper)"/>`)}`,
  aperture: (n, seed) => ring(6, () => html`<path d="M-163 -103A193 193 0 0 1 -5 -193L${38 + seed % 24} -69H-143Z"/>`),
};
// One of each, for the choices in the maker
export const art = Object.fromEntries(Object.entries(draw).map(([id, one]) => [id, html`<g fill="currentColor" stroke="none">${one(9, 40)}</g>`]));

function emblem(me) {
  const seed = [...me.name].reduce((n, c) => (Math.imul(n, 33) + c.codePointAt(0)) >>> 0, 0);
  const [first] = new Intl.Segmenter(me.lang).segment(me.name);
  return html`<svg aria-hidden="true" viewBox="-202 -202 404 404" fill="currentColor">
${me.emblem ? html`<g transform="rotate(${seed % 30})">
${draw[me.emblem](7 + seed % 8, seed)}
</g>` : html`${ring(12 + seed % 15, () => html`<path d="M-22 -147L-12 -199H12L22 -147Z"/>`)}
<circle r="155"/>
<text dy=".345em" text-anchor="middle" font-size="218" font-family="var(--display)" font-weight="var(--display-weight)" fill="var(--paper)">${first?.segment}</text>`}
</svg>`;
}

export default {
  id:'poster',
  name:'Poster',
  says: 'Your name on a poster, beside your initial or a symbol that spins.',
  asks:['emblem','line'],
  style:{
    palette:'tomato',
    type:'broadside',
    shape:'cut',
    space:'tight',
    paper:'plain'
  },
  live:['poster'],
  page: me => html`<main class="poster">
    <h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
    <figure>
      <button class="emblem" type="button" aria-label="${me.words.turn}">
        ${emblem(me)}
      </button>
    </figure>
    <div>
      ${me.line && html`<p class="tag">${me.line}</p>`}
      ${intro(me)}
    </div>
    ${(me.ask || me.links.length > 0) && html`<footer>
      ${me.ask && html`<p class="ask">${me.ask}</p>`}
      ${find(me)}
    </footer>`}
  </main>`,
  css:`
  .poster{
    padding:calc(var(--gutter)*.65);
    display:grid;
    grid-template-columns:minmax(0,1fr);
    gap:var(--gap);
    align-content:space-between;
    min-block-size:100svh;
    overflow-wrap:anywhere;
  }
  .poster h1{
    font-size:clamp(3rem,90vw / (var(--wide) * var(--display-set)),32rem);
    letter-spacing:-.075em;
    line-height:.94;
    margin:0;
    margin-inline-start:max(-.045em,calc(var(--gutter) * -.35));
  }
  .poster:dir(rtl) h1{letter-spacing:normal;line-height:1.35;margin-inline:.12em}
  .poster figure,.poster p{margin:0}
  .poster button,.poster svg{
    display:block;
    inline-size:100%;
    color:var(--accent);
  }
  .poster div{
    align-self:end;
    max-inline-size:24em;
    font-size:clamp(1.1875rem,1.75vw,1.75rem);
  }
  .poster div:not(:has(p)){display:none}
  .poster p+p{margin-block-start:.65em}
  .poster .tag{
    font:var(--display-weight) clamp(2rem,4vw,5rem)/1 var(--display);
    letter-spacing:var(--display-track);
  }
  .poster footer{
    grid-column:1/-1;
    display:flex;
    justify-content:space-between;
    flex-wrap:wrap;
    align-items:end;
    gap:var(--row);
    background:var(--slab);
    color:var(--on-slab);
    padding:var(--gap);
  }
  .poster footer p{
    max-inline-size:23em;
    font-size:clamp(1.5rem,3vw,3.5rem);
    line-height:1.1;
  }
  .poster .find{
    display:flex;
    flex-wrap:wrap;
    gap:0 1.25rem;
    max-inline-size:100%;
  }
  .poster a{
    max-inline-size:100%;
    text-decoration-color:currentColor;
  }
  @media(min-width:48rem) and (min-aspect-ratio:1/1){
    .poster{
      grid-template-columns:43% minmax(0,1fr);
      column-gap:1vw;
    }
    .poster figure{grid-area:1/2/3/3;align-self:center}
    .poster h1{font-size:clamp(3.5rem,min(40vw / (var(--wide) * var(--display-set)),52svh),30rem)}
  }
  /* On a tablet held upright it's stacked like the phone's, with the emblem held to half the height */
  @media(min-width:48rem) and (max-aspect-ratio:999/1000){
    .poster figure{inline-size:min(100%,50svh);justify-self:end}
  }
  @media print{
    .poster footer{background:none;color:var(--ink);padding:0}
  }
  `
};
