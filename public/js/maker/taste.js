// On /steal: type your name and see it in a few designs. The rest of the maker is at /make
import { make } from './build.js';
import { KEY, fill, lightOf, read, refresh } from './frames.js';
import { TEMPLATES } from './templates/index.js';

const LEAD = ['poster', 'window', 'letter'];
export function mountTaste(root) {
  const kept = read() ?? { a: {}, pick: {} }, some = LEAD.map((id) => TEMPLATES.find((t) => t.id === id)).filter(Boolean);
  root.innerHTML = `<label for="taste-name">What do people call you?</label><input id="taste-name" autocomplete="given-name">
<ul class="tastes">${some.map((t) => `<li><a href="/make" data-id="${t.id}"><span class="mini"><iframe tabindex="-1" aria-hidden="true" title="" inert></iframe></span>${t.name}</a></li>`).join('')}</ul>`;
  const input = root.querySelector('input'), frames = [...root.querySelectorAll('iframe')];
  input.value = kept.a.name ?? '';
  const draw = () => frames.forEach((el, i) => {
    const made = make({ ...kept.a, name: input.value.trim() || 'your name' }, { template: some[i].id }, { fontAt: (f) => `${location.origin}/fonts/${f}` });
    refresh(el, made, { moves: made.body.includes('<canvas') });
  });
  const save = (template) => { try { localStorage.setItem(KEY, JSON.stringify({ ...kept, a: { ...kept.a, name: input.value }, pick: template ? { template } : kept.pick })); } catch { /* it still opens, just empty */ } };
  input.addEventListener('input', () => { draw(); save(); });
  root.addEventListener('click', (e) => { const a = e.target.closest('[data-id]'); if (a && input.value.trim()) save(a.dataset.id); });
  new ResizeObserver(([e]) => root.style.setProperty('--k', e.contentRect.width / 390)).observe(root.querySelector('.mini'));
  new MutationObserver(() => frames.forEach((f) => { if (f.contentDocument) f.contentDocument.documentElement.dataset.theme = lightOf(); })).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  draw();
}
