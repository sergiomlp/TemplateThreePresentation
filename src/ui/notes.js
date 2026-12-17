import { el } from './dom.js';

// Una sala por presentación y pestaña principal
const channelName = (room) => `deck:${location.pathname}:${room}`;

/** En la presentación: N abre la vista de presentador */
export function openPresenterView(room) {
  window.open(`${location.pathname}?presenter=${room}`, `presenter-${room}`, 'width=720,height=560');
}

/** Publica el estado y atiende los comandos de la vista de presentador */
export function syncNotes(deck, slides) {
  const room = Math.random().toString(36).slice(2, 8);
  const channel = new BroadcastChannel(channelName(room));
  const send = () => {
    const state = deck.getState();
    const slide = slides[state.slide];
    if (!slide) return;
    const next = slides[state.slide + 1];
    channel.postMessage({
      ...state,
      title: slide.title ?? slide.question ?? slide.type,
      notes: slide.notes ?? '',
      next: next ? (next.title ?? next.question ?? next.type) : 'Fin',
    });
  };
  deck.onChange(send);
  channel.onmessage = ({ data }) => (data === 'hello' ? send() : deck[data]?.());
  window.addEventListener('keydown', (e) => {
    if ((e.key === 'n' || e.key === 'N') && !e.ctrlKey && !e.metaKey) openPresenterView(room);
  });
}

export function startTimer(output) {
  let start = Date.now();
  const id = setInterval(() => {
    const s = Math.floor((Date.now() - start) / 1000);
    output.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }, 500);
  return { reset: () => { start = Date.now(); }, stop: () => clearInterval(id) };
}

/** La ventana del presentador */
export function renderPresenter(room) {
  const channel = new BroadcastChannel(channelName(room));
  const [time, position, title, notes, next] = ['output', 'p', 'h1', 'p', 'p'].map((tag) => el(tag));
  time.textContent = '00:00';
  const timer = startTimer(time);
  notes.className = 'notes';
  const button = (text, onclick) => el('button', { type: 'button', onclick: (e) => { e.currentTarget.blur(); onclick(); } }, text);
  document.body.replaceChildren(el('main', { class: 'presenter' }, time, position, title, notes, next,
    el('div', {}, button('Anterior', () => channel.postMessage('prev')), button('Siguiente', () => channel.postMessage('next')), button('Reiniciar tiempo', timer.reset))));
  channel.onmessage = ({ data }) => {
    position.textContent = `Slide ${data.slide + 1} de ${data.total} · paso ${data.step} de ${data.steps}`;
    title.textContent = data.title;
    notes.textContent = data.notes || 'Sin notas.';
    next.textContent = `Sigue: ${data.next}`;
  };
  window.addEventListener('keydown', (e) => {
    if (['d', 'ArrowRight', 'PageDown', ' '].includes(e.key)) channel.postMessage('next');
    if (['a', 'ArrowLeft', 'PageUp'].includes(e.key)) channel.postMessage('prev');
  });
  channel.postMessage('hello');
}
