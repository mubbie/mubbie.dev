import card from './card.js';
import departures from './departures.js';
import field from './field.js';
import gazette from './gazette.js';
import index from './directory.js';
import interview from './interview.js';
import letter from './letter.js';
import loom from './loom.js';
import notebook from './notebook.js';
import now from './now.js';
import poster from './poster.js';
import resume from './resume.js';
import scrapbook from './scrapbook.js';
import shelf from './shelf.js';
import sleeve from './sleeve.js';
import terminal from './terminal.js';
import trail from './trail.js';
import wall from './wall.js';
import window_ from './window.js';
import work from './work.js';

// In the order people see them, so no two neighbors look alike
export const TEMPLATES = [window_, gazette, letter, poster, scrapbook, shelf, loom, resume, trail, wall, sleeve, now, work, card, field, interview, departures, notebook, terminal, index];
export const templateOf = (id) => TEMPLATES.find((t) => t.id === id) ?? window_;
