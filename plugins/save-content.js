import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const JSON_FILES = /^content\/(deck|theme|assets|materials|stages)\.json$/;
const BINARY_FILES = /^public\/(models|textures|media)\/[\w\- .]+\.(glb|png|jpe?g|webp|mp4|webm)$/i;

const read = async (req) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks);
};

/** Solo en `npm run dev`: permite que Studio escriba en el proyecto */
export default function saveContent() {
  let savedAt = 0;
  return {
    name: 'save-content',
    apply: 'serve',
    // Guardar desde Studio no debe recargar la página y perder la selección
    handleHotUpdate: ({ file }) => (file.endsWith('.json') && Date.now() - savedAt < 1500 ? [] : undefined),
    configureServer(server) {
      server.middlewares.use('/__save', async (req, res) => {
        const write = async (path, data) => {
          const target = resolve(server.config.root, path);
          await mkdir(dirname(target), { recursive: true });
          await writeFile(target, data);
        };
        try {
          // La cabecera propia impide que otra web escriba en tu proyecto
          if (req.method !== 'POST' || req.headers['x-studio'] !== '1') throw new Error('Petición no permitida');
          const file = new URL(req.url, 'http://x').searchParams.get('file');
          const body = await read(req);
          if (file) {
            if (!BINARY_FILES.test(file)) throw new Error(`Ruta no permitida: ${file}`);
            await write(file, body);
          } else {
            // Los JSON van juntos: Vite recarga la página al primer cambio
            const entries = Object.entries(JSON.parse(body));
            const invalid = entries.find(([path]) => !JSON_FILES.test(path));
            if (invalid) throw new Error(`Ruta no permitida: ${invalid[0]}`);
            savedAt = Date.now();
            await Promise.all(entries.map(([path, text]) => write(path, text)));
          }
          res.end('ok');
        } catch (error) {
          res.statusCode = 400;
          res.end(error.message);
        }
      });
    },
  };
}
