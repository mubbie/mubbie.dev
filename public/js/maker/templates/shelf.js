import { html } from '../html.js';
import { find, intro, named, wide as breadth } from '../parts.js';

function volume(row, edition = 0) {
  const blank = edition!==0 && edition!==3;
  let hash = blank ? edition : 7;
  for (const c of row.name) hash = (Math.imul(hash,37)+c.codePointAt(0)) >>> 0;
  const petals = 3 + hash%6;
  const note = edition===0;
  const wide = !blank && [...row.name].length > 28;

  const face = html`<svg aria-hidden="true" viewBox="-40 -40 80 80" fill="currentColor">
    ${Array.from({length:petals},(_,i)=>html`<g transform="rotate(${360*i/petals})">
      <path d="${hash%2 ? 'M0 -37Q22 -20 0 -6Q-22 -20 0 -37' : 'M0 -38L11 -15L0 -7L-11 -15Z'}"/>
    </g>`)}
    <circle r="4"/>
  </svg>`;

  const spine = html`<span class="binding">
    ${face}
    ${blank ? [face,face] : html`<span>${row.name}</span>`}
    <i aria-hidden="true"></i>
  </span>`;

  return html`<li class="book">
    <div class="volume cover${hash%4} ${wide?'wide':''} ${blank?'blind':''}" style="--height:${20+hash%9}rem;--band:${2+hash%4}">
      ${note ? html`<button type="button">${spine}</button>` : spine}
    </div>
    ${note && html`<div class="note">
      <h2>${named(row)}</h2>
      ${row.year && html`<time>${row.year}</time>`}
      ${row.why && html`<p>${row.why}</p>`}
    </div>`}
  </li>`;
}

export default {
  id:'shelf',
  name:'Shelf',
  says: 'Each thing you love is a book, with a note inside.',
  asks:['loves'],
  style:{
    palette:'bindery',
    type:'folio',
    shape:'cut',
    space:'open',
    paper:'plain'
  },
  live:['shelf'],
  page: me => html`<main class="shelf">
    <header>
      <h1 style="--wide: ${breadth(me.name)}">${me.name}</h1>
      ${!!me.loves.length && html`<div>${intro(me)}</div>`}
    </header>
    <figure class="loves">
      ${!!me.loves.length && html`<figcaption>${me.words.loves}</figcaption>`}
      <ul>
        ${me.loves.length ? me.loves.map(row=>volume(row)) :
          [1,2,3,4,5].map(i=>volume({name:me.name},i))}
      </ul>
    </figure>
    ${!me.loves.length && html`<div class="flyleaf">${intro(me)}</div>`}
    ${(me.ask || me.links.length > 0) && html`<footer>
      ${me.ask && html`<p class="ask">${me.ask}</p>`}
      ${find(me)}
    </footer>`}
  </main>`,
  css:`
  .shelf{
    overflow-wrap:anywhere;
    padding-block:var(--gap);
  }
  .shelf header,.shelf footer{
    display:flex;
    align-items:end;
    flex-wrap:wrap;
    justify-content:space-between;
    gap:var(--row);
    padding-inline:var(--gutter);
  }
  .shelf h1{
    font-size:clamp(3rem,min(92vw / (var(--wide) * var(--display-set)),19vw),17rem);
    line-height:.95;
    margin:0;
  }
  .shelf header div{
    max-inline-size:24em;
    font-size:clamp(1.1875rem,1.75vw,1.75rem);
  }
  .shelf p{margin:0}
  .shelf p+p{margin-block-start:.75em}
  .shelf figure{margin:var(--gap) 0 0}
  .shelf figcaption{
    margin-inline:var(--gutter);
    font:var(--small-size)/1.3 var(--small);
    color:var(--soft);
  }
  .shelf ul{
    display:flex;
    align-items:end;
    justify-content:center;
    flex-wrap:wrap;
    gap:2.5rem .16rem;
    margin:0;
    padding:2.5rem var(--gutter) 0;
  }
  /* The board they stand on. A note opens under it */
  .shelf ul::after{
    content:'';
    flex-basis:calc(100% + 2 * var(--gutter));
    margin:-2.5rem calc(var(--gutter) * -1) 0;
    border-block-end:1rem double var(--accent);
  }
  .book{display:contents}
  .volume{
    color:var(--paper);
    background:var(--ink);
    border-radius:.45rem .45rem 0 0;
    flex:1 0 auto;
    max-inline-size:min(100%,12rem);
    transition:translate .35s;
  }
  .cover1{background:var(--accent)}
  .cover2{
    color:var(--ink);
    background:var(--paper);
    border:.16rem solid;
  }
  .cover3{
    color:var(--accent);
    background:var(--paper);
    border:.16rem solid;
  }
  .volume button{
    display:block;
    inline-size:100%;
    color:inherit;
    min-inline-size:2.75rem;
  }
  .volume button:focus-visible{
    outline-color:currentColor;
    outline-offset:-.5rem;
  }
  .binding{
    display:flex;
    flex-direction:column;
    align-items:center;
    justify-content:space-between;
    gap:1rem;
    padding:1rem .35rem;
    min-block-size:var(--height);
    border-inline:.3rem double;
  }
  .binding svg{inline-size:clamp(2rem,5vw,5rem)}
  .binding span{
    writing-mode:vertical-rl;
    text-orientation:sideways;
    max-block-size:22rem;
    overflow-wrap:anywhere;
    font:var(--display-weight) clamp(1.375rem,2.4vw,3rem)/1.07 var(--display);
  }
  .binding i{
    inline-size:100%;
    block-size:1.35rem;
    border-block:calc(.11rem * var(--band)) double;
  }
  .blind{flex-basis:10%;max-inline-size:10rem}
  .blind svg{inline-size:80%}
  .blind .binding{
    border-block:1rem double;
    padding-block:2rem;
  }
  .shelf ul:has(.blind) .volume:not(.blind,.wide) .binding span{
    font-size:clamp(2rem,6vw,5rem);
  }
  .flyleaf{
    margin:var(--gap) var(--gutter);
    max-inline-size:30em;
  }
  .wide{flex:1 0 100%;max-inline-size:none}
  .wide .binding{
    min-block-size:0;
    flex-direction:row;
    gap:.5rem;
  }
  .wide .binding span{
    writing-mode:horizontal-tb;
    max-block-size:none;
    flex:1;
  }
  .wide i{inline-size:8%}
  .wide .binding svg{inline-size:min(12%,4rem)}
  .shelf .note{
    order:1;
    flex-basis:100%;
    margin-block-start:-1rem;
    padding-block-end:var(--row);
    text-align:center;
  }
  .book:has(.wide) .note{order:0}
  .shelf h2,.shelf footer p{
    font:var(--display-weight) clamp(2rem,3.4vw,4rem)/1.12 var(--display);
    max-inline-size:21em;
  }
  .shelf h2{margin:auto}
  .shelf time{color:var(--accent)}
  .shelf .note p{
    max-inline-size:32em;
    margin:.75rem auto;
  }
  .shelf footer{margin-block-start:var(--gap)}
  .shelf .find{
    display:flex;
    flex-wrap:wrap;
    gap:0 1.25rem;
  }
  .shelf a{
    display:inline-flex;
    align-items:center;
    min-block-size:2.75rem;
    max-inline-size:100%;
  }
  @media(max-width:40rem){
    .shelf h1{font-size:clamp(3rem,min(88vw / (var(--wide) * var(--display-set)),36vw),12rem)}
  }
  @media screen{
    .shelf.ready .book:not(.out) .note{display:none}
    .book.out .volume{translate:0 -2rem}
  }
  @media(prefers-reduced-motion:reduce){
    .volume{transition:none}
  }
  /* On paper the books are open already, so each one is its note */
  @media print{
    .shelf ul{display:block}
    .shelf ul::after{display:none}
    .book{display:block;break-inside:avoid}
    .book:has(.note) .volume{display:none}
    .shelf .note{position:static;display:block;opacity:1;margin:0 0 1.5rem;padding:0;text-align:start;background:none;color:var(--ink)}
    .shelf .note > *{margin:0;padding:0}
  }
  `
};
