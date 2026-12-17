import { createRenderer, resize } from './Renderer.js';
import { startLoop, stopLoop, onTick } from './Loop.js';
import { createAssets } from './Assets.js';
import { createDeck } from './Deck.js';
import { bindKeys, bindScroll, bindTouch, bindHash } from './Navigation.js';
import { createStage } from '../stage/Stage.js';
import { bindTime } from '../materials/uniforms.js';
import { applyTheme } from '../ui/theme.js';
import { createMenu } from '../ui/menu.js';
import { syncNotes } from '../ui/notes.js';
import { createPost } from '../fx/post.js';

// Auto-registro: un archivo nuevo en estas carpetas queda disponible sin tocar el núcleo
import.meta.glob(['../materials/finishes/*.js', '../actions/*.js', '../blocks/*.js'], { eager: true });

/** edit = vista previa de Studio; still = sin transiciones (PDF) */
export function createApp(config, { edit = false, still = edit } = {}) {
  const canvas = document.querySelector('#stage');
  const root = document.querySelector('#ui');
  const renderer = createRenderer(canvas, config.deck.quality);
  const assets = createAssets(config.assets);
  const stage = createStage({ ...config, renderer, assets });
  const post = createPost(renderer, stage.scene, stage.camera);
  const deck = createDeck({ stage, assets, post, root, config, still });
  let removeMenu = () => {};

  /** Aplica tema, slides y menú; Studio lo repite tras cada cambio */
  function refresh() {
    applyTheme(config.theme);
    deck.loadDeck(config.deck);
    removeMenu();
    removeMenu = createMenu(config.deck.slides, deck);
  }

  async function start() {
    const bar = document.querySelector('#loader span');
    assets.onProgress((p) => { bar.style.width = p < 1 ? `${p * 100}%` : '0'; });

    refresh();
    if (!edit) {
      syncNotes(deck, config.deck.slides);
      bindKeys(deck);
      bindScroll(deck);
      bindTouch(deck, () => stage.canOrbit());
    }

    bindTime(onTick);
    onTick((delta) => stage.update(delta));
    window.addEventListener('resize', () => { resize(renderer, stage.camera); post.resize(); });
    resize(renderer, stage.camera);
    startLoop(renderer, post.render);

    if (!edit) await bindHash(deck);
  }

  function destroy() {
    stopLoop(renderer);
    post.clear();
    stage.exitStage();
    renderer.dispose();
  }

  return { start, destroy, refresh, deck, stage, assets, config };
}
