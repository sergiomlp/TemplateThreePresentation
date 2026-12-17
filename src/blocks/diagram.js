import { defineBlock } from '../core/Registry.js';
import { el } from '../ui/dom.js';

let items = [];

// { type: 'diagram', title, kind: 'flow' | 'timeline', nodes: [{ title, text }] }
defineBlock({
  type: 'diagram',
  schema: ['nodes'],
  steps: (slide) => slide.nodes.length,
  build({ root }, { title, nodes, kind = 'flow' }) {
    items = nodes.map((n) => el('li', { class: 'pending' }, el('strong', {}, n.title), n.text && el('span', {}, n.text)));
    root.append(el('section', { class: 'sheet' }, title && el('h2', {}, title), el('ol', { class: `diagram ${kind}` }, items)));
  },
  step(_, __, i) { items[i].classList.remove('pending'); },
});
