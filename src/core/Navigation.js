const NEXT_KEYS = ['d', 'D', 'ArrowRight', 'ArrowDown', 'PageDown', ' '];
const PREV_KEYS = ['a', 'A', 'ArrowLeft', 'ArrowUp', 'PageUp'];

export function bindKeys(deck) {
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === ' ' && e.target.closest('button')) return;
    if (NEXT_KEYS.includes(e.key)) { e.preventDefault(); deck.next(); }
    if (PREV_KEYS.includes(e.key)) { e.preventDefault(); deck.prev(); }
  });
}

export function bindScroll(deck, cooldown = 600) {
  let last = 0;
  window.addEventListener('wheel', (e) => {
    if (e.target.closest('.panel, .cards, .sheet') || Math.abs(e.deltaY) < 20) return;
    const now = performance.now();
    if (now - last < cooldown) return;
    last = now;
    e.deltaY > 0 ? deck.next() : deck.prev();
  }, { passive: true });
}

export function bindTouch(deck, canOrbit) {
  let start = null;
  window.addEventListener('touchstart', (e) => {
    // Si el slide permite orbitar, el arrastre sobre el canvas es de la cámara
    const orbiting = e.target.tagName === 'CANVAS' && canOrbit();
    start = orbiting || e.target.closest('.cards, .sheet') ? null : e.touches[0].clientX;
  }, { passive: true });
  window.addEventListener('touchend', (e) => {
    if (start === null) return;
    const dx = e.changedTouches[0].clientX - start;
    if (Math.abs(dx) > 60) dx < 0 ? deck.next() : deck.prev();
  }, { passive: true });
}

/** URL #3.2 = slide 3, paso 2 */
export function bindHash(deck) {
  const read = () => {
    const [slide = 1, step = 0] = location.hash.slice(1).split('.').map(Number);
    return [(slide || 1) - 1, step || 0];
  };
  const toHash = ({ slide, step }) => `#${slide + 1}.${step}`;
  deck.onChange((state) => history.replaceState(null, '', toHash(state)));
  window.addEventListener('hashchange', () => deck.goTo(...read()));
  return deck.goTo(...read());
}
