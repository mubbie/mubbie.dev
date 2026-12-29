import window_ from './window.js';

export const TEMPLATES = [window_];
export const templateOf = (id) => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
