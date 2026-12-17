import { el } from './dom.js';

export function showPanel(root, { tag, title, text, items }) {
  const list = items?.map((item) => el('li', { class: 'pending' }, item));
  const panel = el('section', { class: 'panel' },
    tag && el('span', { class: 'tag' }, tag),
    el('h2', {}, title),
    text && el('p', {}, text),
    list && el('ul', {}, list),
  );
  root.append(panel);
  return { panel, reveal: (i) => list?.[i]?.classList.remove('pending') };
}
