import { html, raw } from '../html.js';
import { find, intro, wide } from '../parts.js';

function map(me) {
  let seed = 17;
  for (const c of me.name) seed = (seed*43+c.codePointAt(0))>>>0;
  const next = max => (seed = seed*16807%2147483647)%max;
  const repeat = (n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const a = next(240), b = next(320);
  const sin = Math.sin;
  // Bend the whole sheet together so neighboring contours never cross.
  function warp(x,y) {
    x += 43*sin((y+a)/79)+14*sin((y+b)/27);
    y += 54*sin((x+b)/94)+11*sin((x+a)/23);
    x += 26*sin((y+b)/52);
    return `${Math.round(x)} ${Math.round(y)}`;
  }
  const hills = repeat(4,i=>{
    const cx = i*330 - 40, cy = 100+next(290);
    return repeat(14,j=>{
      const r = 12+11*j;
      const points = repeat(76,k=>{
        const t = k*Math.PI/38;
        return warp(cx+r*Math.cos(t),cy+r*1.46*sin(t));
      });
      return html`<path d="M${points.join(' ')}Z" stroke-width="${j%5?1.3:3}"/>`;
    });
  });
  const stops = me.stops.length;
  const count = stops>1 ? 1+(stops-1)*Math.ceil(5/(stops-1)) : 6;
  // With no places yet there's one pin, where they start, and the line leads off the map
  const points = repeat(count,i=>[Math.round(85+i*(stops?830:960)/(count-1)),Math.round(362-210*i/(count-1))+next(156)-78]);
  const legs = points.slice(1).map(([x,y],i)=>{
    const [px,py] = points[i];
    const dx = x-px, mid = Math.round((py+y)/2)+(i%2?-54:54);
    return `M${px} ${py}C${px+dx*.35} ${py} ${px+dx*.15} ${mid} ${px+dx*.5} ${mid}S${x-dx*.42} ${y} ${x} ${y}`;
  });
  // Each place's name waits beside its pin, on whichever side has room, and shows while that place is picked
  const names = me.stops.map((row,i)=>{
    const [x,y] = points[stops>1 ? i*(count-1)/(stops-1) : count-1];
    return html`<span class="here ${y<140?'under':''} ${x<300?'from':x>700?'to':''}" style="--x:${x/10}%;--y:${y/5}%" ${i===stops-1?'':raw('hidden')}>${row.name}</span>`;
  });
  return html`<div class="map" aria-hidden="true"><svg viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true" fill="none">
    <g stroke="var(--line)" stroke-linejoin="round">
      ${hills}
      ${repeat(18,i=>html`<path d="M${repeat(126,j=>warp(9*j-64,i<9?-99+i*12:500+(i-9)*12)).join(' ')}"/>`)}
    </g>
    <g stroke-linecap="round" stroke-linejoin="round">
      <path d="${legs.join('')}" stroke="var(--paper)" stroke-width="21"/>
      <path d="${legs.join('')}" stroke="var(--soft)" stroke-width="4" stroke-dasharray="3 11"/>
      ${legs.map(d=>html`<path class="leg" d="${d}" pathLength="1" stroke="var(--accent)" stroke-width="10" stroke-dasharray="1"/>`)}
    </g>
    ${points.map(([x,y],i)=>{
      const pin = stops>1 ? i%((count-1)/(stops-1))===0 : stops ? i===count-1 : !i;
      return pin && html`<g transform="translate(${x} ${y})">
        <g class="pin">
        <circle r="21" fill="var(--paper)" stroke="var(--ink)" stroke-width="7"/>
        <circle r="10" fill="var(--accent)"/>
        </g>
      </g>`;
    })}
    <g transform="translate(108 92)">
    <g class="compass" stroke="var(--ink)" stroke-width="3" fill="var(--paper)">
      <circle r="45"/>
      <circle r="36" stroke-dasharray="1 6"/>
      <path d="M0 -65L13 -12L55 0L13 12L0 65L-13 12L-55 0L-13 -12Z"/>
      <path d="M0 -65V65L13 12L0 0L-13 -12Z" fill="var(--ink)"/>
    </g>
    </g>
  </svg>${names}</div>`;
}

export default {
  id:'trail', name:'Trail', says: 'A line across a map stops at each place you’ve lived.',
  asks:['stops'],
  style:{palette:'glacier',type:'survey',shape:'cut',space:'open',paper:'plain'},
  live:['trail'],
  page: me => html`<main class="trail">
    <h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
    <figure data-bleed>
      ${map(me)}
      ${!!me.stops.length && html`<figcaption class="stops">
        ${me.words.stops && html`<h2>${me.words.stops}</h2>`}
        <ol>
          ${me.stops.map((row,i)=>html`<li>
            <button type="button" aria-pressed="${String(i===me.stops.length-1)}">
              ${row.year && html`<time>${row.year}</time>`}
              ${row.name}
            </button>
            ${row.what && html`<p>${row.what}</p>`}
          </li>`)}
        </ol>
      </figcaption>`}
    </figure>
    <article>
      ${intro(me)}
      ${me.ask && html`<p class="ask">${me.ask}</p>`}
      ${find(me)}
    </article>
  </main>`,
  css:`
  .trail{padding-block:var(--gap);overflow-wrap:anywhere}
  .trail h1{margin:0 var(--gutter);font-size:clamp(2.25rem,min(90vw / (var(--wide) * var(--display-set)),26vw),18rem);line-height:.93;letter-spacing:-.065em}
  .trail:dir(rtl) h1{letter-spacing:normal;line-height:1.25}
  .trail figure{margin:var(--row) 0;overflow:clip}
  .trail svg{display:block;inline-size:100%;block-size:clamp(25rem,46vw,45rem)}
  .trail:dir(rtl) svg{scale:-1 1}
  .trail .map{position:relative}
  .trail .here{position:absolute;inset-inline-start:var(--x);inset-block-start:var(--y);inline-size:max-content;max-inline-size:min(16rem,56%);--off:max(1.6rem,3.1vw);translate:-50% calc(-100% - var(--off));padding:.15em .5em .2em;background:var(--ink);color:var(--paper);font:var(--display-weight) clamp(1.125rem,1.6vw,1.625rem)/1.15 var(--display);text-align:center}
  .trail .here[hidden]{display:none}
  .trail .under{translate:-50% var(--off)}
  .trail:dir(rtl) .here{translate:50% calc(-100% - var(--off))}
  .trail:dir(rtl) .under{translate:50% var(--off)}
  .trail .from{margin-inline-start:-1.4rem}
  .trail .to{margin-inline-start:1.4rem}
  .trail .from:not(.under){translate:0 calc(-100% - var(--off))}
  .trail .from.under{translate:0 var(--off)}
  .trail .to:not(.under){translate:-100% calc(-100% - var(--off))}
  .trail .to.under{translate:-100% var(--off)}
  .trail:dir(rtl) .to:not(.under){translate:100% calc(-100% - var(--off))}
  .trail:dir(rtl) .to.under{translate:100% var(--off)}
  .trail figcaption{padding:var(--gap) var(--gutter)}
  .trail h2{margin:0 0 var(--row);font-size:1.25rem}
  .trail ol{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(15rem,100%),1fr));gap:var(--gap);margin:0;padding:0}
  .trail li{unicode-bidi:normal}
  .trail button{font:var(--display-weight) clamp(1.75rem,3vw,3.25rem)/1.1 var(--display);letter-spacing:var(--display-track);text-align:start;min-block-size:2.75rem;min-inline-size:2.75rem;max-inline-size:100%;overflow-wrap:anywhere}
  .trail time{display:block;font:var(--small-size)/1.4 var(--small);letter-spacing:normal}
  .trail button[aria-pressed=true]{color:var(--accent)}
  .trail p{margin:.6em 0 0;font-size:clamp(1.125rem,var(--text-size),1.375rem)}
  .trail article{margin-inline:var(--gutter);max-inline-size:46rem}
  .trail article p:first-child,.trail .ask{font-size:clamp(2rem,3vw,3.75rem);line-height:1.2}
  .trail .ask{margin-block-start:var(--gap)}
  .trail .find{display:flex;flex-wrap:wrap;gap:0 1.25rem;margin-block-start:var(--row)}
  .trail a{max-inline-size:100%}
  .trail .pin,.trail .compass{--mark:max(1,calc(32rem / 100vw));scale:var(--mark) calc(var(--mark) * 50vw / clamp(25rem,46vw,45rem))}
  @media(max-width:38rem){.trail .leg{stroke-width:15}.trail h1{font-size:clamp(2.25rem,min(88vw / (var(--wide) * var(--display-set)),44vw),14rem)}}
  @media print{.trail .here{background:var(--paper);color:var(--ink)}.trail .leg{stroke-dashoffset:0}.trail li{break-inside:avoid}.trail figure{overflow:visible}}
  `
};
