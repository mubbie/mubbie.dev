import card from './card.js';
import departures from './departures.js';
import field from './field.js';
import gazette from './gazette.js';
import index from './directory.js';
import letter from './letter.js';
import loom from './loom.js';
import poster from './poster.js';
import shelf from './shelf.js';
import sleeve from './sleeve.js';
import terminal from './terminal.js';
import trail from './trail.js';
import wall from './wall.js';
import window_ from './window.js';
import work from './work.js';

// In the order people see them, so no two neighbors look alike
export const TEMPLATES = [window_, letter, poster, shelf, trail, wall, sleeve, work, card, index, departures, gazette, terminal, field, loom];
export const templateOf = (id) => TEMPLATES.find((t) => t.id === id) ?? window_;
