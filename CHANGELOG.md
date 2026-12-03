# Cambios

## 1.0.1 · 3 dic 2026

La tarjeta se distingue por su borde: `.ds-card` usa `--ds-border` (≥3:1 contra el lienzo en ambos temas) en lugar del filete sutil `--ds-separator`. El fondo sigue siendo suave.

- Corregidos los ejemplos de los principios: «Un principal» muestra dos primarios reales y «La palabra va con el color» ya no repite el mismo código en «Así» y «Así no».
- Unificada la estrategia de versión: tarjeta, `starter.html` y redirecciones viven en una sola sección canónica. La raíz redirige `/tokens.css` y `/components.css` a la versión inmutable con 302/307 y revalidación obligatoria.
- El script de tema valida `light`, `dark` y `system`, tolera la falta de `matchMedia` y deja un fallback claro sin JavaScript. El consejo de SRI pasa a recalcular el hash de la copia propia, no a quitar `integrity`.
- `LICENSE.md` se elimina para que GitHub detecte MIT desde el único `LICENSE`.

Etiqueta: https://github.com/Alexendros/visualmanual/releases/tag/v1.0.1

## 1.0.0 · 3 dic 2026

Contrato público estable (ruptura controlada): retirados los alias obsoletos `.ds-vh` (`.ds-sr-only`), `.ds-check` (`.ds-checkbox`), `.ds-spin` (`.ds-spinner`), `.ds-table .time` (`.ds-table__time`) y `.ds-dialog.ds-sheet` (`.ds-dialog--sheet`). Todos los selectores de `components.css` usan prefijo `ds-` y BEM estricto.

## 0.5.0 · 3 dic 2026

Familias canónicas (7): `actions`, `inputs`, `feedback`, `data-display`, `navigation`, `overlays`, `utilities` en inglés en `content/manifest.json` y `piezas.json`.
`ds-scroll` pasa a `utilities` y se declara en `table` mediante `compose: ["scroll"]`.
`check-catalog.mjs` usa `manifest.piezas.length` en lugar del número mágico 12.

## 0.4.0 · 2 dic 2026

Alias retrocompatibles (cero rupturas): `.ds-sr-only` (`.ds-vh`), `.ds-checkbox` (`.ds-check`), `.ds-spinner` (`.ds-spin`), `.ds-dialog--sheet` (`.ds-dialog.ds-sheet`), `.ds-table__time` (`.ds-table .time`).
Estados con prefijo: `.ds-is-hover`, `.ds-is-focus`, `.ds-is-settling`.
`body.ds-starter` movido de `components.css` a un `<style>` en `starter.html`.
`content/manifest.json` y `piezas.json` con arrays `aliases` y `until: "1.0.0"` para las clases en desuso.

## 0.3.0 · 2 dic 2026

Orden de la guía: una fuente por dato.

- Escala de tipografía y espacio restaurada y corregido el violeta en el tema oscuro del sistema.
- Cabecera y anclas adaptadas a su altura real. Paginación, pestañas, interruptor y estados de formulario ajustados.
- Bordes estructurales más suaves, tabla de tokens simplificada, plantilla con base optativa y página 404 con navegación y tema.

- Grupos de tokens por rol: Tipografía, Control, Movimiento, Elevación, Tinta. Los fondos suaves pasan a Estados y el foco queda en un solo grupo.
- Mapa de piezas con familias, y fichas ordenadas por familia. El estado y los tokens de cada ficha salen de `piezas.json` y de `components.css`.
- Navegación y enlaces Anterior/Siguiente generados. Se completa la cadena en Término del glosario, Menú y Progreso.
- Cambios, pie, `sitemap.xml`, `robots.txt`, `404.html` y `security.txt` salen de `VERSION` y `CHANGELOG.md`.

## 0.2.0 · 1 dic 2026

Guía viva sobre v0.2.0. Las apps de la flota aún no consumen las hojas.

- Iconos `.ds-icon`, lente de previsualización y fichas con tokens y «Por qué».
- Tabla de tokens con hex, ratio y relación horneados.
- Controles nativos por pieza y vista claro|oscuro en la muestra.

La URL `/v0.1.0/` sigue inmutable.

## 0.1.0 · 30 nov 2026

Primera versión publicada. Las apps de la flota aún no consumen las hojas.

La URL de una versión no cambia. Un renombre de token o de clase sube de versión.

- Hojas versionadas, con integrity, plantilla y botón de copiar.
- Ficha común por pieza, mapa de tokens y pantalla de ingesta.

Etiqueta: https://github.com/Alexendros/visualmanual/releases/tag/v0.1.0
