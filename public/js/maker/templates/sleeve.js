import { html } from '../html.js';
import { find, intro, named, wide } from '../parts.js';

function album(name) {
  let seed = 5;
  for (const c of name) seed = (seed*41+c.codePointAt(0))>>>0;
  const count = 21+seed%12;
  const repeat = (n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const tint = 'color-mix(in srgb,var(--paper) 36%,var(--ink))';
  return html`<svg viewBox="0 0 800 520" aria-hidden="true">
    <g class="vinyl">
      <circle cx="260" cy="260" r="246" fill="var(--ink)"/>
      <g transform="translate(260 260)" stroke="${tint}" fill="none">
        ${repeat(43,i=>html`<circle r="${102+i*3.25}" stroke-width="${i%10?1:2.6}"/>`)}
        <path d="M-165 -160L-85 -60M144 175L61 81" stroke="var(--paper)" stroke-width="48" opacity=".11"/>
        <circle r="93" fill="var(--accent)" stroke="var(--paper)" stroke-width="4"/>
        <path d="M-74 -25A78 78 0 0 1 74 -25Z" fill="var(--paper)" stroke="none"/>
        <circle r="9" fill="var(--paper)"/>
      </g>
    </g>
    <svg x="10" y="10" width="500" height="500" viewBox="0 0 500 500" overflow="hidden">
      <path d="M0 0H500V500H0Z" fill="var(--accent)"/>
      <g transform="rotate(${seed%180} 250 250)">
        ${repeat(count,i=>{
          const t = i/count;
          const x = 95+310*t;
          const y = 250+(65+seed%72)*Math.sin(t*Math.PI*(2+seed%3));
          return html`<ellipse cx="${x}" cy="${y}" rx="${50+t*62}" ry="${170-40*t}" transform="rotate(${t*(100+seed%150)} ${x} ${y})" fill="var(--ink)" stroke="var(--paper)" stroke-width="5"/>`;
        })}
      </g>
      <path d="M0 0H500V500H0Z" stroke="var(--ink)" stroke-width="9" fill="none"/>
      <path d="M9 0V500" stroke="var(--paper)" stroke-width="2"/>
    </svg>
  </svg>`;
}

function side(label, rows, kind) {
  if (!rows.length) return '';
  return html`<section class="${kind}">
    ${label && html`<h2>${label}</h2>`}
    <ol>
      ${rows.map(row=>html`<li>
        <div>
          <strong>${named(row)}</strong>
          ${row.year && html`<time>${row.year}</time>`}
        </div>
        ${(row.about || row.why) && html`<p>${row.about || row.why}</p>`}
      </li>`)}
    </ol>
  </section>`;
}

export default {
  id:'sleeve', name:'Sleeve', says: 'A record in its jacket. What you’ve made and what you love are the tracks.',
  asks:['made','loves'],
  style:{palette:'pollen',type:'broadside',shape:'cut',space:'tight',paper:'plain'},
  live:['sleeve'],
  page: me => html`<main class="sleeve">
    <header>
      <figure data-bleed>
        <button type="button" aria-pressed="false" aria-label="${me.words.pull}">${album(me.name)}</button>
      </figure>
      <h1 style="--wide: ${wide(me.name)}">${me.name}</h1>
      <div>${intro(me)}</div>
    </header>
    ${(!!me.made.length || !!me.loves.length) && html`<div class="tracks">
      ${side(me.words.sideA, me.made, 'made')}
      ${side(me.made.length ? me.words.sideB : me.words.sideA, me.loves, 'loves')}
    </div>`}
    ${(me.ask || me.links.length > 0) && html`<footer>
      ${me.ask && html`<p class="ask">${me.ask}</p>`}
      ${find(me)}
    </footer>`}
  </main>`,
  css:`
  .sleeve{overflow-wrap:anywhere;padding:var(--gutter);overflow:clip}
  .sleeve header{display:grid;align-items:end;gap:var(--row);grid-template-columns:minmax(0,1fr)}
  .sleeve figure{margin:0;transform:rotate(-5deg);align-self:center;transition:translate .65s}
  .sleeve button,.sleeve button>svg{inline-size:100%;display:block;overflow:visible}
  .sleeve .vinyl{translate:24% 0;transform-origin:32.5% 50%;transition:translate .65s,rotate .8s}
  .sleeve [aria-pressed=true] .vinyl{translate:53% 0;rotate:110deg}
  .sleeve h1{margin:0;font-size:clamp(2.25rem,90vw / (var(--wide) * var(--display-set)),18rem);line-height:.91;letter-spacing:-.075em}
  .sleeve:dir(rtl) h1{letter-spacing:normal;line-height:1.25}
  .sleeve p{margin:0;max-inline-size:29em;font-size:clamp(1.125rem,var(--text-size),1.375rem)}
  .sleeve header p{font-size:clamp(1.1875rem,1.75vw,1.75rem)}
  .sleeve p+p{margin-block-start:.75em}
  .tracks{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(23rem,100%),1fr));gap:var(--gap);margin-block-start:calc(2 * var(--gap))}
  .tracks h2{display:inline-block;font:var(--display-weight) 2.25rem/1 var(--display);background:var(--ink);color:var(--paper);padding:.2em .45em;margin:0}
  .tracks ol{list-style:decimal;padding-inline-start:2.5rem;margin:0}
  .tracks li{margin-block-start:var(--row)}
  .tracks li::marker,.tracks time{font-size:1.125rem;color:var(--soft)}
  .tracks li div{display:flex;align-items:baseline;flex-wrap:wrap;justify-content:space-between;column-gap:1rem;font-size:clamp(1.5rem,2.4vw,2.5rem);line-height:1.16}
  .tracks li div{flex-wrap:nowrap}.tracks li div>:first-child{min-inline-size:0}.tracks time{flex:none}
  .sleeve a{display:inline-flex;align-items:center;max-inline-size:100%;min-block-size:2.75rem}
  .sleeve footer{margin-block-start:calc(2 * var(--gap));display:flex;flex-wrap:wrap;align-items:end;justify-content:space-between;gap:var(--row)}
  .sleeve footer p{font:var(--display-weight) clamp(2rem,4vw,5rem)/1 var(--display);max-inline-size:17em;letter-spacing:var(--display-track)}
  .sleeve .find{display:flex;flex-wrap:wrap;gap:0 1.25rem}
  @media(min-width:52rem){
    .sleeve header{grid-template-columns:53% minmax(0,1fr);column-gap:3vw;min-block-size:71svh}
    .sleeve figure{grid-area:1/1/3/2;margin-inline-start:-4%}
    .sleeve h1{font-size:clamp(3rem,40vw / (var(--wide) * var(--display-set)),18rem)}
    .sleeve header div{align-self:start}
    .sleeve figure:has([aria-pressed=true]){translate:-17% 0}
    .sleeve:dir(rtl) figure:has([aria-pressed=true]){translate:17% 0}
    .sleeve:dir(rtl) figure{scale:-1 1}
  }
  @media(max-width:51.99rem){
    .sleeve figure{margin-block:17vw 12vw;margin-inline:0 -18vw}
    .sleeve figure:has([aria-pressed=true]){translate:-27% 0}
    .sleeve:dir(rtl) figure{scale:-1 1}
    .sleeve:dir(rtl) figure:has([aria-pressed=true]){translate:27% 0}
  }
  @media(prefers-reduced-motion:reduce){.sleeve figure,.sleeve .vinyl{transition:none}}
  @media print{.sleeve{overflow:visible}.sleeve figure{margin:0;transform:none}.sleeve .vinyl{translate:30% 0!important}.tracks h2{background:none;color:var(--ink)}.tracks li{break-inside:avoid}}
  `
};
