import { html } from '../html.js';
import { find, intro, named, wide } from '../parts.js';

function specimen(name) {
  let seed = 11;
  for (const c of name) seed = (seed*97 + c.codePointAt(0))>>>0;
  const pick = n => (seed = seed*48271%2147483647)%n;
  const repeat = (n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  // Three kinds of flower: broad and notched, pointed like a star, or long and thin like a daisy
  const kind = pick(3);
  const petals = [5+pick(4),6+pick(5),15+pick(7)][kind];
  const breadth = 17+pick(21);
  const bend = pick(91)-45;
  const green = 'color-mix(in srgb,var(--accent) 64%,var(--paper))';
  const pale = 'color-mix(in srgb,var(--accent) 21%,var(--paper))';
  function leaf(x,y,angle,size) {
    const w = breadth+pick(15);
    return html`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">
      <path d="M0 0Q${-w*1.8} -69 5 -154Q${w*1.6} -49 0 0" fill="${green}"/>
      <path d="M0 0Q-12 -65 5 -154Q${w*1.6} -49 0 0" fill="var(--accent)"/>
      <g fill="none" stroke="var(--paper)" stroke-width="1.25">
        <path d="M0 0Q-12 -65 5 -154"/>
        ${repeat(10,i=>{
          const y = -10-i*12;
          const r = Math.sin((i+1)*.25);
          return html`<path d="M-4 ${y}q${-w*r*.45} -7 ${-w*r*.68} -21M-4 ${y}q${w*r*.43} -4 ${w*r*.72} -22"/>`;
        })}
      </g>
    </g>`;
  }
  function bloom(x,y,scale) {
    const width = 134/petals;
    const petal = [
      `M0 0C${-width} -30 ${-2*width} -97 0 -87C${2*width} -97 ${width} -30 0 0`,
      `M0 0C${-width*1.5} -30 ${-width*1.4} -58 0 -90C${width*1.4} -58 ${width*1.5} -30 0 0`,
      `M0 0C${-width*.5} -30 ${-width*1.9} -86 0 -89C${width*1.9} -86 ${width*.5} -30 0 0`,
    ][kind];
    return html`<g transform="translate(${x} ${y}) scale(${scale}) rotate(${pick(60)})">
      ${repeat(petals,i=>html`<g transform="rotate(${360*i/petals}) scale(1 ${.89+pick(23)/100})">
        <path d="${petal}" fill="${pale}"/>
        ${repeat(kind===2?0:5,j=>html`<path d="M0 -10Q${(j-2)*width*.6} -44 ${(j-2)*width*.29} ${-62-pick(17)}" stroke-width="1" fill="none"/>`)}
      </g>`)}
      <circle r="23" fill="var(--ink)"/>
      ${repeat(28,i=>html`<circle transform="rotate(${i*137.5})" cy="${Math.sqrt(i)*3.9}" r="2.1" fill="var(--paper)" stroke="none"/>`)}
    </g>`;
  }
  const x = 250+bend;
  return html`<svg viewBox="0 0 500 690" aria-hidden="true" fill="none" stroke="var(--ink)" stroke-linecap="round" stroke-width="1.7">
    <g stroke="var(--accent)" stroke-width="5">
      <path d="M249 596Q${x} 475 242 340Q${x} 226 ${x} 121"/>
      <path d="M${246+bend*.32} 393Q358 310 382 213M${243+bend*.12} 326Q161 315 102 243" stroke-width="3.5"/>
    </g>
    ${repeat(15,i=>html`<path d="M249 588q${pick(60)-30} 32 ${pick(100)-50} ${45+pick(48)}" stroke-width="${.7+pick(16)/10}"/>`)}
    ${repeat(7,i=>{
      const t = (44+i*46)/256;
      const root = t<1 ? 249*(1-t)**2+2*x*t*(1-t)+242*t*t : x+(242-x)*((552-i*46-121)/219)**2;
      return leaf(root,552-i*46,(i%2?1:-1)*(38+pick(48)),1.12-i*.055);
    })}
    ${leaf(353+bend*.04,279,62,.77)}
    ${leaf(174,300,-78,.74)}
    ${leaf(x+(242-x)*.28,237,30,.69)}
    ${bloom(102,243,.77)}
    ${bloom(382,213,.91)}
    ${bloom(x,121,1.17)}
  </svg>`;
}

export default {
  id:'field', name:'Field', says: 'Your name grows a flower of its own, over plates of what you’ve made.',
  asks:['made'],
  style:{palette:'lichen',type:'almanac',shape:'cut',space:'open',paper:'plain'},
  live:['field'],
  page: me => html`<main class="field">
    <figure>
      <button type="button" aria-label="${me.words.inspect}" aria-pressed="false">${specimen(me.name)}</button>
      <figcaption>
        ${me.words.guide && html`<span>${me.words.guide}</span>`}
        <h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
        ${intro(me)}
      </figcaption>
    </figure>
    ${!!me.made.length && html`<ol class="made">
      ${me.made.map((row,i)=>html`<li>
        ${row.photo && html`<span>${me.words.plate} ${me.made.slice(0,i+1).filter((r)=>r.photo).length}</span>
        <img src="${row.photo}" alt="${row.alt}" loading="lazy">`}
        <h2>${named(row)}</h2>
        ${row.about && html`<p>${row.about}</p>`}
        ${row.year && html`<time>${row.year}</time>`}
      </li>`)}
    </ol>`}
    ${(me.ask || me.links.length > 0) && html`<footer>
      ${me.ask && html`<p class="ask">${me.ask}</p>`}
      ${find(me)}
    </footer>`}
  </main>`,
  css:`
  .field{padding:var(--gap) var(--gutter);overflow-wrap:anywhere}
  .field figure{display:grid;grid-template-columns:minmax(0,1fr);align-items:center;gap:var(--row);margin:0}
  .field button{display:block;overflow:clip;cursor:zoom-in;inline-size:100%}
  .field svg{display:block;inline-size:100%;max-block-size:94svh;transform-origin:50% 18%;transition:scale .65s}
  .field button[aria-pressed=true]{cursor:zoom-out}
  .field [aria-pressed=true] svg{scale:2.15}
  .field h1{font-size:clamp(2.25rem,88vw / (var(--wide) * var(--display-set)),15rem);line-height:1;margin:.12em 0 .24em}
  .field span,.field time{font:var(--small-weight) max(1.1875rem,var(--small-size))/1.4 var(--small);color:var(--accent)}
  .field p{font-size:clamp(1.125rem,var(--text-size),1.375rem)}
  .field figcaption p{font-size:clamp(1.1875rem,1.75vw,1.75rem);max-inline-size:22em}
  .field p{max-inline-size:26em;margin:0}
  .field p+p{margin-block-start:1em}
  .field ol{margin:calc(2 * var(--gap)) 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(19rem,100%),1fr));gap:var(--gap)}
  .field li{unicode-bidi:normal}
  .field img{display:block;inline-size:100%;margin-block-start:var(--row)}
  .field h2{font:var(--display-weight) clamp(2rem,3.4vw,4rem)/1.05 var(--display);margin:.4em 0}
  .field time{display:block;margin-block-start:.75rem}
  .field a{display:inline-flex;min-block-size:2.75rem;align-items:center;max-inline-size:100%}
  .field footer{margin-block-start:var(--gap);padding-block:var(--gap);max-inline-size:48rem;margin-inline-start:auto}
  .field footer p{font-size:clamp(2rem,3.4vw,4rem);line-height:1.12}
  .field .find{display:flex;gap:0 1.25rem;flex-wrap:wrap;margin-block-start:var(--row)}
  @media(min-width:46rem){.field figure{grid-template-columns:55% minmax(0,1fr)}.field h1{font-size:clamp(3rem,38vw / (var(--wide) * var(--display-set)),15rem)}.field footer{max-inline-size:none;margin-inline-start:calc(55% + var(--row))}}
  @media(prefers-reduced-motion:reduce){.field svg{transition:none}}
  @media print{.field svg{scale:1!important;max-block-size:30rem}.field li{break-inside:avoid}}
  `
};
