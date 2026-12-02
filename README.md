# VisualManual

Manual de diseño de la flota de Alexendros. Sitio estático multipágina (Empieza, Fundamentos, Componentes, Uso). Abre `index.html` desde disco o visita [VisualManual](https://visualmanual.alexendros.dev/).

## Consumo

Enlaza las hojas inmunes de una versión (la URL de una versión no cambia; un renombre de token o de clase sube de versión):

```html
<link rel="stylesheet" href="https://visualmanual.alexendros.dev/v1.0.0/tokens.css" integrity="sha384-+3Z31O6TBfYAesUuHcztS+N2ooWGOWIput3tV3NXTs8SI8HNrQ+SbcQFTZQ1i7Ly" crossorigin="anonymous">
<link rel="stylesheet" href="https://visualmanual.alexendros.dev/v1.0.0/components.css" integrity="sha384-0d1Dnvbrk3HAfRSpcTXI23szOv2hLwMB5gkmGIO+UOZB4SoOxi1jqK7z3HkCMNL1" crossorigin="anonymous">
```

O copia `v1.0.0/tokens.css`, `v1.0.0/components.css` y `v1.0.0/fonts/` con su licencia (Geist y Geist Mono: SIL OFL en `fonts/OFL.txt`; el resto del repositorio: MIT). `starter.html` muestra la base de página optativa con `body.ds-starter`.

Las versiones publicadas viven en `/vX.Y.Z/` (inmutable). La actual es `v1.0.0`; las versiones previas siguen inmutables.

## Estructura del repositorio

```
content/manifest.json   # fuente única: piezas, familias, estados, desde/hasta, nav
DESIGN.md               # principios p1..pn con anclas citables
tokens.css              # primitivos y semánticos --ds-* (claro/oscuro; alias con var())
components.css          # librería, 1 sección por ficha, orden = mapa de piezas
docs.css                # chrome de documentación (lente, búsqueda), --vm-*
catalog.js              # script de tema y búsqueda de la documentación
pages/                  # plantillas (futuro)
scripts/                # build, contrast, check-*, release
dist/vX.Y.Z/            # inmutable: tokens.css, components.css, tokens.json, SRI
CHANGELOG.md            # fuente única; la página Cambios se renderiza desde aquí
```

Cada dato vive en un solo sitio. Lo demás se genera, y `make check` falla si algo generado difiere de su fuente.

| Fuente | Genera | Script |
| --- | --- | --- |
| `tokens.css` (valores) | Reglas de tema del sistema, reserva sRGB | `scripts/tokens.mjs` |
| `tokens.css` y `scripts/token-roles.mjs` (grupo y papel) | Tabla y filtro de tokens, índice de búsqueda, `tokens.json`, snippet de Tailwind | `scripts/render-tokens.mjs`, `scripts/tokens-json.mjs` |
| `piezas.json` y `components.css` | Mapa de piezas, estado, familia y tokens de cada ficha, cifras de la portada | `scripts/render-piezas.mjs` |
| `content/manifest.json` | Navegación lateral (única, generada) | `scripts/build.mjs` |
| `VERSION` y `CHANGELOG.md` | Sección Cambios, insignia de versión, pie, `theme-color`, `sitemap.xml`, `robots.txt`, `404.html`, `.well-known/security.txt` | `scripts/render-publicacion.mjs` |

Los tokens que usa cada pieza se derivan de `components.css`, no se escriben a mano. Una clase `.ds-*` nueva exige entrada en `piezas.json` y en `content/manifest.json`.

## Verificación

Con Node 22.22 o posterior de la serie 22, instala las herramientas de desarrollo y ejecuta las dos comprobaciones de CI.

```sh
npm ci
make check
npx playwright install --with-deps chromium
make check-browser
```

`make check` valida el HTML, el hash CSP (también en `starter.html`), la paridad con la paleta de DESIGN.md, los selectores públicos, el espaciado y la cobertura de pares de color en ambos temas. También exige la ficha de cada pieza, la tabla de tokens, el botón de copiar, `tokens.json`, las descargas en local y el título de cada diálogo. Los mínimos son 4,5:1 para texto y 3:1 para bordes de control y foco. El contraste de tarjeta contra lienzo se informa por separado.

`make assets` regenera la tabla de tokens, `tokens.json`, el snippet de Tailwind y la copia inmutable en `v<versión>/`.

Edita los valores de origen al principio de `tokens.css` y ejecuta `make tokens` para actualizar las reglas de tema del sistema y la reserva sRGB, incluidas sus transparencias. La página y el CI comparten la conversión y el umbral en `color.js`.

| Entorno | Comprobación |
| --- | --- |
| Chromium 149.0.7827.55 por HTTP local | CSP de Vercel, claro y oscuro, axe, teclado, foco, colores forzados y movimiento reducido |
| Chromium 149.0.7827.55 desde disco | Catálogo, diálogo y página consumidora. Tema del sistema con JavaScript desactivado |
| Orca 51.2 y Chromium 149.0.7827.55 | Al enfocar se anunció «Brillo», el rol y el valor inicial. Flecha derecha cambió de 60 a 61 y produjo un único «61» en la salida de voz. |
| WebKitGTK 2.54.3 desde disco | En una ventana GTK4 con WebView se comprobaron tema oscuro, muestra de color, diálogo, retorno de foco del aviso y etiqueta del deslizador. |

`node scripts/font-check.mjs` mide el desplazamiento de diseño y las transferencias de fuentes al abrir y recargar la guía en un servidor local. Admite como argumento otra copia del sitio para comparar revisiones.

Las apps de la flota aún no consumen las hojas; esa adopción es el siguiente hito (véase `ROADMAP.md`). iLutex, Zedazo, loghub y machineroom aún no consumen las hojas. Las decisiones de diseño y producto se mantienen en `DESIGN.md` y `PRODUCT.md`.
