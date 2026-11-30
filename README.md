# VisualManual

Guía estática de diseño de Alexendros. Abre `index.html` desde disco o visita [VisualManual](https://visualmanual.alexendros.dev/).

Para usar las piezas, copia `tokens.css`, `components.css` y el directorio `fonts/` con su licencia. Enlaza las hojas en ese orden. La cabecera, la navegación, las muestras y los estilos globales del documento viven en `docs.css`. El ejemplo de «Aplicar» funciona desde disco.

## Verificación

Con Node 22.22 o posterior de la serie 22, instala las herramientas de desarrollo y ejecuta las dos comprobaciones de CI.

```sh
npm ci
make check
npx playwright install --with-deps chromium
make check-browser
```

`make check` valida el HTML, el hash CSP, la paridad con la paleta de DESIGN.md, los selectores públicos, el espaciado y la cobertura de pares de color en ambos temas. Los mínimos son 4,5:1 para texto y 3:1 para bordes de control y foco. El contraste de tarjeta contra lienzo se informa por separado.

Edita los valores de origen al principio de `tokens.css` y ejecuta `make tokens` para actualizar las reglas de tema del sistema y la reserva sRGB, incluidas sus transparencias. La página y el CI comparten la conversión y el umbral en `color.js`.

| Entorno | Comprobación |
| --- | --- |
| Chromium 149.0.7827.55 por HTTP local | CSP de Vercel, claro y oscuro, axe, teclado, foco, colores forzados y movimiento reducido |
| Chromium 149.0.7827.55 desde disco | Catálogo, diálogo y página consumidora. Tema del sistema con JavaScript desactivado |
| Orca 51.2 y Chromium 149.0.7827.55 | Al enfocar se anunció «Brillo», el rol y el valor inicial. Flecha derecha cambió de 60 a 61 y produjo un único «61» en la salida de voz. |
| WebKitGTK 2.54.3 desde disco | En una ventana GTK4 con WebView se comprobaron tema oscuro, muestra de color, diálogo, retorno de foco del aviso y etiqueta del deslizador. |
| iLutex 3.1.1 | La mesa de luz instalada usa GTK4 y libadwaita. Carece de un visor HTML donde cargar estas hojas. |

`node scripts/font-check.mjs` mide el desplazamiento de diseño y las transferencias de fuentes al abrir y recargar la guía en un servidor local. Admite como argumento otra copia del sitio para comparar revisiones.

Geist y Geist Mono se distribuyen con la licencia SIL OFL en `fonts/OFL.txt`. El resto del repositorio usa MIT. iLutex, Zedazo, loghub y machineroom aún no consumen las hojas. Las decisiones de diseño y producto se mantienen en `DESIGN.md` y `PRODUCT.md`.
