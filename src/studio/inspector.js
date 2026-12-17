import { el } from '../ui/dom.js';

const SLOTS = ['unlit', 'lit', 'matcap', 'c1', 'c2', 'c3'];
const VFX = ['vfx1', 'vfx2', 'vfx3'];
const safeName = (name) => name.replace(/[^\w\-. ]/g, '_');

export const section = (title, ...children) =>
  el('details', { open: '' }, el('summary', {}, title), el('div', {}, children.flat().filter(Boolean)));
export const field = (label, control) => el('label', {}, label, control);
export const wide = (label, control) => el('label', { class: 'wide' }, label, control);
export const button = (text, onclick, attrs = {}) => el('button', { type: 'button', ...attrs, onclick }, text);

export function select(options, value, onchange) {
  const node = el('select', {}, options.map((o) => el('option', { value: o }, o || '—')));
  node.value = value ?? '';
  node.onchange = () => onchange(node.value);
  return node;
}

export function input(type, value, onchange, attrs = {}) {
  const node = el('input', { type, ...attrs });
  node.value = value ?? '';
  node[type === 'color' || type === 'range' ? 'oninput' : 'onchange'] = () => onchange(node.value);
  return node;
}

export function area(value, onchange, rows = 4) {
  const node = el('textarea', { rows });
  node.value = value ?? '';
  node.onchange = () => onchange(node.value);
  return node;
}

/** Textarea con JSON: avisa si no es válido y no aplica el cambio */
export function jsonArea(value, onchange, rows = 2) {
  const node = area(value === undefined ? '' : JSON.stringify(value), (text) => {
    try {
      node.setCustomValidity('');
      onchange(text.trim() ? JSON.parse(text) : undefined);
    } catch {
      node.setCustomValidity('JSON no válido');
      node.reportValidity();
    }
  }, rows);
  return node;
}

export function fileButton(text, accept, onfile) {
  const picker = el('input', { type: 'file', accept, hidden: '' });
  picker.onchange = () => picker.files[0] && onfile(picker.files[0]);
  return el('div', { class: 'row' }, button(text, () => picker.click()), picker);
}

/** Registra un archivo (public/<folder>) y lo deja pendiente de guardar */
export function importAsset(assets, files, file, folder) {
  const name = safeName(file.name);
  const id = name.replace(/\.[^.]+$/, '');
  if (folder !== 'media') assets[folder][id] = { ...assets[folder][id], url: `${folder}/${name}`, preview: URL.createObjectURL(file) };
  files.set(`public/${folder}/${name}`, file);
  return folder === 'media' ? `media/${name}` : id;
}

export function listNodes(model, selected, onSelect) {
  const items = [];
  model.root.traverse((node) => {
    if (!node.isMesh) return;
    const item = button(`${node.name || 'malla'} · ${node.userData.source?.name || 'sin material'}`, () => onSelect(node));
    item.setAttribute('aria-pressed', node === selected);
    items.push(item);
  });
  return el('div', { class: 'nodes' }, items);
}

/** Parte del aspecto que ya traía el GLB */
function fromSource(source, fallback) {
  if (!source?.name && !source?.map) return structuredClone(fallback);
  const params = source.isMeshStandardMaterial ? { roughness: source.roughness, metalness: source.metalness } : {};
  return { slot: 'lit', color: `#${source.color?.getHexString() ?? 'ffffff'}`, params, vfx: [] };
}

/** Edita la entrada de materials.json que afecta a la malla seleccionada */
export function editMaterial({ node, override, target, materials, assets, files, finish, onTarget, onChange }) {
  const sourceName = node.userData.source?.name;
  const key = override || (target === 'material' && sourceName ? sourceName : node.name);
  if (!key) return [el('p', {}, 'La malla no tiene nombre: nómbrala en Blender.')];
  const definition = materials[key];
  const scope = !override && sourceName ? field('Aplicar a', select(['nodo', 'material'], target, onTarget)) : null;

  if (!definition) {
    return [scope, button('Crear material', () => { materials[key] = fromSource(node.userData.source, materials.default); onChange(); })];
  }

  const set = (prop, value) => {
    if (value === '' || value === undefined) delete definition[prop];
    else definition[prop] = value;
    onChange();
  };
  const textures = ['', ...Object.keys(assets.textures)];
  const texture = (label, value, assign) => [
    field(label, select(textures, value, (v) => { assign(v); onChange(); })),
    fileButton(`Importar ${label.toLowerCase()}`, 'image/*', (file) => { assign(importAsset(assets, files, file, 'textures')); onChange(); }),
  ];
  const param = (name, fallback) => field(name, input('range', definition.params?.[name] ?? fallback,
    (v) => set('params', { ...definition.params, [name]: Number(v) }), { min: 0, max: 1, step: 0.01 }));

  return [
    el('p', {}, `Material: ${key}`),
    scope,
    field('Slot', select(SLOTS, definition.slot ?? 'lit', (v) => set('slot', v))),
    field('Color', input('color', definition.color ?? '#ffffff', (v) => set('color', v))),
    finish === 'realistic' && (definition.slot ?? 'lit') === 'lit' ? [param('roughness', 1), param('metalness', 0)] : null,
    texture(`Mapa ${finish}`, definition.maps?.[finish], (id) => {
      definition.maps = { ...definition.maps, [finish]: id };
      if (!id) delete definition.maps[finish];
    }),
    definition.slot === 'matcap' ? texture('Matcap', definition.matcap, (id) => set('matcap', id)) : null,
    el('div', { class: 'row' }, VFX.map((name) => {
      const on = Boolean(definition.vfx?.includes(name));
      return button(name, () => set('vfx', on ? definition.vfx.filter((v) => v !== name) : [...(definition.vfx ?? []), name]), { 'aria-pressed': on });
    })),
    field('Uniforms', jsonArea(definition.uniforms, (v) => set('uniforms', v))),
    key !== 'default' && button('Quitar material', () => { delete materials[key]; onChange(); }),
  ].flat().filter(Boolean);
}

/** Luces, fondo y límites de órbita de la presentación */
export function editStage({ config, onChange }) {
  const orbit = (config.orbit ??= { enabled: false });
  const set = (prop, value) => { config[prop] = value; onChange(); };
  return [
    field('Luces', select(['studio', 'flat', 'dramatic'], config.lights ?? 'studio', (v) => set('lights', v))),
    field('Fondo', select(['del preset', 'propio'], config.background ? 'propio' : 'del preset', (v) => set('background', v === 'propio' ? ['#1b1035', '#07070f'] : undefined))),
    config.background?.map((color, i) => field(`Color ${i + 1}`, input('color', color, (v) => { config.background[i] = v; onChange(); }))),
    field('Órbita', select(['sí', 'no'], orbit.enabled ? 'sí' : 'no', (v) => { orbit.enabled = v === 'sí'; onChange(); })),
    field('Azimut ±', input('number', orbit.azimuth ?? 180, (v) => { orbit.azimuth = Number(v); onChange(); }, { min: 0, max: 180 })),
  ].flat().filter(Boolean);
}
