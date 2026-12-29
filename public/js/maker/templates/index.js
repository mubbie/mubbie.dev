import view from './view.js';

export const TEMPLATES = [view];
export const templateOf = (id) => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
