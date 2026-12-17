import { defineBlock } from '../core/Registry.js';
import { createCard, openImage, closeImage } from '../ui/cards.js';
import { el } from '../ui/dom.js';

let buttons = [];

defineBlock({
  type: 'cards',
  schema: ['cards'],
  steps: (slide) => slide.cards.length,
  async build({ root, stage }, { cards, models = [], title }) {
    for (const options of models) await stage.addModel(options);
    buttons = cards.map((card) => createCard(card, (c) => openImage(c.image, c.title)));
    if (title) root.append(el('div', { class: 'title-block', style: 'bottom:68%' }, el('h1', {}, title)));
    root.append(el('div', { class: 'cards' }, buttons));
  },
  step(_, { cards }, i, instant) {
    buttons.forEach((b, j) => b.classList.toggle('active', i === j));
    closeImage();
    if (cards[i].image && !instant) openImage(cards[i].image, cards[i].title);
  },
  exit: () => closeImage(),
});
