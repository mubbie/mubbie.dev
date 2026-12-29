// Pieces every template can use. They carry the small things that move (live/everyday.js), so a template
// only has to say where each one goes. All of them give nothing back when there's nothing to say.
import { html, raw, esc } from './html.js';

export const hello = (me, tag = 'span') => {
  const [first = ''] = me.hellos;
  if (!first) return '';
  return me.hellos.length > 1 ? html`<button class="hello" type="button" data-ways="${me.hellos.map((w) => w.replaceAll('|', '/')).join('|')}">${first}</button>` : html`<${raw(tag)} class="hello">${first}</${raw(tag)}>`;
};
// "I’m Ada", or however they say it
export const iam = (me) => me.words.iam.replace('{name}', me.name);
export const photo = (me, cls = 'me') => me.photo && html`<img class="${cls}" src="${me.photo}" alt="${me.alt || me.name}" width="480" height="600">`;
export const intro = (me) => [me.work, me.off].filter(Boolean).map((line) => html`<p>${line}</p>\n`);
export const about = (me) => me.about.map((p) => html`<p>${raw(esc(p).replaceAll('\n', '<br>'))}</p>\n`);
// "It’s 4:49 PM in Lisbon", in whatever words and order they chose
export const clock = (me) => {
  if (!me.city) return '';
  const [before, after = ''] = me.words.time.replace('{city}', me.city).split('{time}');
  return me.words.time.includes('{time}') ? html`<p class="clock">${before}<time data-clock="${me.zone}">now</time>${after}</p>` : html`<p class="clock">${before}</p>`;
};
export const find = (me, cls = 'find') => me.links.length > 0 && html`<nav class="${cls}" aria-label="${me.words.find}">\n${me.links.map((l) => html`<a href="${l.href}"${l.kind === 'web' && raw(' rel="me"')}>${l.name}</a>\n`)}</nav>`;
// A thing's name, as a link when it goes somewhere
export const named = (thing) => (thing.href ? html`<a href="${thing.href}">${thing.name}</a>` : thing.name);
export const shot = (thing) => thing.photo && html`<img src="${thing.photo}" alt="${thing.alt}" loading="lazy">`;
export const list = (items, cls) => items.length > 0 && html`<ul${cls && raw(` class="${esc(cls)}"`)}>\n${items.map((l) => html`<li>${l}</li>\n`)}</ul>`;
export const section = (title, inside, cls) => inside && html`<section${cls && raw(` class="${esc(cls)}"`)}>\n<h2>${title}</h2>\n${inside}\n</section>`;
