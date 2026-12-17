import { defineBlock } from '../core/Registry.js';
import { el } from '../ui/dom.js';

let buttons = [];

// { type: 'quiz', question, options: [], answer: índice desde 0 }
defineBlock({
  type: 'quiz',
  schema: ['question', 'options', 'answer'],
  steps: () => 1,
  build({ root }, { question, options }) {
    buttons = options.map((text) => el('button', { type: 'button', class: 'option' }, text));
    // Marcar un voto no revela la respuesta: eso ocurre al avanzar
    buttons.forEach((b) => { b.onclick = () => { b.classList.toggle('picked'); b.blur(); }; });
    root.append(el('section', { class: 'sheet' }, el('h2', {}, question), buttons));
  },
  step(_, { answer }) {
    buttons.forEach((b, i) => b.classList.add(i === answer ? 'right' : 'wrong'));
  },
});
