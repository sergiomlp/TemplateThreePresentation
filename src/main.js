import { createApp } from './core/App.js';
import { renderPresenter } from './ui/notes.js';
import deck from '../content/deck.json';
import theme from '../content/theme.json';
import assets from '../content/assets.json';
import materials from '../content/materials.json';
import stages from '../content/stages.json';

const params = new URLSearchParams(location.search);
const config = { deck, theme, assets, materials, stages };

if (params.has('presenter')) {
  renderPresenter(params.get('presenter'));
} else if (params.has('edit')) {
  // Vista previa de Studio: el puente se carga solo en este modo
  const { createBridge } = await import('./studio/bridge.js');
  createBridge(createApp(config, { edit: true }));
} else {
  const app = createApp(config, { still: params.has('export') });
  window.deck = app.deck; // lo usa scripts/export-pdf.js
  app.start();
}
