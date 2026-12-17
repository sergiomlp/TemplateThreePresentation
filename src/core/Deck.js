import { get } from './Registry.js';
import { transition } from '../fx/transitions.js';

/** IDs de modelos que usa un slide (para precarga) */
const modelIds = (slide = {}) => [...(slide.models ?? []).map((m) => m.id), ...(slide.items ?? []).map((i) => i.model)].filter(Boolean);

export function createDeck(ctx) {
  let slides = [];
  let index = -1;
  let step = 0;
  let block = null;
  let queue = Promise.resolve();
  const listeners = new Set();
  const errorListeners = new Set();

  const stepCount = (slide) => get('block', slide.type).steps?.(slide) ?? slide.steps?.length ?? 0;

  function loadDeck(deck) {
    slides = deck.slides;
    slides.forEach((slide, i) => {
      const missing = get('block', slide.type).schema.filter((field) => slide[field] === undefined);
      if (missing.length) throw new Error(`Slide ${i + 1} (${slide.type}): falta ${missing.join(', ')}`);
    });
  }

  async function runStep(slide, i, instant) {
    await block.step(ctx, slide, i, instant);
    const action = slide.steps?.[i];
    if (action) await get('action', action.do)(ctx, action, instant);
  }

  const fail = (error) => {
    console.error(error);
    errorListeners.forEach((fn) => fn(error));
  };

  async function rebuild(slide, nextStep) {
    await block?.exit(ctx);
    await block?.dispose(ctx);
    ctx.post.clear();
    ctx.stage.exitStage();
    ctx.root.replaceChildren();
    block = get('block', slide.type);
    await ctx.stage.enterStage(slide);
    ctx.post.set(slide.bloom);
    await block.build(ctx, slide);
    for (let i = 0; i < nextStep; i++) await runStep(slide, i, true);
    await block.enter(ctx, slide);
  }

  const effectFor = (slide) => slide.transition || ctx.config.deck.transition;
  const transitionOptions = (slide, dir) => ({ dir, stage: ctx.stage, render: ctx.post.render, spread: slide.transitionSpread });

  async function show(nextIndex, nextStep, force = false) {
    const slide = slides[nextIndex];
    const forwardOne = !force && nextIndex === index && nextStep === step + 1;

    if (!forwardOne) {
      // Retroceder o saltar reconstruye el slide y reaplica los pasos sin animación
      const effect = !ctx.still && nextIndex !== index && index >= 0 ? effectFor(slide) : null;
      await transition(effect, () => rebuild(slide, nextStep), transitionOptions(slide, Math.sign(nextIndex - index)));
    } else {
      // Sin await: la animación no bloquea el siguiente avance
      runStep(slide, step, false).catch(fail);
    }

    index = nextIndex;
    step = nextStep;
    listeners.forEach((fn) => fn(getState()));
    ctx.assets.preload(modelIds(slides[index + 1])).catch(console.error);
  }

  // Las navegaciones se encolan para que dos teclas rápidas no se pisen
  function enqueue(target) {
    queue = queue
      .then(() => {
        const next = target();
        if (next) return show(...next);
      })
      .catch(fail);
    return queue;
  }

  const clamp = (value, max) => Math.max(0, Math.min(value, max));

  const goTo = (slide, s = 0) =>
    enqueue(() => {
      const i = clamp(slide, slides.length - 1);
      return [i, clamp(s, stepCount(slides[i]))];
    });

  const next = () =>
    enqueue(() => {
      if (step < stepCount(slides[index])) return [index, step + 1];
      if (index < slides.length - 1) return [index + 1, 0];
    });

  const prev = () =>
    enqueue(() => {
      if (step > 0) return [index, step - 1];
      if (index > 0) return [index - 1, stepCount(slides[index - 1])];
    });

  /** Reconstruye un slide aunque sea el actual (edición en Studio) */
  const reload = (slide = index, s = step) =>
    enqueue(() => {
      const i = clamp(slide, slides.length - 1);
      return [i, clamp(s, stepCount(slides[i])), true];
    });

  /** Repite la transición de entrada del slide actual */
  function preview() {
    queue = queue
      .then(() => {
        const slide = slides[index];
        return transition(effectFor(slide), () => rebuild(slide, step), transitionOptions(slide, 1));
      })
      .catch(fail);
    return queue;
  }

  const getState = () => ({ slide: index, step, steps: stepCount(slides[index]), total: slides.length });

  const onChange = (fn) => (listeners.add(fn), () => listeners.delete(fn));
  const onError = (fn) => errorListeners.add(fn);

  return { loadDeck, goTo, reload, preview, next, prev, getState, onChange, onError };
}
