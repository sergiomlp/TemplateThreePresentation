const SLOTS = ['unlit', 'lit', 'matcap', 'c1', 'c2', 'c3'];

/** `preview` es la URL temporal de un archivo recién importado: no se guarda */
export function serialize({ deck, theme, assets, materials, stages }) {
  const text = (data) => JSON.stringify(data, (key, value) => (key === 'preview' ? undefined : value), 2) + '\n';
  return {
    'content/deck.json': text(deck),
    'content/theme.json': text(theme),
    'content/assets.json': text(assets),
    'content/materials.json': text(materials),
    'content/stages.json': text(stages),
  };
}

export function validate({ assets, materials, stages }) {
  const errors = [];
  for (const [id, m] of Object.entries(assets.models)) if (!m.url && !m.primitive) errors.push(`Modelo ${id}: falta url`);
  for (const [id, m] of Object.entries(materials)) {
    if (m.slot && !SLOTS.includes(m.slot)) errors.push(`Material ${id}: slot "${m.slot}" no existe`);
    for (const texture of [...Object.values(m.maps ?? {}), m.matcap].filter(Boolean)) {
      if (!assets.textures[texture]) errors.push(`Material ${id}: textura "${texture}" sin registrar`);
    }
  }
  if (!materials.default) errors.push('Falta el material "default"');
  for (const [id, s] of Object.entries(stages)) if (!s.camera) errors.push(`Stage ${id}: falta camera`);
  return errors;
}

async function post(query, body) {
  const response = await fetch(`/__save${query}`, { method: 'POST', headers: { 'x-studio': '1' }, body });
  if (!response.ok) throw new Error(await response.text());
}

/** Escribe en el proyecto (solo con `npm run dev`). `files` = Map<ruta, File> */
export async function saveContent(content, files) {
  for (const [path, file] of files) await post(`?file=${encodeURIComponent(path)}`, file);
  files.clear();
  await post('', JSON.stringify(serialize(content)));
}

export function downloadJSON(content) {
  for (const [path, text] of Object.entries(serialize(content))) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    link.download = path.split('/').pop();
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
}
