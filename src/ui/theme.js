export const PRESETS = ['neon', 'revista', 'tactico', 'indie'];

let applied = [];

/** El preset define el estilo; colors y font de theme.json lo ajustan */
export function applyTheme({ preset = 'neon', brand, logo, font, colors = {} }) {
  const root = document.documentElement;
  root.dataset.preset = preset;

  applied.forEach((name) => root.style.removeProperty(name));
  applied = Object.keys(colors).map((key) => `--${key}`);
  Object.entries(colors).forEach(([key, value]) => root.style.setProperty(`--${key}`, value));
  if (font) {
    root.style.setProperty('--font', font);
    applied.push('--font');
  }
  if (brand) document.title = brand;

  const header = document.querySelector('.brand') ?? document.body.appendChild(Object.assign(document.createElement('header'), { className: 'brand' }));
  header.replaceChildren();
  if (logo) header.append(Object.assign(new Image(), { src: import.meta.env.BASE_URL + logo, alt: '' }));
  header.append(brand ?? '');
}
