import { html } from '../html.js';
import { clock, find, hello, iam, intro, list, named, photo, section, shot } from '../parts.js';

export default {
  id: 'view', name: 'The view', says: 'Your page, with the view out your window at the bottom. The sky keeps your time.',
  asks: ['hellos', 'work', 'off', 'photo', 'things', 'lately', 'links', 'city', 'view'],
  style: { palette: 'meadow', type: 'plain', corner: 'soft', space: 'easy', paper: 'plain' },
  live: ['view'],
  page: (me) => html`
<main>
<header>
<div>
<h1>${hello(me)} ${iam(me)}</h1>
<div class="intro">
${intro(me)}
</div>
</div>
${photo(me)}
</header>
${section(me.words.things, me.things.length > 0 && html`<ul class="things">
${me.things.map((t) => html`<li>
${shot(t)}
<h3>${named(t)}</h3>
${t.about && html`<p>${t.about}</p>`}
</li>
`)}
</ul>`)}
${section(me.words.lately, list(me.lately, 'lately'))}
${find(me)}
${clock(me)}
</main>
<canvas class="view" data-view="${me.view}" data-clock="${me.zone}" aria-hidden="true"></canvas>`,
  css: `
body { display: flex; flex-direction: column; min-height: 100vh; min-height: 100dvh; }
main { width: min(100% - 2.5rem, 40rem); margin: 0 auto; padding: clamp(2.5rem, 9vw, 6rem) 0 3rem; }
header { display: flex; flex-wrap: wrap-reverse; align-items: center; justify-content: space-between; gap: 1.75rem 2rem; }
header > div { flex: 1 1 17rem; min-width: 0; }
h1 { font-size: clamp(2.25rem, 8vw, 3.375rem); }
.hello { display: block; }
.intro { margin-top: 1.125rem; font-size: 1.125em; }
.intro p + p { margin-top: 0.375rem; color: var(--soft); }
.me { width: clamp(7.5rem, 30vw, 11rem); aspect-ratio: 4 / 5; object-fit: cover; border: 0.5rem solid #fff; border-radius: 0.125rem; box-shadow: 0 0 0 1px rgb(0 0 0 / 0.07), 0 0.75rem 1.75rem -0.75rem rgb(0 0 0 / 0.4); rotate: 2.5deg; }
section { margin-top: calc(var(--space) * 3.25); }
h2 { margin-bottom: 0.5rem; color: var(--accent); font: 600 1em/1.5 var(--text); letter-spacing: 0; }
.things li { padding: calc(var(--space) * 0.875) 0; border-bottom: 1px solid var(--line); }
.things img { width: 100%; margin-bottom: 0.75rem; border-radius: var(--corner); }
.things p { color: var(--soft); }
.lately li { padding: 0.1875rem 0; }
.find { display: flex; flex-wrap: wrap; gap: 0 1.5rem; margin-top: calc(var(--space) * 2.75); }
.clock { margin-top: 2rem; color: var(--soft); font-size: 0.9375em; }
.view { display: block; align-self: center; flex: none; height: 24rem; margin-top: auto; image-rendering: pixelated; touch-action: manipulation; }
@media (max-width: 699px) { .view { height: 18rem; } }
@media print { .view { display: none; } }`,
};
