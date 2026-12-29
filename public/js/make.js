import { initHeader } from './page-header.js';
import { mountStudio } from './maker/studio.js';

initHeader();
mountStudio(document.getElementById('studio'));
