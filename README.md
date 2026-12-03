# VisualManual

Manual de diseño de la flota de Alexendros. Sitio estático multipágina (Empieza, Fundamentos, Componentes, Uso). Abre `index.html` desde disco o visita [VisualManual](https://visualmanual.alexendros.dev/).

## Consumo

Enlaza las hojas inmunes de una versión (la URL de una versión no cambia; un renombre de token o de clase sube de versión):

```html
<link rel="stylesheet" href="https://visualmanual.alexendros.dev/v1.0.0/tokens.css" integrity="sha384-+3Z31O6TBfYAesUuHcztS+N2ooWGOWIput3tV3NXTs8SI8HNrQ+SbcQFTZQ1i7Ly" crossorigin="anonymous">
<link rel="stylesheet" href="https://visualmanual.alexendros.dev/v1.0.0/components.css" integrity="sha384-N9OJFZ+E0SCo9EvYMDvL39GkbO02VHgqSjvdC4i4dFCsYOn/MdBmHqcvKmn2jcrW" crossorigin="anonymous">
```

O copia `v1.0.0/tokens.css`, `v1.0.0/components.css` y `v1.0.0/fonts/` con su licencia (Geist y Geist Mono: SIL OFL en `fonts/OFL.txt`; el resto del repositorio: MIT). `starter.html` muestra la base de página optativa con `body.ds-starter`.

Las versiones publicadas viven en `/vX.Y.Z/` (inmutable). La actual es `v1.0.0`; las versiones previas siguen inmutables.

## Estrategia de versión

La raíz del sitio (`/`) redirige siempre a la última versión publicada. En producción, enlaza exclusivamente a `/vX.Y.Z/` para garantizar inmutabilidad. No enlaces a `tokens.css` o `components.css` en la raíz: pueden cambiar sin previo aviso.

### `starter.html` en la verificación

`make check` valida `starter.html` como cualquier otra página. A partir de la próxima versión, los cambios en `starter.html` se tratarán como aviso (no bloqueante) durante un ciclo, y se volverán bloqueantes en la versión siguiente.

### Contraste de tarjeta contra lienzo

El contraste de `--ds-card` contra `--ds-background` es requisito (≥3:1 en ambos temas). Actualmente queda por debajo (1.04:1 claro, 1.12:1 oscuro) y se corregirá en la próxima versión.

## Estructura del repositorio

```
sitio.json              # páginas, secciones y datos de security.txt
piezas.json             # fichas, familias, estados y clases
VERSION                 # versión de la biblioteca
content/manifest.json   # exportación de navegación y catálogo
DESIGN.md               # reglas de diseño y principios citables
tokens.css              # valores de origen y reglas de tema generadas
components.css          # biblioteca de componentes
docs.css, catalog.js   # estilos e interacciones de la guía
icons.svg               # fuente de los símbolos embebidos
scripts/                # generación y verificaciones
vX.Y.Z/                 # hojas, fuentes, plantilla y SRI de cada versión
CHANGELOG.md            # fuente de la sección Cambios
```

| Fuente | Salida |
| --- | --- |
| `tokens.css` y `scripts/token-roles.mjs` | Temas, reserva sRGB, tabla e índice de tokens, `tokens.json` y snippet de Tailwind |
| `piezas.json` y `components.css` | Mapa, metadatos y tokens de cada ficha, cifras de portada |
| `sitio.json`, `piezas.json` e `icons.svg` | Menú, enlaces entre fichas, manifiesto y símbolos embebidos |
| `VERSION` y `CHANGELOG.md` | Cambios, insignia, pie, sitemap, robots, 404 y security.txt |

Los tokens de cada pieza se derivan de `components.css`. Una clase raíz `.ds-*` nueva exige una entrada en `piezas.json`.

## Verificación

Usa Node 24, la serie declarada en `.nvmrc`, y ejecuta las comprobaciones de CI.

```sh
npm ci
make check
npx playwright install --with-deps chromium
make check-browser
```

`make check` valida el HTML, el hash CSP (también en `starter.html`), la paridad con la paleta de DESIGN.md, los selectores públicos, el espaciado y la cobertura de pares de color en ambos temas. También exige la ficha de cada pieza, la tabla de tokens, el botón de copiar, `tokens.json`, las descargas en local y el título de cada diálogo. Los mínimos son 4,5:1 para texto y 3:1 para bordes de control y foco. El contraste de tarjeta contra lienzo se informa por separado.

`make check` verifica las salidas generadas en modo lectura. `make build` las actualiza a partir de sus fuentes. Para preparar una nueva versión de la biblioteca, actualiza `VERSION` y ejecuta `make release-assets`. El comando crea una copia nueva y rechaza los directorios ya existentes.

Edita los valores de origen al principio de `tokens.css` y ejecuta `make tokens` para actualizar las reglas de tema del sistema y la reserva sRGB, incluidas sus transparencias. La página y el CI comparten la conversión y el umbral en `color.js`.

| Entorno | Comprobación |
| --- | --- |
| Chromium 149.0.7827.55 por HTTP local | CSP de Vercel, claro y oscuro, axe, teclado, foco, colores forzados y movimiento reducido |
| Chromium 149.0.7827.55 desde disco | Catálogo, diálogo y página consumidora. Tema del sistema con JavaScript desactivado |
| Orca 51.2 y Chromium 149.0.7827.55 | Al enfocar se anunció «Brillo», el rol y el valor inicial. Flecha derecha cambió de 60 a 61 y produjo un único «61» en la salida de voz. |
| WebKitGTK 2.54.3 desde disco | En una ventana GTK4 con WebView se comprobaron tema oscuro, muestra de color, diálogo, retorno de foco del aviso y etiqueta del deslizador. |

`node scripts/font-check.mjs` mide el desplazamiento de diseño y las transferencias de fuentes al abrir y recargar la guía en un servidor local. Admite como argumento otra copia del sitio para comparar revisiones.

La adopción de las hojas por las apps de la flota es el siguiente hito (véase `ROADMAP.md`). Las decisiones de diseño y producto se mantienen en `DESIGN.md` y `PRODUCT.md`.
