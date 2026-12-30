import { html, raw } from '../html.js';
import { find, prose, wide } from '../parts.js';

function postage(name) {
  let n = 19;
  for (const c of name) n = (n * 31 + c.codePointAt(0)) >>> 0;
  const next = max => (n = n * 16807 % 2147483647) % max;
  const repeat = (count, draw) => Array.from({length: count}, (_, i) => draw(i));
  const sun = 62 + next(140);
  const ridge = y => `M0 ${y} ` + repeat(15, i => `L${20*i} ${y-next(42)}`).join(' ') + ' V332 H0Z';

  return html`<svg viewBox="0 0 600 470" aria-hidden="true">
    <g class="stamp" transform="translate(272 65) rotate(8 139 166)" fill="var(--accent)">
      <path d="M0 0H278V332H0Z"/>
      <path d="M0 0H278V332H0Z" fill="none" stroke="var(--paper)" stroke-width="10" stroke-linecap="round" stroke-dasharray=".1 13.8"/>
      <svg x="15" y="15" width="248" height="302" viewBox="0 0 248 302" overflow="hidden">
        <path fill="var(--paper)" d="M0 0H248V302H0Z"/>
        ${repeat(39,i=>html`<path d="M0 ${i*6}h248" stroke="var(--accent)" stroke-width="${3.8-i*.08}"/>`)}
        <circle cx="${sun}" cy="92" r="${43+next(27)}" stroke="var(--paper)" stroke-width="6"/>
        ${[237,258,282].map(y=>html`<path d="${ridge(y)}" stroke="var(--paper)" stroke-width="4"/>`)}
        <g transform="rotate(${next(34)-17} 124 142)" fill="var(--ink)" stroke="var(--paper)" stroke-linejoin="round" stroke-width="3">
          <path d="M20 204Q62 159 85 124Q62 70 11 28Q82 44 120 108Q135 103 148 116L169 123L147 129Q144 136 137 141Q188 127 245 68Q229 139 149 157Q103 163 41 239L74 174Z"/>
          <path d="M49 57L94 108M67 62L105 108M169 145L221 107M188 132L223 98M76 164L110 138" fill="none" stroke-width="2"/>
          <circle cx="139" cy="121" r="2"/>
        </g>
      </svg>
    </g>
    <g class="cancel" transform="translate(225 294) rotate(-12)" fill="none" stroke="var(--ink)" stroke-width="4">
      ${repeat(5,i=>html`<path d="M-218 ${i*18-36}q27 -15 54 0t54 0t54 0t54 0t54 0t54 0t54 0"/>`)}
      <circle r="97"/>
      <circle r="87" stroke-width="2"/>
      <path d="M-32 -56h64M-32 56h64"/>
      ${[-66,66].map(y=>html`<path transform="translate(0 ${y})" fill="var(--ink)" stroke="none" d="M0 -16L4 -4L16 0L4 4L0 16L-4 4L-16 0L-4 -4Z"/>`)}
    </g>
  </svg>`;
}

export default {
  id:'letter',
  name:'Letter',
  says: 'The whole page is a letter to one reader, signed by you.',
  asks:['letter','to','bye','signature','ps'],
  style:{
    palette:'postmark',
    type:'margins',
    shape:'cut',
    space:'open',
    paper:'plain'
  },
  live:['letter'],
  page(me) {
    // A letter speaks for itself, so what they do all day goes under the name. With no letter, that is the letter
    const extra = (line) => line && !me.letter.includes(line), about = [me.days, me.own].filter(extra), wrote = me.letter.length > 0;
    const body = [...(wrote ? me.letter : about), ...[me.ask].filter(extra)];
    return html`<main class="letter">
    <figure>
      ${postage(me.name)}
    </figure>
    <article${me.letter.length === 0 && raw(' class="short"')}>
      ${me.to && html`<p class="dear">${me.words.dear.replace('{to}', () => me.to)}</p>`}
      ${prose(body)}
      ${me.bye && html`<p class="bye">${me.bye}</p>`}
      <h1 style="--wide: ${wide(me.name)}">
        <button class="signature" type="button" aria-label="${me.name}. ${me.words.replay}">
          ${me.signature && html`<svg viewBox="0 0 144 64" aria-hidden="true">
            ${me.signature.split(/(?=M)/).filter(Boolean).map(d=>html`<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`)}
          </svg>`}
          <span>${me.name}</span>
        </button>
      </h1>
      ${wrote && about.length > 0 && html`<div class="under">${prose(about)}</div>`}
      ${me.ps && html`<p>${me.words.ps} ${me.ps}</p>`}
      ${find(me)}
    </article>
  </main>`;
  },
  css:`
  .letter{
    display:grid;
    align-items:center;
    min-block-size:96svh;
    padding:max(var(--gutter),3vw) max(var(--gutter),7vw);
    overflow-wrap:anywhere;
  }
  .letter figure{margin:0;align-self:center}
  .letter figure>svg,.letter button svg{
    display:block;
    inline-size:100%;
    overflow:visible;
  }
  .letter article{
    min-inline-size:0;
    max-inline-size:min(31em,100%);
    font-size:clamp(1.125rem,var(--text-size),1.375rem);
    line-height:1.5;
  }
  .letter .short{font-size:clamp(1.375rem,2.1vw,2.125rem);line-height:1.4}
  .letter p{margin:0 0 var(--row)}
  .letter .dear{
    font:var(--display-weight) clamp(2rem,3.3vw,4rem)/1.3 var(--display);
    margin-block-end:var(--gap);
  }
  .letter .bye{margin-block:var(--gap) 0}
  .letter h1{
    margin:0;
    font-size:clamp(2.5rem,min(86vw / (var(--wide) * var(--display-set)),30vw),12rem);
    line-height:1.22;
  }
  .letter button{
    display:block;
    max-inline-size:100%;
    min-inline-size:2.75rem;
    text-align:start;
    overflow-wrap:anywhere;
    letter-spacing:inherit;
  }
  .letter button svg{
    inline-size:min(100%,21rem);
    color:var(--accent);
  }
  .letter span{display:block}
  .letter svg+span{
    font:var(--text-size)/1.4 var(--text);
    letter-spacing:normal;
  }
  .letter .under{margin-block-start:var(--row);color:var(--soft);font-size:var(--text-size)}
  .letter .under p{margin-block-end:.25rem}
  .letter :is(h1,.under)+p,.letter .find{margin-block-start:var(--gap)}
  .letter .find{
    display:flex;
    flex-wrap:wrap;
    gap:0 1.25rem;
    font-size:1.125rem;
  }
  .letter .find a{max-inline-size:100%}
  @media(min-width:48rem){
    .letter{grid-template-columns:42% 55%;justify-content:space-between}
    .letter figure{
      grid-area:1/2;
      position:sticky;
      inset-block-start:8svh;
      align-self:start;
    }
    .letter article{grid-area:1/1}
    .letter h1{font-size:clamp(2.5rem,min(38vw / (var(--wide) * var(--display-set)),15vw),13rem)}
  }
  @media(max-width:47.99rem){
    .letter{align-content:center;gap:var(--row)}
    .letter figure{
      /* Up in the corner, where a stamp goes, and small enough that the letter starts on the first screen */
      justify-self:end;
      inline-size:62%;
      margin-inline-end:calc(-.4 * var(--gutter));
      padding-block:10vw 9vw;
    }
    .letter .stamp{
      transform:translate(151px,-12px) scale(1.44) rotate(8deg);
      transform-origin:139px 166px;
    }
    .letter .cancel{
      transform:translate(278px,407px) rotate(-12deg) scale(1.22);
    }
  }
  @media print{
    .letter{display:block;min-block-size:0}
    .letter figure{
      position:static;
      inline-size:42%;
      margin-inline-start:auto;
    }
  }
  `
};
