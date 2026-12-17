import gsap from 'gsap';
import { defineAction } from '../core/Registry.js';

// { do: 'show' | 'hide', target }
defineAction('show', ({ stage }, { target }) => { stage.getNode(target).visible = true; });
defineAction('hide', ({ stage }, { target }) => { stage.getNode(target).visible = false; });

// { do: 'scaleIn', target, duration }
defineAction('scaleIn', ({ stage }, { target, duration = 0.8 }, instant) => {
  const node = stage.getNode(target);
  node.visible = true;
  if (instant) return;
  const { x, y, z } = node.scale;
  gsap.fromTo(node.scale, { x: 0, y: 0, z: 0 }, { x, y, z, duration, ease: 'back.out(1.6)' });
});

// { do: 'highlight', target } — giro completo para llamar la atención
defineAction('highlight', ({ stage }, { target, duration = 1.2 }, instant) => {
  if (instant) return;
  const node = stage.getNode(target);
  gsap.to(node.rotation, { y: node.rotation.y + Math.PI * 2, duration, ease: 'power2.inOut' });
});
