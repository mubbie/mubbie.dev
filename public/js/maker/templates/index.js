import window_ from './window.js';
import letter from './letter.js';
import poster from './poster.js';
import shelf from './shelf.js';
import trail from './trail.js';
import wall from './wall.js';
import card from './card.js';

export const TEMPLATES = [window_, letter, poster, shelf, trail, wall, card];
export const templateOf = (id) => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
