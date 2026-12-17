/** Formularios de cada tipo de slide: listas como texto, una línea por elemento */
import { el } from '../ui/dom.js';
import { field, wide, button, input, area, select, jsonArea, fileButton } from './inspector.js';

const ACTIONS = ['scaleIn', 'show', 'hide', 'highlight', 'camera', 'play', 'tweenParam', 'vfx', 'finish'];

export const TEMPLATES = {
  title: { title: 'Nuevo título', subtitle: '' },
  bullets: { title: 'Puntos clave', items: ['Primer punto'] },
  model: { title: 'Modelo', text: '', models: [{ id: '', name: 'hero' }], steps: [] },
  media: { src: 'media/imagen.jpg', caption: '' },
  cards: { title: 'Tarjetas', cards: [{ title: 'Tarjeta', text: 'Texto' }] },
  compare: { title: 'Comparación', items: [{ label: 'A', model: '', finish: 'realistic' }, { label: 'B', model: '', finish: 'toon' }] },
  inspect: { title: 'Inspección', models: [{ id: '' }], modes: ['wireframe', 'normals', 'uv', 'final'] },
  code: { title: 'Código', code: 'void main() {}', highlights: [] },
  diagram: { title: 'Proceso', kind: 'flow', nodes: [{ title: 'Paso 1', text: '' }] },
  data: { title: 'Datos', columns: ['Columna'], rows: [['Valor']] },
  quiz: { question: '¿Pregunta?', options: ['Sí', 'No'], answer: 0 },
};

const lines = (text) => text.split('\n').filter((line) => line.trim());
const parts = (line) => line.split('|').map((p) => p.trim());

// [texto del campo, a texto, desde texto]
const LISTS = {
  items: ['Puntos (uno por línea)', (v) => v.join('\n'), lines],
  modes: ['Vistas (una por línea)', (v) => v.join('\n'), lines],
  options: ['Opciones (una por línea)', (v) => v.join('\n'), lines],
  cards: ['Tarjetas: título | texto | imagen', (v) => v.map((c) => [c.title, c.text, c.image].filter((x) => x !== undefined).join(' | ')).join('\n'),
    (t) => lines(t).map(parts).map(([title, text = '', image]) => ({ title, text, ...(image && { image }) }))],
  nodes: ['Nodos: título | texto', (v) => v.map((n) => `${n.title} | ${n.text ?? ''}`).join('\n'),
    (t) => lines(t).map(parts).map(([title, text = '']) => ({ title, text }))],
  columns: ['Columnas: a | b', (v) => v.join(' | '), (t) => parts(t)],
  rows: ['Filas: a | b', (v) => v.map((r) => r.join(' | ')).join('\n'), (t) => lines(t).map(parts)],
  highlights: ['Resaltar líneas (ej. 1-3)', (v) => v.map((r) => r.join('-')).join('\n'),
    (t) => lines(t).map((l) => l.split('-').map(Number)).filter((r) => r.every((n) => n > 0))],
  compare: ['Elementos: etiqueta | modelo o imagen | acabado', (v) => v.map((i) => [i.label, i.src ?? i.model, i.finish].filter(Boolean).join(' | ')).join('\n'),
    (t) => lines(t).map(parts).map(([label, source = '', finish]) => (source.includes('/') ? { label, src: source } : { label, model: source, ...(finish && { finish }) }))],
};

const FIELDS = {
  title: ['title', 'subtitle'],
  bullets: ['title', 'tag', 'items'],
  model: ['title', 'tag', 'text'],
  media: ['src', 'caption'],
  cards: ['title', 'cards'],
  compare: ['title', 'compare'],
  inspect: ['title', 'tag', 'modes'],
  code: ['title', 'code', 'highlights'],
  diagram: ['title', 'kind', 'nodes'],
  data: ['title', 'columns', 'rows', 'chart'],
  quiz: ['question', 'options', 'answer'],
};

const LABELS = { title: 'Título', subtitle: 'Subtítulo', tag: 'Etiqueta', text: 'Texto', src: 'Archivo', caption: 'Pie', question: 'Pregunta', code: 'Código' };

export function slideFields(slide, { commit, importMedia }) {
  const set = (key, value) => { slide[key] = value; commit(); };
  return FIELDS[slide.type].map((key) => {
    if (key === 'compare') {
      const [label, show, read] = LISTS.compare;
      return wide(label, area(show(slide.items), (v) => set('items', read(v))));
    }
    if (LISTS[key]) {
      const [label, show, read] = LISTS[key];
      return wide(label, area(slide[key] ? show(slide[key]) : '', (v) => set(key, read(v))));
    }
    if (key === 'chart') {
      const value = slide.chart?.labels.map((l, i) => `${l} | ${slide.chart.values[i]}`).join('\n');
      return wide('Gráfica: etiqueta | valor', area(value, (v) => {
        const rows = lines(v).map(parts);
        set('chart', rows.length ? { ...slide.chart, labels: rows.map((r) => r[0]), values: rows.map((r) => Number(r[1]) || 0) } : undefined);
      }));
    }
    if (key === 'kind') return field('Forma', select(['flow', 'timeline'], slide.kind ?? 'flow', (v) => set(key, v)));
    if (key === 'answer') {
      return field('Correcta nº', input('number', slide.answer + 1, (v) => set(key, Math.max(0, Number(v) - 1)), { min: 1 }));
    }
    if (key === 'code' || key === 'text') return wide(LABELS[key], area(slide[key], (v) => set(key, v), key === 'code' ? 8 : 3));
    const control = field(LABELS[key], input('text', slide[key], (v) => set(key, v)));
    if (key !== 'src') return control;
    return el('div', { class: 'item' }, control, fileButton('Importar imagen o video', 'image/*,video/mp4,video/webm', (file) => set('src', importMedia(file))));
  });
}

/** Lista de pasos: acción + parámetros en JSON */
export function stepsEditor(slide, { commit, rerender }) {
  const steps = slide.steps ?? [];
  const change = () => { slide.steps = steps; commit(); rerender(); };
  const target = slide.models?.[0]?.name ?? slide.models?.[0]?.id;
  return [
    ...steps.map((step, i) => {
      const { do: action, ...params } = step;
      return el('div', { class: 'item' },
        el('div', { class: 'row' },
          select(ACTIONS, action, (v) => { steps[i] = { ...step, do: v }; change(); }),
          button('↑', () => { if (i) { steps.splice(i - 1, 2, steps[i], steps[i - 1]); change(); } }, { class: 'icon' }),
          button('✕', () => { steps.splice(i, 1); change(); }, { class: 'icon' }),
        ),
        jsonArea(params, (v) => { steps[i] = { do: action, ...v }; commit(); }),
      );
    }),
    button('+ Paso', () => { steps.push({ do: 'scaleIn', target }); change(); }),
  ];
}
