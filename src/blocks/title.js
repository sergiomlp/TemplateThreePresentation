import { defineBlock } from '../core/Registry.js';
import { el } from '../ui/dom.js';

defineBlock({
  type: 'title',
  schema: ['title'],
  build({ root }, { title, subtitle }) {
    root.append(el('div', { class: 'title-block' }, el('h1', {}, title), subtitle && el('p', {}, subtitle)));
  },
});
