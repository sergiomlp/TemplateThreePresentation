import { el } from './dom.js';

export function createCard(card, onOpen) {
  const button = el('button', { class: 'card', type: 'button' },
    el('strong', {}, card.title),
    el('span', {}, card.text),
  );
  button.onclick = () => {
    button.classList.toggle('active');
    if (card.image) onOpen(card);
  };
  return button;
}

export function openImage(src, alt = '') {
  const box = document.querySelector('#lightbox');
  box.replaceChildren(el('img', { src: import.meta.env.BASE_URL + src, alt }));
  box.hidden = false;
  box.onclick = closeImage;
}

export function closeImage() {
  document.querySelector('#lightbox').hidden = true;
}
