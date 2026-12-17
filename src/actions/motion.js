import { defineAction } from '../core/Registry.js';

// { do: 'play', target: <nombre de instancia>, clip }
defineAction('play', ({ stage }, { target, clip }) => {
  const model = stage.getModel(target);
  if (!model) throw new Error(`play: no existe el modelo "${target}"`);
  model.animator.playClip(clip);
});

// { do: 'camera', view: { position, target }, duration }
defineAction('camera', ({ stage }, { view, duration = 1.2 }, instant) => {
  stage.flyTo(view, instant ? 0 : duration);
});
