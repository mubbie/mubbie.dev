import window_ from './window.js';
import work from './work.js';
import index from './directory.js';
import departures from './departures.js';
import terminal from './terminal.js';
import sleeve from './sleeve.js';

export const TEMPLATES = [window_, work, index, departures, terminal, sleeve];
export const templateOf = (id) => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
