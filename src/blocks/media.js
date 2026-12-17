import { defineBlock } from '../core/Registry.js';
import { el } from '../ui/dom.js';

export function figure({ src, caption, label }) {
  const url = import.meta.env.BASE_URL + src;
  const media = /\.(mp4|webm)$/i.test(src)
    ? el('video', { src: url, controls: '', playsinline: '', loop: '' })
    : el('img', { src: url, alt: caption ?? label ?? '' });
  return el('figure', {}, media, el('figcaption', {}, caption ?? label ?? ''));
}

// { type: 'media', src: 'media/x.jpg', caption }
defineBlock({
  type: 'media',
  schema: ['src'],
  build({ root }, slide) { root.append(el('div', { class: 'media' }, figure(slide))); },
  enter({ root }) { root.querySelector('video')?.play().catch(() => {}); },
});
