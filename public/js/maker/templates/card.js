import { html } from '../html.js';
import { copyMail, find, prose, wide } from '../parts.js';

function moth(name) {
  let seed = 79;
  for (const c of name) seed = (seed*89+c.codePointAt(0))>>>0;
  const pick = n => (seed = seed*48271%2147483647)%n;
  const repeat = (n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const ink = 'var(--ink)', rose = 'var(--accent)', paper = 'var(--paper)';
  const tip = 110+pick(86), tail = 128+pick(102), eye = 21+pick(17);
  const tilt = pick(21)-10, bands = 5+pick(5);
  const crescent = pick(2);
  function spot(x,y,r) {
    return html`<g transform="translate(${x} ${y}) rotate(-28) scale(${r/30} 1)">
      <ellipse rx="39" ry="32" fill="${ink}" stroke="${paper}" stroke-width="2"/>
      <ellipse rx="31" ry="26" fill="${rose}"/>
      <ellipse rx="21" ry="19" fill="${paper}"/>
      ${crescent ? html`<ellipse cx="6" cy="-2" rx="18" ry="18"/>` : html`<ellipse cx="-3" cy="3" rx="15" ry="14"/>
        <path d="M-12 0Q-4 -13 11 -5L1 -2Z" fill="${paper}"/>`}
    </g>`;
  }
  const wing = html`<g fill="${ink}">
    <path d="M4 2Q182 -33 176 84Q174 121 139 132Q91 139 105 ${tail}
      C68 ${tail-6} 101 147 63 133Q8 110 4 2Z"/>
    <path d="M13 13Q179 -19 163 85Q142 121 98 119Q44 129 13 13Z" fill="${rose}"/>
    ${repeat(9,i=>html`<path transform="rotate(${i*8} 12 4)" d="M14 6Q70 24 ${149-i*6} 19Q89 30 14 6" />`)}
    ${repeat(9,i=>html`<ellipse cx="${46+i*14}" cy="${95+30*Math.sin(i*.45)-i*2}" rx="3" ry="${4+pick(6)}" transform="rotate(-18 ${46+i*14} 105)" fill="${paper}"/>`)}
    ${spot(98,66,eye)}
    <g transform="rotate(${tilt} 8 0)">
      <path d="M4 15C7 -58 126 ${-tip} 225 ${-tip}
        Q252 ${-tip+9} 209 -34Q197 12 166 17Q126 41 4 15Z"/>
      <path d="M15 5Q88 ${-tip*.83} 211 ${-tip+14}
        Q204 -12 152 0Q61 26 15 5Z" fill="${rose}"/>
      ${repeat(bands,i=>{
        const y = -tip+24+i*(tip-43)/bands;
        const x = 198-27*(i/bands)**3;
        return html`<path d="M9 5Q112 ${y*.87} ${x} ${y}Q132 ${y*.96+12} 9 5"/>`;
      })}
      <path d="M84 12Q157 -20 174 ${-tip+22}Q191 -47 118 10Z" fill="${paper}"/>
      ${repeat(11,i=>{
        const t = i/10;
        const x = 220-46*t*t, y = -tip+18+t*(tip-18);
        return html`<path d="M${x} ${y}q-17 -8 -13 4q6 6 13 -4" fill="${paper}"/>`;
      })}
      ${spot(106,-tip*.35,eye*.8)}
    </g>
    <path d="M3 -29Q26 -101 71 -104Q28 -89 3 -29"/>
    ${repeat(14,i=>html`<path d="M${10+1.7*i+.15*i*i} ${-48-7*i+.23*i*i}l${-2+i*.65} -15 5 11Z"/>`)}
  </g>`;
  return html`<svg viewBox="-260 -240 520 490" aria-hidden="true" fill="${ink}">
    <g id="moth-wing">${wing}</g>
    <use href="#moth-wing" transform="scale(-1 1)"/>
    <ellipse cy="36" rx="14" ry="84"/>
    ${repeat(8,i=>html`<path d="M-12 ${27+i*11}q12 9 24 0q-12 15 -24 0" fill="${paper}"/>`)}
    <ellipse cy="-5" rx="20" ry="34" stroke="${paper}" stroke-width="3"/>
    <circle cy="-38" r="12"/>
    <path d="M-12 -20L0 4 12 -20 0 -11Z" fill="${paper}"/>
  </svg>`;
}

export default {
  id:'card', name:'Card', says:'Your name and a moth in two inks. Turn the card over for the other side.',
  asks:['links'],
  style:{palette:'rosewood',type:'folio',shape:'block',space:'regular',paper:'plain'},
  live:['card'],
  page: me => {
    const back = me.own || me.ask || me.mail || me.links.length > 0;
    return html`<main class="card">
      <div class="stock">
        <button type="button" class="turn" aria-pressed="false" aria-label="${me.words.flip}">
          <svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3">
            <path d="M6 17H31A10 10 0 0 1 31 37H19M16 6L5 17L16 28"/>
          </svg>
        </button>
        <div class="face">
          <h1 style="--wide:${wide(me.name)}">${me.name}</h1>
          <figure>${moth(me.name)}</figure>
          ${me.days && html`<p>${me.days}</p>`}
        </div>
        <div class="reverse">
          ${prose([me.own, me.ask].filter(Boolean))}
          ${find(me)}
          ${copyMail(me)}
          ${!back && html`<figure data-bleed>
            <svg viewBox="12 -134 188 156" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#moth-wing"/></svg>
          </figure>`}
        </div>
      </div>
    </main>`;
  },
  css:`
  .card{display:grid;place-items:center;min-block-size:100svh;background:light-dark(var(--ink),color-mix(in srgb,var(--paper) 50%,#000));padding:var(--gutter);overflow-wrap:anywhere}
  .card .stock{inline-size:min(100%,70rem);min-inline-size:0;position:relative;display:grid;grid-template-columns:minmax(0,1fr)}
  .card .face,.card .reverse{background:var(--paper);display:grid;align-content:center;padding:var(--gap);gap:var(--row);grid-template-columns:minmax(0,1fr)}
  .card h1{font-size:clamp(2.25rem,74vw / (var(--wide) * var(--display-set)),10rem);line-height:.95;letter-spacing:-.065em;margin:0}
  .card:dir(rtl) h1{line-height:1.25;letter-spacing:normal}
  .card figure{margin:0}
  .card figure svg,.card .turn svg{display:block;inline-size:100%}
  .card p{font-size:clamp(1.125rem,var(--text-size),1.375rem);margin:0;max-inline-size:30em}
  .card .reverse p:last-of-type{font:var(--display-weight) clamp(1.75rem,4.5vw,4.25rem)/1.06 var(--display);letter-spacing:var(--display-track);max-inline-size:20em}
  .card .find{display:flex;flex-wrap:wrap;gap:0 1.25rem}
  .card a,.card button{min-inline-size:2.75rem;min-block-size:2.75rem;max-inline-size:100%;overflow-wrap:anywhere}
  .card .reverse button{justify-self:start;text-align:start;color:var(--accent)}
  .card .turn,.card .reverse:has(figure){display:none}
  .card .turn{position:absolute;z-index:1;inset-inline-end:0;inset-block-end:0;inline-size:4.5rem;padding:1rem;color:var(--accent);background:var(--paper);outline-offset:-.3rem}
  .card:dir(rtl) .turn svg{scale:-1 1}
  @media(min-width:48rem){
    .card .face{grid-template-columns:minmax(0,1fr) 50%;align-content:stretch;align-items:center;min-block-size:min(49vw,39rem)}
    .card h1{align-self:end;font-size:clamp(2.25rem,min(37vw,28rem) / (var(--wide) * var(--display-set)),11rem)}
    .card h1:nth-last-child(2){align-self:center;grid-row:1/3}
    .card .face p{align-self:start}
    .card .face figure{grid-area:1/2/3/3}
  }
  @media screen{
    .card.ready .face,.card.ready .reverse{grid-area:1/1;backface-visibility:hidden;transform:perspective(90rem) rotateY(0deg)}
    .card.ready .reverse,.card.ready.flipped .face{transform:perspective(90rem) rotateY(180deg)}
    .card.ready.flipped .reverse{transform:perspective(90rem) rotateY(360deg)}
    /* Safari paints the back through the front whatever backface-visibility says, so it's put away too */
    .card.ready:not(.flipped) .reverse,.card.ready.flipped .face{visibility:hidden}
    .card.turned .face,.card.turned .reverse{transition:transform .55s ease-in-out,visibility 0s linear .275s}
    .card.ready .reverse{padding-block-end:4.5rem}
    .card.ready .reverse:has(figure){display:block;padding:0;position:relative;overflow:clip}
    .card .reverse figure{position:absolute;inset:0}
    .card .reverse figure svg{block-size:100%}
    .card:dir(rtl) .reverse figure svg{scale:-1 1}
    .card.ready .turn{display:block}
    .card.ready:not(.flipped) .turn{inset:0;inline-size:100%;display:flex;align-items:end;justify-content:end;background:none}
    .card .turn svg{inline-size:2.5rem}
  }
  @media(max-width:47.99rem){.card.ready .face{padding-block-end:4.5rem}}
  @media(prefers-reduced-motion:reduce){.card.turned .face,.card.turned .reverse{transition:none}}
  @media print{.card{display:block;padding:0;min-block-size:0;background:none}.card .face figure{max-inline-size:16rem}}
  `
};
