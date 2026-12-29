import { html } from '../html.js';
import { find, intro, wide } from '../parts.js';

function cloth(name) {
  const letters = Array.from(name,c=>c.codePointAt(0));
  const seed = letters.reduce((n,c)=>(n*31+c)>>>0,17);
  const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i));
  const colors = ['var(--accent)','var(--paper)','var(--ink)','var(--paper)'];

  function draft(k) {
    const step = 2 + (seed+k)%4;
    const width = 7 + (seed+3*k)%7;

    // Fold a quarter of the draft over both axes.
    const paths = ['', '', ''];

    for (let y=0;y<19;y++) {
      let start = 0;
      let previous;
      for (let x=0;x<=35;x++) {
        const d = Math.abs(width - x%(2*width));
        const thread = letters[(x+y+k)%letters.length];
        const band = Math.floor((d + y + k*Math.abs(d-y))/step);
        const color = y<2 ? y : (y===4 || (y+d)%width===0) ? 2 :
          (thread%5 === y%5 && d%3===0) ? 0 : (band + (seed%3))%4;

        if (color!==previous || x===35) {
          if (x>0 && previous%2===0) {
            paths[previous] += `M${start*10} ${y*10}H${x*10}v10H${start*10}Z`;
          }
          start = x;
          previous = color;
        }
      }
    }

    return html`<path fill="var(--paper)" d="M0 0H350V190H0Z"/>
      ${[0,2].map(i=>html`<path fill="${colors[i]}" d="${paths[i]}"/>`)}`;
  }

  return html`<svg viewBox="-30 -37 760 499" preserveAspectRatio="none" aria-hidden="true">
    <path d="M-26 -19H726" stroke="var(--ink)" stroke-width="8" stroke-linecap="round"/>
    ${repeat(20,i=>html`<path d="M${i*35+5} 1v-21q0 -10 10 -10h5q10 0 10 10v21" fill="${colors[(seed+i)%3]}" stroke="var(--ink)" stroke-width="2"/>`)}
    <defs>
      <pattern id="yarn" width="6" height="6" patternUnits="userSpaceOnUse">
        <path d="M0 1h3M3 4h3" stroke="var(--ink)" stroke-opacity=".36" stroke-width="1.5"/>
        <path d="M1 3v3M4 0v3" stroke="var(--paper)" stroke-opacity=".5"/>
      </pattern>
      ${repeat(3,i=>html`<g id="draft${i}">${draft(i)}</g>`)}
    </defs>
    ${repeat(3,i=>html`<g class="weft" opacity="${i===0?1:0}">
      <use href="#draft${i}"/>
      <use href="#draft${i}" transform="translate(700 0) scale(-1 1)"/>
      <use href="#draft${i}" transform="translate(0 380) scale(1 -1)"/>
      <use href="#draft${i}" transform="translate(700 380) scale(-1 -1)"/>
    </g>`)}
    <path d="M0 0H700V380H0Z" fill="url(#yarn)"/>
    ${repeat(35,i=>{
      const len = 36 + (letters[i%letters.length]+i*7)%29;
      return html`<g transform="translate(${10+i*20} 380)" stroke="${colors[i%3?2:0]}" fill="none">
        <path d="M-7 0L0 13L7 0M0 10v${len}M0 14l-6 ${len}M0 14l6 ${len}" stroke-width="3"/>
        <path d="M-4 14h8" stroke-width="5"/>
      </g>`;
    })}
  </svg>`;
}

export default {
  id:'loom',
  name:'Loom',
  says: 'The letters of your name set the pattern of a woven hanging.',
  asks:[],
  style:{
    palette:'blueprint',
    type:'daily',
    shape:'cut',
    space:'open',
    paper:'plain'
  },
  live:['loom'],
  page: me => html`<main class="loom">
    <figure>
      <button type="button" aria-label="${me.words.weave}">
        ${cloth(me.name)}
      </button>
    </figure>
    <article>
      <h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
      ${intro(me)}
      ${me.ask && html`<p class="ask">${me.ask}</p>`}
      ${find(me)}
    </article>
  </main>`,
  css:`
  .loom{
    padding:var(--gap) var(--gutter);
    overflow-wrap:anywhere;
  }
  .loom figure{
    margin:0 auto;
    max-inline-size:min(72rem,105svh);
  }
  .loom button,.loom svg{
    display:block;
    inline-size:100%;
  }
  .loom svg{aspect-ratio:760/499}
  .loom article{
    display:grid;
    gap:var(--row);
    margin-block-start:var(--row);
    grid-template-columns:minmax(0,1fr);
  }
  .loom h1{
    margin:0;
    font-size:clamp(2.25rem,88vw / (var(--wide) * var(--display-set)),14rem);
    line-height:1;
  }
  .loom p{
    max-inline-size:27em;
    margin:0;
    font-size:clamp(1.1875rem,1.75vw,1.75rem);
  }
  .loom .ask{
    font:var(--display-weight) clamp(1.625rem,3vw,3rem)/1.18 var(--display);
    margin-block-start:var(--gap);
    color:var(--accent);
  }
  .loom .find{
    display:flex;
    flex-wrap:wrap;
    gap:0 1.25rem;
  }
  .loom a{max-inline-size:100%}
  @media(min-width:46rem){
    .loom article{
      grid-template-columns:1fr 1fr;
      align-items:start;
      column-gap:var(--gap);
    }
    .loom h1{grid-row:1/6;font-size:clamp(3rem,46vw / (var(--wide) * var(--display-set)),15rem)}
    .loom article>:not(h1){grid-column:2}
  }
  @media(max-width:35rem){
    .loom figure{margin-inline:calc(var(--gutter)*-.7)}
    .loom svg{aspect-ratio:1/1.16}
  }
  `
};
