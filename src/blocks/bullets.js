import { defineBlock } from '../core/Registry.js';
import { showPanel } from '../ui/panel.js';

let panel;

defineBlock({
  type: 'bullets',
  schema: ['title', 'items'],
  steps: (slide) => slide.items.length,
  build({ root }, slide) { panel = showPanel(root, slide); },
  step(_, __, i) { panel.reveal(i); },
});
