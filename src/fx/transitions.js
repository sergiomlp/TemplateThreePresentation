import gsap from 'gsap';

// Cada entrada: [fotogramas de salida, fotogramas de entrada]. d = dirección (1 avanza, -1 retrocede)
const still = { transform: 'none', opacity: 1 };
const frame = (transform, opacity = 1) => ({ transform, opacity });
const LAYERS = {
  fade: () => [[still, frame('none', 0)], [frame('none', 0), still]],
  wipe: (d) => [
    [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: d > 0 ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)' }],
    [still, still],
  ],
  vertical: (d) => [[still, frame(`translateY(${-100 * d}%)`)], [frame(`translateY(${100 * d}%)`), still]],
  horizontal: (d) => [[still, frame(`translateX(${-100 * d}%)`)], [frame(`translateX(${100 * d}%)`), still]],
  spin: (d) => [[still, frame(`rotate(${-90 * d}deg) scale(0.2)`, 0)], [frame(`rotate(${90 * d}deg) scale(0.2)`, 0), still]],
  zoom: () => [[still, frame('scale(0.4)', 0)], [frame('scale(1.6)', 0), still]],
};

export const TRANSITIONS = ['none', ...Object.keys(LAYERS), 'motion'];

const viewport = () => document.querySelector('#viewport');

/** Foto del slide saliente, para que conviva con el entrante */
function snapshot(render) {
  render(); // el buffer WebGL solo se puede copiar justo después de dibujar
  const source = document.querySelector('#stage');
  const canvas = Object.assign(document.createElement('canvas'), { width: source.width, height: source.height });
  canvas.getContext('2d').drawImage(source, 0, 0);
  const ui = document.querySelector('#ui').cloneNode(true);
  ui.removeAttribute('id');
  const ghost = document.createElement('div');
  ghost.className = 'viewport ghost';
  // Se congelan los colores: el slide entrante puede cambiarlos
  const computed = getComputedStyle(viewport());
  ghost.style.background = computed.background;
  ghost.append(canvas, ui);
  document.body.append(ghost);
  return ghost;
}

async function layers(name, change, { dir = 1, render }) {
  const [out, into] = LAYERS[name](dir || 1);
  const ghost = snapshot(render);
  const options = { duration: 700, easing: 'cubic-bezier(0.7, 0, 0.2, 1)', fill: 'both' };
  try {
    await change();
    const animations = [ghost.animate(out, options), viewport().animate(into, options)];
    await Promise.all(animations.map((a) => a.finished));
    animations[1].cancel();
  } finally {
    ghost.remove();
  }
}

/* Motion graphics: cada objeto escala con rebote y arranca en un momento al azar */
const ELEMENTS = '.title-block > *, .panel, .card, .sheet, .media figure, .labels span';
const DURATION = 0.55;
const POP = {
  out: { dom: [{ scale: 1 }, { scale: 1.12, offset: 0.35 }, { scale: 0 }], ease: 'back.in(2.2)' },
  in: {
    dom: [{ scale: 0 }, { scale: 1.12, offset: 0.55 }, { scale: 0.95, offset: 0.75 }, { scale: 1.03, offset: 0.9 }, { scale: 1 }],
    ease: 'bounce.out',
  },
};

/** Retardos al azar; entre el primero y el último hay exactamente `spread` segundos (máx. 2) */
export function randomDelays(count, spread = 1.4) {
  const values = Array.from({ length: count }, Math.random);
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  return values.map((v) => ((v - min) / range) * Math.min(spread, 2));
}

function pop(phase, stage, spread) {
  const elements = [...document.querySelectorAll(`#ui :is(${ELEMENTS})`)];
  const models = stage.getModels().map((m) => m.root).filter((root) => root.visible);
  const delays = randomDelays(elements.length + models.length, spread);
  const { dom, ease } = POP[phase];

  const jobs = elements.map((element, i) => {
    const animation = element.animate(dom, { duration: DURATION * 1000, delay: delays[i] * 1000, fill: 'both' });
    return animation.finished.then(() => phase === 'in' && animation.cancel());
  });

  models.forEach((root, i) => {
    const { x, y, z } = root.scale;
    const zero = { x: 0, y: 0, z: 0 };
    const options = { duration: DURATION, delay: delays[elements.length + i], ease };
    jobs.push(new Promise((onComplete) => {
      if (phase === 'out') gsap.to(root.scale, { ...zero, ...options, onComplete });
      else {
        root.scale.set(0, 0, 0);
        gsap.to(root.scale, { x, y, z, ...options, onComplete });
      }
    }));
  });
  return Promise.all(jobs);
}

async function motion(change, { stage, spread }) {
  await pop('out', stage, spread);
  const parts = [document.querySelector('#stage'), document.querySelector('#ui')];
  parts.forEach((part) => { part.style.opacity = 0; }); // evita un destello mientras se arma
  try {
    await change();
  } finally {
    parts.forEach((part) => { part.style.opacity = ''; });
  }
  await pop('in', stage, spread);
}

export function transition(name, change, options = {}) {
  if (name === 'motion') return motion(change, options);
  if (LAYERS[name]) return layers(name, change, options);
  return change();
}
