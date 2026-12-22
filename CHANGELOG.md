# Cambios

## 3.0.0 · 22 dic 2026

Versión mayor. El aspecto pasa del blanco y negro al ámbar con tinta, por decisión del titular. Los nombres de los tokens y las clases de la 2.3.0 se conservan; cambian sus valores.

- Rompe el aspecto: los neutros ganan un punto cálido, la acción principal es tinta en claro y ámbar en oscuro, el canto pasa de 8 px a recto (`--ds-radius` y `--ds-radius-sm` valen 0) y la ficha pierde la sombra.
- Rompe la instalación de fuentes: `fonts/Archivo-Variable.woff2` sustituye a `fonts/Geist-Variable.woff2`. Quien precargue la fuente tiene que cambiar la ruta. Geist Mono sigue.
- Tokens nuevos de marca: `--ds-brand`, `--ds-brand-raised`, `--ds-brand-foreground`, `--ds-brand-muted` y `--ds-brand-line`, medidos en claro y oscuro.
- Tokens nuevos de tipografía: `--ds-text-4xl`, `--ds-text-5xl`, `--ds-text-display`, `--ds-leading-display`, pesos 700 y 800, dos anchos de letra y dos espaciados de titular. `--ds-rule-width` fija la regla de 3 px.
- Fichas nuevas en beta: Opción (`.ds-option`), Banda (`.ds-band`), Oferta (`.ds-offer`, `.ds-price`, `.ds-checklist`), Pasos (`.ds-steps`), Marco de página (`.ds-header`, `.ds-nav`, `.ds-footer`) y Enlace y resalte (`.ds-link`, `.ds-mark`).
- Variantes nuevas: `.ds-card--open`, `.ds-card--link`, `.ds-details--flat`, `.ds-badge--brand` y el botón de alternar con `aria-pressed="true"`.
- Efectos y transiciones registrados en DESIGN.md: marcador, regla, paso, despliegue y capa. Una sola curva, dos duraciones, nada al cargar ni al desplazarse, y todo parado con movimiento reducido.
- La selección de texto es ámbar con tinta. `--ds-shadow` queda solo para diálogos, popovers y avisos breves.
- El tono de aviso se acerca al naranja para no confundirse con la marca.

## 2.3.0 · 19 dic 2026

Versión menor. Nace de la ruta formativa de alexendros.dev (`/aprende`).

- Ficha nueva en beta: Anterior y siguiente (`.ds-prevnext`), dos enlaces con título para recorrer una serie ordenada (lecciones, pasos, capítulos). El enlace siguiente va a la derecha, la diana mide al menos 44 px y `rel="prev"`/`rel="next"` marcan el sentido.
- Guía: las tablas desplazables de móvil conservan un ancho mínimo y sus cabeceras ya no se parten letra a letra.

## 2.2.0 · 19 dic 2026

Versión menor. Piezas y patrones que vienen de la ruta formativa de alexendros.dev (`/aprende`) y la firma «instrumento de medida» de la guía.

- Fichas nuevas en beta: Carrusel (`.ds-carousel`, carril de tarjetas con ajuste, sin autoplay; cada elemento es contenedor posicionado) e Índice de la página (`.ds-section-nav` y `--index`, fijo bajo la cabecera, con `aria-current="location"`).
- Contratos nuevos en fichas existentes, en madurez experimental: `.ds-term` (término definido) en Popover; `.ds-code-block`, `pre.ds-code--scroll` y `.ds-annotated` (código anotado) en Código y tecla; `.ds-stats` (cifras) y `.ds-card--fluid` en Ficha.
- Patrones nuevos en «Contenido formativo»: comprobar lo aprendido, recomendar una opción, filtrar una tabla, consultar un glosario y leer una lección.
- `.ds-details` imprime el contenido plegado. La ficha de Utilidades explica por qué un `.ds-sr-only` dentro de un contenedor desplazable necesita un antecesor posicionado, y la de Ficha da la receta de tablas en móvil.
- Adopciones: se registra el portal de alexendros.dev (v2.0.1) en `button`, `card`, `badge`, `input` y `textarea`.
- Nueva pieza experimental `.ds-meter` en Progreso y espera: el elemento `meter` nativo con la pista del progreso, relleno en tinta y aviso o peligro solo cuando `low`, `high` y `optimum` lo declaran.
- El barrido del progreso indeterminado (1400 ms) queda registrado como segunda excepción de movimiento junto al spinner.
- La guía adopta la firma «instrumento de medida»: banco de pruebas en la portada con cotas leídas del CSS calculado, conmutador «Cotas» en cada muestra y regla de contraste viva en Accesibilidad.
- Al abrir una página con ancla el salto es inmediato; el desplazamiento suave queda para los saltos dentro de la página.
- Los títulos fijos dejan ver la retícula en reposo y solo toman fondo y filete al quedar pegados; el riel marca la sección actual con una regla de 2 px que se desliza.
- Matriz de uso con columna fija y tabla de tokens sin desborde; ámbito y conjunto con borde de 3:1; kicker y títulos dentro de la regla de tracking.
- Patrones numera sus recetas y monta los formularios de ejemplo sobre panel. Los selectores de la cabecera dicen «Sin acento» y «Sin lente».

## 2.1.0 · 11 dic 2026

Versión menor.

- La cabecera del manual pasa a una sola banda en escritorio: marca, navegación primaria de las cinco páginas y acciones a la derecha; en móvil colapsa en un único menú dentro de la cabecera, sin mover el contenido. Las etiquetas de navegación usan versales con tracking.
- Escala de tamaños simétrica en el campo: `--sm` y `--lg` en input, textarea y select, con el mismo radio, borde y tinta. El botón icono es cuadrado en 32, 36 y 44 px.
- `.ds-button--accent` es el único consumidor firma del acento, con la regla «un acento por vista, nunca dos» y pares de contraste verificados.
- `--ds-tracking-label` registra el tracking de las etiquetas de navegación y la voz de datos (mono y cifras tabulares) queda documentada.
- El adaptador de Tailwind expone espaciado, tamaño e interlineado de texto, pesos, alturas de control, sombra, duraciones, curva y tracking.
- `tokens.index.json` añade `sourcePath` a los tokens opcionales para resolver el acento desde la base, el resolver y el índice.
- `DESIGN.md` gana el Manifiesto y las reglas firmadas del borde visible, el foco y el lenguaje de movimiento; la guía las refleja con ejemplos y contraejemplos.
- Cada ficha con conducta declara que la receta es del consumidor y enlaza la implementación de referencia. La biblioteca y el paquete siguen siendo CSS, sin JS de conducta.

## 2.0.2 · 11 dic 2026

Versión parche.

- Diálogo, popover, aviso neutro, desplegable y vacío usan el token de borde; el filete queda para los separadores de región y el bloque de código.
- El esqueleto de carga se pinta con el token de borde y deja de confundirse con el lienzo en claro.
- El anillo de foco de 2 px cubre tabs, desplegables y enlaces de migas y paginación, también con `.is-focus`, y los enlaces dentro de tarjeta, aviso, desplegable y toast; en contraste forzado el anillo usa `Highlight`. La selección de texto entra en la biblioteca.
- El cambio de tema cruza en 250 ms toda superficie con fondo, tinta o borde; el pulsado del botón y el pomo del interruptor se mueven en 150 ms. El pomo queda centrado a 2 px por lado.
- El deslizador deja de recortar el anillo de foco.
- El cuerpo de la plantilla usa cifras tabulares. `--ds-text-xs` queda registrado como reservado, sin uso en componentes.
- La casilla parcial y el progreso indeterminado tienen muestra viva; migas usa un único marcado en vista previa, código y contrato; `.ds-table__time`, `.ds-dot--info` y el estado puntero del botón quedan documentados.
- `vercel.json` fija `Cache-Control` una sola vez por ruta y la verificación de producción comprueba versión inmutable, redirección y raíz con revalidación.

## 2.0.1 · 7 dic 2026

- Madurez técnica, política de compatibilidad y adopciones registradas por contrato.
- Documentación y catálogo de patrones sincronizados con la edición, los selectores y los roles de token.
- Verificación de integridad del paquete 2.0.0 y de la entrega del siguiente paquete en producción.

## 2.0.0 · 6 dic 2026

- Exportación DTCG tipada con rutas semánticas, resolución de tema y acento e índice de tokens y componentes.
- Formatos de copia compatibles con el tipo, la unidad y el tema de cada token.
- Métricas separadas para referencias directas, compuestas y heredadas.

## 1.0.3 · 6 dic 2026

- Reparada la preparación y publicación de paquetes versionados.
- La plantilla se distribuye con selector de tema, sprite, recursos y licencias para uso independiente.
- La paridad de archivos y la integridad de las versiones anteriores son bloqueantes.

## 1.0.2 · 4 dic 2026

La guía y el consumo quedan alineados: el script de tema no fuerza claro cuando `localStorage` falla, el snippet se divide en script y enlaces, y la densidad documenta la sombra y la tabla compacta.

- El `catch` del script de tema intenta `matchMedia` y solo cae a claro si tampoco hay sistema. Un usuario oscuro en modo privado ya no recibe claro.
- El snippet de consumo separa el script de los `<link>`, cada bloque tiene su botón de copiar y el script de consumo deja de escribir `data-theme-choice`, que solo usa el conmutador interno de la guía.
- Corregida la frase de «Así no» en «La palabra va con el color»: el lector sí oye la palabra por `sr-only`; lo que falta es la etiqueta visible.
- Cada «Ver código y token» muestra el valor del token, no solo el componente. «Una densidad» documenta `--ds-shadow`, los escalones de 32 y 44 px y la excepción de tabla compacta con `.ds-table--compact`.
- La portada añade la cláusula de tarjeta sin borde y la paginación distingue el salto de sección del salto de página; el destino entre páginas usa el nombre de la página.
- El riel descuenta la altura real del pie, se mantiene bajo la cabecera al final del documento y conserva visible el resumen del menú móvil. El sprite SVG sale del flujo y elimina el desfase de 24 px de la cabecera.
- Impresión sin desborde horizontal: la ficha pasa a bloque, las rejillas a una columna y las tablas a ancho fijo; las URLs impresas rompen línea.
- Las redirecciones de `vercel.json` salen de `VERSION` mediante `scripts/update-vercel-redirects.mjs`; `make check` falla si se quedan atrás y `make release-assets` las regenera.
- README: se documenta `catalog.js` frente a `catalog-logic.js`, la raíz frente a `vX.Y.Z/`, el matiz de abrir desde disco y la comprobación de borde de tarjeta. La lista de comprobación distingue mínimo 24 px y control normal 36 px.
- Aviso de deprecación: la versión 1.0.0 no cumple borde de tarjeta ≥3:1. Usa 1.0.1 o superior.

## 1.0.1 · 3 dic 2026

La tarjeta se distingue por su borde: `.ds-card` usa `--ds-border` (≥3:1 contra el lienzo en ambos temas) en lugar del filete sutil `--ds-separator`. El fondo sigue siendo suave.

- Corregidos los ejemplos de los principios: «Un principal» muestra dos primarios reales y «La palabra va con el color» ya no repite el mismo código en «Así» y «Así no».
- Unificada la estrategia de versión: tarjeta, `starter.html` y redirecciones viven en una sola sección canónica. La raíz redirige `/tokens.css` y `/components.css` a la versión inmutable con 302/307 y revalidación obligatoria.
- El script de tema valida `light`, `dark` y `system`, tolera la falta de `matchMedia` y deja un fallback claro sin JavaScript. El consejo de SRI pasa a recalcular el hash de la copia propia, no a quitar `integrity`.
- `LICENSE.md` se elimina para que GitHub detecte MIT desde el único `LICENSE`.

Nota de mantenimiento: la etiqueta de esta versión se realineó de `ac645c2` a `b9caca6` para incluir la licencia MIT. A partir de aquí las etiquetas no se mueven.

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
