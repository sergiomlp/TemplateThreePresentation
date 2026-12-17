import { el } from '../ui/dom.js';
import { field, input } from './inspector.js';

const RAD = Math.PI / 180;
const round = (n) => Math.round(n * 100) / 100;

/** Posición <-> ángulo, altura y distancia alrededor del objetivo */
export function toOrbit({ position, target }) {
  const [x, y, z] = position.map((v, i) => v - target[i]);
  const distance = Math.hypot(x, y, z) || 0.001;
  return { azimuth: Math.atan2(x, z) / RAD, elevation: Math.asin(y / distance) / RAD, distance };
}

export function fromOrbit({ azimuth, elevation, distance }, target) {
  const flat = Math.cos(elevation * RAD) * distance;
  return [
    target[0] + flat * Math.sin(azimuth * RAD),
    target[1] + Math.sin(elevation * RAD) * distance,
    target[2] + flat * Math.cos(azimuth * RAD),
  ].map(round);
}

/** `view` se modifica y se entrega completa en onChange. sync() refleja un cambio externo */
export function cameraPanel(view, onChange) {
  const controls = [];

  function slider(label, min, max, step, read, write) {
    const range = el('input', { type: 'range', min, max, step });
    const number = input('number', 0, (v) => { write(Number(v)); commit(); }, { step });
    range.oninput = () => { write(Number(range.value)); commit(); };
    controls.push(() => {
      range.value = read();
      if (document.activeElement !== number) number.value = round(read());
    });
    return field(label, el('div', { class: 'row' }, range, number));
  }

  const sync = () => controls.forEach((update) => update());
  const commit = () => { sync(); onChange(view); };
  const orbitValue = (key) => [
    () => toOrbit(view)[key],
    (v) => { view.position = fromOrbit({ ...toOrbit(view), [key]: v }, view.target); },
  ];
  const axis = (key, i) => [() => view[key][i], (v) => { view[key][i] = v; }];

  const nodes = [
    slider('Ángulo', -180, 180, 1, ...orbitValue('azimuth')),
    slider('Altura', -85, 85, 1, ...orbitValue('elevation')),
    slider('Distancia', 0.5, 30, 0.1, ...orbitValue('distance')),
    ...['X', 'Y', 'Z'].map((name, i) => slider(`Posición ${name}`, -30, 30, 0.1, ...axis('position', i))),
    ...['X', 'Y', 'Z'].map((name, i) => slider(`Mira ${name}`, -10, 10, 0.1, ...axis('target', i))),
    slider('FOV', 15, 90, 1, () => view.fov, (v) => { view.fov = v; }),
  ];
  sync();
  return { nodes, sync, set(next) { Object.assign(view, structuredClone(next)); sync(); } };
}
