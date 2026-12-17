import { defineBlock } from '../core/Registry.js';
import { el } from '../ui/dom.js';

const table = ({ columns, rows }) => el('table', {},
  el('tr', {}, columns.map((c) => el('th', {}, c))),
  rows.map((row) => el('tr', {}, row.map((cell) => el('td', {}, cell)))),
);

// Barras desde cero; admite valores >= 0
function chart({ labels, values, unit = '' }) {
  const max = Math.max(...values) || 1;
  return el('div', { class: 'bars' }, values.map((value, i) => el('div', {},
    el('span', {}, labels[i]),
    el('i', { style: `width: ${(value / max) * 100}%` }),
    el('b', {}, `${value}${unit}`),
  )));
}

// { type: 'data', title, columns, rows } y/o { chart: { labels, values, unit } }
defineBlock({
  type: 'data',
  schema: ['title'],
  build({ root }, slide) {
    root.append(el('section', { class: 'sheet' },
      el('h2', {}, slide.title),
      slide.chart && chart(slide.chart),
      slide.columns && table(slide),
    ));
  },
});
