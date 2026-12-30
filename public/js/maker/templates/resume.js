import { html } from '../html.js';
import { find, named, prose, wide } from '../parts.js';

function mark(name) {
  let seed = 31;
  for (const c of name) seed = (seed*53+c.codePointAt(0))>>>0;
  const arms = 5+seed%7;
  const cut = 9+(seed>>>5)%14;
  return html`<svg viewBox="-100 -100 200 200" aria-hidden="true" fill="var(--accent)">
    ${Array.from({length:arms},(_,i)=>html`<path transform="rotate(${seed%60+i*360/arms})"
      d="M-11 5L${-cut} -86L${cut} -96L11 5Z"/>`)}
  </svg>`;
}

// "2016 to 2018" gets a bar from one year to the other, and "2021 to now" one that runs to the edge.
// Anything else stays as they wrote it, with no bar. One bar says nothing, so it takes two
function dates(jobs) {
  const now = new Date().getFullYear();
  const spans = jobs.map((job) => {
    const [, from, to, open] = job.years.match(/^\s*(\d{4})\s*(?:[-–—]|to|al?|à|até|bis)\s*(?:(\d{4})|(\D+))\s*$/i) ?? [];
    const end = open ? now : +to;
    return end >= +from && [+from, end];
  });
  const years = spans.filter(Boolean).flat();
  if (years.length < 4) return [];
  const first = Math.min(...years), unit = 100 / (Math.max(...years) - first + 1);
  return spans.map((span) => span && html`<svg viewBox="0 0 100 5" preserveAspectRatio="none" aria-hidden="true">
    <rect width="100" height="5" fill="var(--line)"/>
    <rect x="${(span[0] - first) * unit}" width="${(span[1] - span[0] + 1) * unit}" height="5" fill="var(--accent)"/>
  </svg>`);
}

export default {
  id:'resume', name:'Résumé', says:'Your jobs read quickly on a screen and print on a sheet.',
  asks:['jobs','school','made','line'],
  style:{palette:'studio',type:'broadside',shape:'block',space:'regular',paper:'plain'},
  live:['resume'],
  page: me => {
    const name = me.full, words = me.words;
    const bars = dates(me.jobs);
    const sparse = !me.jobs.length && !me.school.length && !me.made.length;
    return html`<main class="resume${sparse?' sparse':''}">
      <header>
        <h1 style="--wide:${wide(name)}">${name}</h1>
        <div>
          ${mark(name)}
          ${words.print && html`<button type="button" data-print hidden>${words.print}</button>`}
        </div>
      </header>
      <div class="contact">
        <div>${prose([me.line, me.days].filter(Boolean))}</div>
        <div>
          ${me.city && html`<p class="city">${me.city}</p>`}
          ${find(me)}
        </div>
      </div>
      ${!!me.jobs.length && html`<section>
        ${words.jobs && html`<h2>${words.jobs}</h2>`}
        <ol>
          ${me.jobs.map((job,i)=>html`<li>
            <div class="years">${job.years}${bars[i]}</div>
            <div>
              <h3>${job.name}</h3>
              ${job.where && html`<p>${job.where}</p>`}
              ${job.better && html`<p class="result">${job.better}</p>`}
            </div>
          </li>`)}
        </ol>
      </section>`}
      ${!!me.school.length && html`<section>
        ${words.school && html`<h2>${words.school}</h2>`}
        <div>${prose(me.school)}</div>
      </section>`}
      ${!!me.made.length && html`<section>
        ${words.made && html`<h2>${words.made}</h2>`}
        <ol>
          ${me.made.map(row=>html`<li>
            <div class="years">${row.year && html`<time>${row.year}</time>`}</div>
            <div>
              <h3>${named({ ...row, name: row.name || row.alt || words.made })}</h3>
              ${row.about && html`<p class="result">${row.about}</p>`}
            </div>
          </li>`)}
        </ol>
      </section>`}
      ${me.ask && html`<footer>${me.ask}</footer>`}
    </main>`;
  },
  css:`
  .resume{overflow-wrap:anywhere;padding:var(--gap) var(--gutter);font-size:clamp(1.125rem,var(--text-size),1.375rem)}
  .resume header{display:grid;grid-template-columns:minmax(0,1fr) max(2.75rem,19%);gap:var(--row);align-items:start}
  .resume h1{font-size:clamp(2.25rem,64vw / (var(--wide) * var(--display-set)),10rem);letter-spacing:-.06em;line-height:.94;margin:0;text-wrap:balance}
  .resume.sparse h1{font-size:clamp(2.25rem,54vw / (var(--wide) * var(--display-set)),29rem)}
  .resume.sparse header{grid-template-columns:minmax(0,1fr) 34%}
  .resume.sparse header svg{inline-size:min(18vw,15rem);margin-inline-end:0}
  .resume header div{justify-self:end;text-align:center;max-inline-size:100%;position:relative}
  .resume header svg{display:block;inline-size:min(14vw,10rem);max-inline-size:100%;margin:auto}
  .resume button{font:var(--small-weight) max(1rem,var(--small-size))/1.2 var(--small);min-inline-size:2.75rem;min-block-size:2.75rem;max-inline-size:100%;text-decoration:underline;overflow-wrap:anywhere}
  .resume button::after{content:"";position:absolute;inset:0}
  .resume .contact{display:flex;align-items:start;justify-content:space-between;flex-wrap:wrap;gap:var(--row);margin-block-start:var(--gap)}
  .resume .contact div:first-child p:first-child,.resume footer{font-size:clamp(1.5rem,3vw,3.25rem);line-height:1.12;max-inline-size:25em;letter-spacing:-.03em}
  .resume .contact p + p{margin-block-start:var(--row);max-inline-size:34em}
  .resume .city{color:var(--soft)}
  .resume .find{display:flex;flex-wrap:wrap;gap:0 1.25rem}
  .resume a{display:inline-flex;min-block-size:2.75rem;min-inline-size:2.75rem;max-inline-size:100%;align-items:center}
  .resume section,.resume li{display:grid;gap:var(--row) var(--gap);align-items:baseline;grid-template-columns:minmax(0,1fr)}
  .resume section,.resume footer{margin-block-start:calc(1.5 * var(--gap))}
  .resume section:first-of-type{border-block-start:.55rem solid;padding-block-start:var(--row)}
  .resume h2,.resume h3{margin:0;font:var(--display-weight) clamp(1.5rem,2.5vw,2.75rem)/1.06 var(--display);letter-spacing:var(--display-track)}
  .resume h2{color:var(--accent)}
  .resume ol,.resume p{padding:0;margin:0}
  .resume li+li,.resume section>div p+p{margin-block-start:var(--gap)}
  .resume .years svg{display:block;inline-size:100%;block-size:.65rem;margin-block-start:.55rem}
  .resume:dir(rtl) .years svg{scale:-1 1}
  .resume .result{color:var(--soft);margin-block-start:.4rem;max-inline-size:38em}
  .resume:dir(rtl) :is(h1,h2,h3,p,footer){letter-spacing:normal;line-height:1.25}
  @media(min-width:38rem){
    .resume li{grid-template-columns:25% minmax(0,1fr)}
  }
  @media(min-width:58rem){
    .resume section{grid-template-columns:23% minmax(0,1fr)}
    .resume section>:last-child{grid-column:2}
    .resume .contact{display:grid;column-gap:var(--gap);grid-template-columns:calc(42.25% + .75 * var(--gap)) minmax(0,1fr)}
    .resume .find{flex-direction:column;align-items:start}
  }
  @media(max-width:37.99rem){
    .resume header{gap:.5rem}
    .resume.sparse header{grid-template-columns:minmax(0,1fr)}
    .resume.sparse h1{font-size:clamp(2.25rem,86vw / (var(--wide) * var(--display-set)),20rem)}
    .resume.sparse header svg{inline-size:30vw}
    .resume .contact{margin-block-start:var(--row);gap:.75rem}
    .resume section:first-of-type{margin-block-start:var(--gap)}
    .resume li{gap:.35rem}
    .resume .years:empty{display:none}
    .resume .years svg{inline-size:9rem;max-inline-size:100%}
  }
  @media print{
    .resume{padding:0;--row:.45rem;--gap:.85rem;font-size:.94rem;line-height:1.22}
    .resume header,.resume .contact,.resume .find{display:block}
    .resume header div,.resume .years svg{display:none}
    .resume h1,.resume.sparse h1{font-size:2.6rem;line-height:1;letter-spacing:-.045em}
    .resume .contact div:first-child p:first-child,.resume footer,.resume h2,.resume h3{font-size:1.08rem;letter-spacing:normal}
    .resume .find a{margin-inline-end:1.25rem}
    .resume a{display:inline;min-block-size:0}
    .resume section{display:block;margin-block-start:1rem}
    .resume section:first-of-type{border-block-start:.14rem solid}
    .resume h2{margin-block-end:.55rem;break-after:avoid}
    .resume li{grid-template-columns:24% minmax(0,1fr);break-inside:avoid}
    .resume .years:empty{display:block}
    .resume .result{margin:0;max-inline-size:none}
    .resume h2,.resume .result,.resume a{color:var(--ink);text-decoration-color:currentColor}
  }`
};
