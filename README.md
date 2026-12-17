# Template de presentaciones 3D

Presentaciones interactivas con **Three.js + Vite** como alternativa a PowerPoint, pensadas para clases, propuestas comerciales y reuniones internas. El contenido son datos (`content/`); el motor es código (`src/`).

![Three.js](https://img.shields.io/badge/Three.js-0.187-black?logo=threedotjs)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Node](https://img.shields.io/badge/Node-20.19%2B%20%7C%2022.12%2B-339933?logo=nodedotjs&logoColor=white)

## Contenido

- [Inicio rápido](#inicio-rápido)
- [Controles](#controles)
- [Crear una presentación](#crear-una-presentación)
- [Studio](#studio)
- [Transiciones y presets](#transiciones-y-presets)
- [Bloques y acciones](#bloques-y-acciones)
- [Acabados y shaders](#acabados-y-shaders)
- [Estructura](#estructura)
- [Publicar](#publicar)
- [Estado y pendientes](#estado-y-pendientes)

## Inicio rápido

Requiere Node 20.19+ o 22.12+.

```bash
npm install
npm run dev       # presentación en /, editor en /studio.html
npm run build     # sitio estático en dist/
npm run preview   # revisar el build
npm run pdf       # presentacion.pdf (requiere Chrome instalado)
```

## Controles

| Acción | Entrada |
| --- | --- |
| Avanzar | `D`, `→`, `↓`, `Espacio`, `PageDown`, scroll abajo, swipe a la izquierda |
| Retroceder | `A`, `←`, `↑`, `PageUp`, scroll arriba, swipe a la derecha |
| Saltar de sección | Menú inferior |
| Vista de presentador | `N` (permite la ventana emergente) |
| Enlace directo | `#3.2` = slide 3, paso 2 |

## Crear una presentación

1. Crea un repositorio a partir de este template.
2. Cambia la marca en `content/theme.json`.
3. Importa y ajusta tus modelos en [Studio](#studio).
4. Edita los slides en Studio o en `content/deck.json`.

```json
{
  "finish": "realistic",
  "transition": "motion",
  "slides": [
    { "type": "title", "section": "Inicio", "title": "Mi clase" },
    {
      "type": "model", "section": "Modelo", "title": "El personaje",
      "models": [{ "id": "dragon", "name": "hero" }],
      "steps": [
        { "do": "scaleIn", "target": "hero" },
        { "do": "play", "target": "hero", "clip": "Idle" }
      ]
    }
  ]
}
```

| Archivo | Contenido |
| --- | --- |
| `content/deck.json` | Slides, pasos, cámara por slide, acabado y transiciones |
| `content/theme.json` | Preset, marca y logo; `font` y `colors` opcionales para ajustar el preset |
| `content/assets.json` | Modelos (`url`, `transform`) y texturas (`url`, `data`) |
| `content/materials.json` | Claves = nombre de nodo o de material del GLB: `slot`, `color`, `maps`, `matcap`, `params`, `uniforms`, `vfx` |
| `content/stages.json` | Cámara, órbita, luces (`studio`, `flat`, `dramatic`), fondo y `environment` (HDR) |
| `content/shaders/` | GLSL por acabado y VFX |
| `public/` | GLB, texturas, imágenes y video |

Las rutas son relativas a `public/`. Usa `"data": true` en texturas que no son color (normales, roughness).

## Studio

Con `npm run dev`, abre `/studio.html`. La vista previa usa la proporción 16:9 (1280×720).

- **Recorrer:** slider de slide y slider de paso.
- **Slides:** mover, duplicar, eliminar, crear y editar contenido, pasos, transición y notas.
- **Cámara por slide:** ángulo, altura, distancia, posición, punto de mira y FOV.
- **Modelos:** importar GLB (admite Draco), mover, rotar o escalar con gizmo.
- **Materiales:** slot, color, mapas, VFX y uniforms por malla.
- **Global:** preset, marca, transición y acabado.
- **Guardar en el proyecto** escribe en `content/` y `public/`.

En el sitio publicado no puede escribir en el proyecto: solo descarga los JSON, y los GLB, texturas y media se copian a mano en `public/`.

> El build incluye `studio.html`. Si no quieres publicarlo, quita `studio` de `rollupOptions.input` en `vite.config.js`.

## Transiciones y presets

`transition` en la raíz de `deck.json` es la global; cada slide puede usar otra.

| Transición | Efecto |
| --- | --- |
| `vertical` | Desplazamiento tipo scroll |
| `horizontal` | Desplazamiento lateral |
| `spin` | Giro |
| `zoom` | Zoom out |
| `motion` | Objetos salen y entran escalando con rebote y desfase aleatorio (`transitionSpread`, máximo 2 s) |
| `fade`, `wipe`, `none` | Fundido, barrido o corte |

| Preset (`theme.json`) | Estilo |
| --- | --- |
| `neon` | Oscuro con acento luminoso |
| `revista` | Editorial en Times New Roman |
| `tactico` | Inspirado en shooters tácticos: esquinas cortadas, Oswald |
| `indie` | Inspirado en juegos indie narrativos: cálido, bordes gruesos, Baloo 2 |

`tactico` e `indie` son estilos propios: no incluyen logos ni assets de ningún juego.

## Bloques y acciones

| Bloque | Uso | Campos obligatorios |
| --- | --- | --- |
| `title` | Portada | `title` |
| `bullets` | Texto progresivo | `title`, `items` |
| `model` | Modelo con pasos | `title`, `models` |
| `media` | Imagen o video | `src` |
| `cards` | Tarjetas | `cards` |
| `compare` | Modelos o imágenes lado a lado | `items` |
| `inspect` | Wireframe, normales, UV y mapas | `title`, `models` |
| `code` | Código con líneas resaltadas | `code` |
| `diagram` | Flujo o línea de tiempo | `nodes` |
| `data` | Barras y tabla | `title` |
| `quiz` | Pregunta con revelado | `question`, `options`, `answer` |

**Acciones:** `show`, `hide`, `scaleIn`, `highlight`, `tweenParam`, `vfx`, `finish`, `play`, `camera`.

**Opciones por slide:** `section`, `stage`, `finish`, `notes`, `transition`, `bloom: { strength, radius, threshold }`.

Un archivo nuevo en `src/blocks/`, `src/actions/` o `src/materials/finishes/` se registra solo con `defineBlock`, `defineAction` o `defineFinish`.

## Acabados y shaders

| Slot | `realistic` | `toon` | `handpainted` |
| --- | --- | --- | --- |
| `unlit`, `lit`, `matcap` | Material estándar de Three.js | GLSL propio | GLSL propio |
| `c1`, `c2`, `c3` | GLSL propio | GLSL propio | GLSL propio |

- Los GLSL están en `content/shaders/<acabado>/<slot>.frag`; un `.vert` con el mismo nombre es opcional.
- Uniforms disponibles: `uMap`, `uColor`, `uTime`, más los definidos en `materials.json`.
- Conserva `// @vfx-fragment` (y `// @vfx-vertex` en vertex): ahí se insertan `vfx1`–`vfx3`.
- Con `bloom`, el tone mapping se aplica a toda la imagen, incluidos los shaders custom.

> Los shaders propios son *placeholders*: se ven en blanco. Los VFX no tienen efecto todavía.

## Estructura

```text
├─ index.html · studio.html
├─ content/     contenido por presentación
├─ public/      modelos, texturas, media, decodificador Draco
├─ plugins/     guardado desde Studio (solo dev)
├─ scripts/     exportación a PDF
└─ src/
   ├─ core/       app, assets, deck, navegación, registro
   ├─ stage/      cámara, luces, fondo, modelos, animación
   ├─ materials/  acabados, VFX, uniforms
   ├─ actions/ · blocks/ · ui/ · fx/
   └─ studio/     editor
```

## Publicar

`npm run build` genera `dist/`, con rutas relativas. En Vercel: importa el repositorio y elige el preset **Vite**.

## Estado y pendientes

**Contenido por definir**

- [ ] Shaders `toon` y `handpainted` (6 slots cada uno)
- [ ] Shaders `c1`–`c3` de `realistic`
- [ ] Efectos `vfx1`–`vfx3`
- [ ] Tema y logo de marca (hoy es genérico)

**Validación**

- [ ] Probar con modelos y texturas de producción
- [ ] Revisar las transiciones en el equipo y proyector reales
- [ ] Probar la importación de GLB real en el nuevo Studio
- [ ] Probar el rendimiento en un portátil modesto
- [ ] Probar la descarga de JSON de Studio en el sitio publicado
- [ ] Pruebas automatizadas

**Funcionalidad**

- [ ] Encuadre 3D en pantallas verticales
- [ ] Texturas KTX2
- [ ] Resaltado de sintaxis en `code`
- [ ] Deshacer en Studio

**Publicación**

- [ ] Subir a GitHub y marcarlo como *template repository*
- [ ] Primer despliegue en Vercel
- [ ] Elegir licencia
