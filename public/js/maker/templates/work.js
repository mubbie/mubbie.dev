import { html } from '../html.js';
import { deck, find, named, photo, shot, wide } from '../parts.js';

function prints(name) {
  let seed = 29;
  for (const c of name) seed = (seed*67+c.codePointAt(0))>>>0;
  const pick = n => (seed = seed*48271%2147483647)%n;
  const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i));
  const sun = 110+pick(280), wind = pick(2) ? 1 : -1;
  const ink = 'var(--ink)', paper = 'var(--paper)', red = 'var(--accent)';
  const pale = `color-mix(in srgb,${paper} 88%,${ink})`;
  return html`<svg viewBox="0 0 830 535" aria-hidden="true">
    ${repeat(10,i=>{
      const n = 9-i;
      return html`<g transform="translate(${n*2} ${n*16}) rotate(${wind*n*1.1} 395 206)">
        <path d="M24 215L474 355 786 155V161L474 361 24 221Z" fill="${ink}"/>
        <g transform="matrix(.9 .28 -.78 .5 336 15)">
          <path d="M0 0H500V400H0Z" fill="${!n || i%3 ? paper : red}" stroke="${ink}" stroke-width="4"/>
          ${!n && html`<svg x="17" y="19" width="466" height="362" viewBox="0 0 500 400" preserveAspectRatio="none" overflow="hidden">
            <path fill="${red}" d="M0 0H500V400H0Z"/>
            <circle cx="${sun}" cy="133" r="${89+pick(35)}" fill="${paper}"/>
            ${repeat(5,j=>{
              const y = 145+53*j, crest = 40+pick(420);
              const ridge = `M-10 ${y+pick(50)}C${crest} ${y-158} ${500-crest} ${y+143} 510 ${y+pick(65)}`;
              return html`<path d="${ridge}V420H-10Z" fill="${j%2?pale:ink}"/>
                ${repeat(4,k=>html`<path d="${ridge}" transform="translate(0 ${8+k*8})" stroke="${j%2?red:paper}" fill="none" stroke-width="${5-k}"/>`)}`;
            })}
          </svg>`}
        </g>
      </g>`;
    })}
  </svg>`;
}

function project(row,words) {
  const title = row.name || row.alt || words.work;
  return html`<article>
    <h3>${named({ ...row, name: title })}</h3>
    ${row.year && html`<time>${row.year}</time>`}
    ${shot(row)}
    <div>
      ${['about','did','after'].map(key=>row[key] && html`<p>
        <strong>${words[key==='about'?'before':key]}</strong>
        ${row[key]}
      </p>`)}
    </div>
  </article>`;
}

export default {
  id:'work', name:'Work', says:'A stack of prints opens onto your projects, one at a time.',
  asks:['work','photo','deck'],
  style:{palette:'marmalade',type:'broadside',shape:'block',space:'open',paper:'plain'},
  live:['work'],
  page: me => {
    const rows = me.work, words = me.words;
    return html`<main class="work">
      <header data-bleed>
        <div>
          <h1 style="--wide:${wide(me.name)}">${me.name}</h1>
          ${me.days && html`<p>${me.days}</p>`}
        </div>
        ${prints(me.name)}
      </header>
      ${!!rows.length && html`<section>
        <div class="folio">
          <h2>${words.work}</h2>
          ${rows.length>1 && html`<div class="browse">
            <button type="button" data-step="-1" aria-label="${rows.at(-1).name || words.work}">←</button>
            <output dir="ltr">1 / ${rows.length}</output>
            <button type="button" data-step="1" aria-label="${rows[1].name || words.work}">→</button>
          </div>`}
        </div>
        ${rows.map(row=>project(row,words))}
      </section>`}
      ${(me.photo || me.own || me.deck.length > 0 || me.ask || me.links.length > 0) && html`<footer>
        ${photo(me,'portrait')}
        <div>
          ${me.own && html`<p>${me.own}</p>`}
          ${deck(me)}
          ${me.ask && html`<p class="invitation">${me.ask}</p>`}
          ${find(me)}
        </div>
      </footer>`}
    </main>`;
  },
  css:`
  .work{overflow-wrap:anywhere;font-size:clamp(1.125rem,var(--text-size),1.375rem)}
  .work header{display:grid;grid-template-columns:minmax(0,1fr);align-content:center;align-items:center;padding:var(--gap) var(--gutter);overflow:clip;gap:var(--gap);min-block-size:70svh}
  .work header:only-child{min-block-size:100svh}
  @media(max-width:49.99rem){.work header:not(:only-child){min-block-size:0;gap:var(--row)}.work header:not(:only-child)>svg{inline-size:92%;margin-inline:23.5% -15.5%}}
  @media(max-aspect-ratio:1/1){.work header:not(:only-child){min-block-size:min(70svh,56vw)}}
  .work h1{font-size:clamp(2.25rem,86vw / (var(--wide) * var(--display-set)),15rem);line-height:.95;margin:0}
  .work header p{max-inline-size:28em;margin:var(--row) 0 0}
  .work header>svg{display:block;inline-size:123%;margin-inline:-7.5% -15.5%}
  .work section{background:var(--slab);color:var(--on-slab);padding:var(--gap) var(--gutter);overflow:clip}
  .work .folio,.work .browse{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:var(--row)}
  .work h2{font:inherit;margin:0}
  .work .browse{display:none;gap:.5rem;font-variant-numeric:tabular-nums}
  .work .browse button{font-size:2rem;line-height:1;min-inline-size:3rem;min-block-size:3rem;outline-color:currentColor}
  .work:dir(rtl) .browse button{scale:-1 1}
  .work article{margin-block-start:var(--gap)}
  .work h3,.work .invitation{font:var(--display-weight) clamp(2.25rem,6vw,7rem)/1.04 var(--display);letter-spacing:var(--display-track);margin:0}
  .work a{display:inline-flex;align-items:center;min-inline-size:2.75rem;max-inline-size:100%;min-block-size:2.75rem}
  .work h3 a{display:inline-block;text-decoration-color:currentColor;outline-color:currentColor;text-underline-offset:.1em}
  .work time{display:block;margin-block-start:.75rem}
  .work article img{display:block;inline-size:100%;max-block-size:95svh;object-fit:contain;object-position:left;margin-block-start:var(--gap)}
  .work:dir(rtl) article img{object-position:right}
  .work article div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(16rem,100%),1fr));gap:var(--gap)}
  .work article p{margin:var(--row) 0 0;max-inline-size:32em}
  .work article strong{margin-inline-end:.4em}
  @media(min-width:64rem){
    .work article:has(img){display:grid;grid-template-columns:fit-content(62%) minmax(0,1fr);column-gap:var(--gap);align-items:end}
    .work article:has(img)>:not(img,div){grid-column:1/-1}
    .work article img{inline-size:auto;max-inline-size:100%;max-block-size:78svh}
    .work article:has(img) div{grid-template-columns:minmax(0,1fr);row-gap:var(--row)}
    .work article:has(img) div p{margin:0}
  }
  .work footer{display:flex;flex-wrap:wrap;gap:var(--gap);padding:calc(2 * var(--gap)) var(--gutter);align-items:start}
  .work .portrait{inline-size:min(100%,23rem)}
  .work footer>div{flex:1 1 25rem;min-inline-size:0}
  .work footer p:not(.invitation){margin:0;max-inline-size:30em}
  .work .deck{margin-block:var(--gap)}
  .work .deck div,.work .find{display:flex;flex-wrap:wrap;gap:0 1.25rem}
  .work dd{margin:0}
  .work dt{color:var(--accent)}
  .work .invitation{font-size:clamp(2rem,4vw,4rem);margin-block:var(--gap) var(--row);max-inline-size:18em}
  @media(min-width:50rem){
    .work header{grid-template-columns:42% minmax(0,1fr)}
    .work h1{font-size:clamp(2.25rem,37vw / (var(--wide) * var(--display-set)),15rem)}
    .work header>svg{inline-size:120%;margin-inline:0 -20%}
  }
  .work:dir(rtl) :is(h1,h3,.invitation){line-height:1.25;letter-spacing:normal}
  @media screen{
    .work.ready .browse{display:flex}
    .work.ready article:not(.current){display:none}
  }
  @media print{
    .work header,.work header:only-child{min-block-size:0}
    .work header>svg{inline-size:40%;margin:0}
    .work section{color:var(--ink);background:none;overflow:visible}
    .work h1,.work h3{font-size:2.5rem}
    .work article{break-inside:avoid}
  }`
};
