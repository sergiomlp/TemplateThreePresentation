import { el } from './dom.js';

/** Un botón por sección, con barra de progreso */
export function createMenu(slides, deck) {
  const sections = [];
  slides.forEach((slide, i) => {
    const name = slide.section ?? sections.at(-1)?.name ?? 'Inicio';
    if (sections.at(-1)?.name !== name) sections.push({ name, start: i, end: i });
    else sections.at(-1).end = i;
  });

  const buttons = sections.map(({ name, start }) =>
    el('button', { type: 'button', onclick: (e) => { e.currentTarget.blur(); deck.goTo(start); } },
      el('span', {}, name), el('i')));
  document.querySelector('#menu').replaceChildren(...buttons);

  return deck.onChange(({ slide, step, steps }) => {
    sections.forEach(({ start, end }, i) => {
      const done = slide + (step + 1) / (steps + 1) - start;
      const progress = Math.max(0, Math.min(done / (end - start + 1), 1));
      buttons[i].style.setProperty('--progress', `${progress * 100}%`);
      buttons[i].setAttribute('aria-current', slide >= start && slide <= end);
    });
  });
}
