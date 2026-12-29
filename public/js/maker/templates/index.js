import window_ from './window.js';
import notebook from './notebook.js';
import resume from './resume.js';
import now from './now.js';
import scrapbook from './scrapbook.js';
import interview from './interview.js';

export const TEMPLATES = [window_, notebook, resume, now, scrapbook, interview];
export const templateOf = (id) => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
