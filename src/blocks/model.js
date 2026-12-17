import { defineBlock } from '../core/Registry.js';
import { showPanel } from '../ui/panel.js';

defineBlock({
  type: 'model',
  schema: ['title', 'models'],
  async build({ root, stage }, { models, tag, title, text, steps = [] }) {
    showPanel(root, { tag, title, text });
    for (const options of models) await stage.addModel(options);
    // Lo que entra con scaleIn o show empieza oculto
    steps.filter((s) => ['scaleIn', 'show'].includes(s.do)).forEach((s) => { stage.getNode(s.target).visible = false; });
  },
});
