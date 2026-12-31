// On /steal: type your name and see it in a few designs. The rest of the maker is at /make
import { make } from './build.js';
import { fill, lightOf, refresh } from './frames.js';
import { read, saveNow } from './keep.js';
import { TEMPLATES } from './templates/index.js';

const LEAD = ['poster', 'window', 'letter'];
export async function mountTaste(root) {
  const kept = await read() ?? { a: {}, pick: {} }, some = LEAD.map((id) => TEMPLATES.find((t) => t.id === id)).filter(Boolean);
  root.innerHTML = `<label for="taste-name">What do people call you?</label><input id="taste-name" autocomplete="given-name"><p class="taste-note" role="status" hidden></p>
<ul class="tastes">${some.map((t) => `<li><a href="/make#${t.id}" data-id="${t.id}"><span class="mini"><iframe tabindex="-1" aria-hidden="true" title="" inert></iframe></span>${t.name}</a></li>`).join('')}</ul>`;
  const input = root.querySelector('input'), frames = [...root.querySelectorAll('iframe')];
  input.value = kept.a.name ?? '';
  const draw = () => frames.forEach((el, i) => {
    const made = make({ ...kept.a, name: input.value.trim() || 'Your name' }, { template: some[i].id }, { fontAt: (f) => `${location.origin}/fonts/${f}` });
    refresh(el, made);
  });
  // A name typed here goes along to the maker. If they've already started a site there, it stays as they left it
  const started = !!kept.pick.template || Object.keys(kept.a).some((k) => !['name', 'zone', 'view', 'updated'].includes(k)), note = root.querySelector('.taste-note');
  input.addEventListener('input', () => {
    draw();
    if (started) { note.hidden = input.value.trim() === (kept.a.name ?? ''); note.textContent = `This only changes the pictures here. Your site in the maker still says ${kept.a.name || 'what you wrote'}.`; } else saveNow({ ...kept, a: { ...kept.a, name: input.value } });
  });
  new ResizeObserver(([e]) => root.style.setProperty('--k', e.contentRect.width / 390)).observe(root.querySelector('.mini'));
  new MutationObserver(() => frames.forEach((f) => { if (f.contentDocument?.documentElement) f.contentDocument.documentElement.dataset.theme = lightOf(); })).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  draw();
}
