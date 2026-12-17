import { defineBlock } from '../core/Registry.js';
import { el } from '../ui/dom.js';

let lines = [];

// { type: 'code', title, code, highlights: [[1, 3], [5]] }  (líneas desde 1; cada par es un rango)
defineBlock({
  type: 'code',
  schema: ['code'],
  steps: (slide) => slide.highlights?.length ?? 0,
  build({ root }, { title, code }) {
    lines = code.replace(/\n$/, '').split('\n').map((line) => el('span', {}, line || ' '));
    root.append(el('section', { class: 'sheet' }, title && el('h2', {}, title), el('pre', {}, el('code', {}, lines))));
  },
  step(_, { highlights }, i) {
    const [from, to = from] = highlights[i];
    lines.forEach((line, n) => line.classList.toggle('dim', n + 1 < from || n + 1 > to));
    lines[from - 1]?.scrollIntoView({ block: 'nearest' });
  },
});
