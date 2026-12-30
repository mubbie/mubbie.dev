// Pieces every template can use. They carry the small things that move (live/everyday.js), so a template
// only has to say where each one goes. All of them give nothing back when there's nothing to say.
import { esc, html, raw } from './html.js';

const cls = (name) => name && raw(` class="${esc(name)}"`);
export const hello = (me) => {
  if (!me.hellos.length) return '';
  return me.hellos.length > 1 ? html`<button class="hello" type="button" data-ways="${JSON.stringify(me.hellos)}">${me.hellos[0]}</button>` : html`<span class="hello">${me.hellos[0]}</span>`;
};
// "I’m Ada", or however they say it
export const iam = (me) => me.words.iam.replace('{name}', () => me.name);
export const photo = (me, name = 'me') => me.photo && html`<img${cls(name)} src="${me.photo}" alt="${me.alt || me.full}">`;
export const intro = (me) => [me.days, me.own].filter(Boolean).map((line) => html`<p>${line}</p>\n`);
export const prose = (paragraphs) => paragraphs.map((p) => html`<p>${raw(esc(p).replaceAll('\n', '<br>'))}</p>\n`);
// "It’s 4:49 PM in Lisbon", in whatever words and order they chose
export const clock = (me) => {
  if (!me.city) return '';
  const [before, after = ''] = me.words.time.replace('{city}', () => me.city).split('{time}');
  return html`<p class="clock">${before}${me.words.time.includes('{time}') && html`<time data-clock="${me.zone}">now</time>`}${after}</p>`;
};
export const find = (me, name = 'find') => me.links.length > 0 && html`<nav${cls(name)} aria-label="${me.words.find}">
${me.links.map((l) => html`<a href="${l.href}"${l.kind === 'web' && raw(' rel="me"')}>${l.name}</a>\n`)}</nav>`;
export const copyMail = (me) => me.mail && html`<button class="copy" type="button" data-copy="${me.mail}" data-done="${me.words.copied}">${me.words.copy}</button>`;
export const lightSwitch = (me) => html`<button class="light" type="button" data-light>${me.words.light}</button>`;
// A row's name, as a link when it goes somewhere
export const named = (r) => (r.href ? html`<a href="${r.href}">${r.name}</a>` : r.name);
export const shot = (r) => r.photo && html`<img src="${r.photo}" alt="${r.alt}" loading="lazy">`;
export const list = (items, name) => items.length > 0 && html`<ul${cls(name)}>\n${items.map((l) => html`<li>${l}</li>\n`)}</ul>`;
// One from the deck: a label on one side, their words on the other
export const deck = (me) => me.deck.length > 0 && html`<dl class="deck">\n${me.deck.map((d) => html`<div>\n<dt>${d.label}</dt>\n<dd>${d.answer}</dd>\n</div>\n`)}</dl>`;
export const section = (title, inside, name) => inside && html`<section${cls(name)}>
<h2>${title}</h2>
${inside}
</section>`;
// How wide the longest word of a name is, in ems, so the name can be set as big as the page allows.
// An m is wider than an i, and Chinese, Japanese and Korean letters are square
const em = (c) => (/[mwMW@\u2e80-\u9fff\uac00-\ud7af]/.test(c) ? .98 : /[ijltfrI1.,'’-]/.test(c) ? .4 : /\p{Lu}/u.test(c) ? .72 : .6);
export const wide = (name) => Math.max(...name.split(/\s+/).map((word) => [...word].reduce((sum, c) => sum + em(c), 0))).toFixed(2);
