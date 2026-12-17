import { defineBlock } from '../core/Registry.js';
import { el } from '../ui/dom.js';
import { figure } from './media.js';

// items: [{ label, model, finish, material }] para 3D, o [{ label, src }] para imágenes
defineBlock({
  type: 'compare',
  schema: ['items'],
  async build({ root, stage }, { items, title }) {
    if (title) root.append(el('div', { class: 'title-block', style: 'bottom:70%' }, el('h1', {}, title)));
    if (items[0].src) return root.append(el('div', { class: 'media' }, items.map(figure)));

    const spacing = 3;
    for (const [i, item] of items.entries()) {
      await stage.addModel({
        id: item.model,
        name: `compare${i}`,
        finish: item.finish,
        material: item.material,
        scale: 0.85,
        position: [(i - (items.length - 1) / 2) * spacing, 0, 0],
      });
    }
    root.append(el('div', { class: 'labels' }, items.map((item) => el('span', {}, item.label))));
  },
});
