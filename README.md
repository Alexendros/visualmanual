# VisualManual

Manual de diseño de la flota de Alexendros. Sitio estático multipágina (Empieza, Fundamentos, Componentes, Patrones, Uso). Para leer, abre `index.html` desde disco; para verificar producción (CSP, rutas y SRI), usa el servidor local con `make check-browser`. Visita [VisualManual](https://visualmanual.alexendros.dev/).

## Consumo

Enlaza las hojas inmunes de una versión (la URL de una versión no cambia; un renombre de token o de clase sube de versión):

```html
<link
  rel="stylesheet"
  href="https://visualmanual.alexendros.dev/v1.0.2/tokens.css"
  integrity="sha384-+3Z31O6TBfYAesUuHcztS+N2ooWGOWIput3tV3NXTs8SI8HNrQ+SbcQFTZQ1i7Ly"
  crossorigin="anonymous"
/>
<link
  rel="stylesheet"
  href="https://visualmanual.alexendros.dev/v1.0.2/components.css"
  integrity="sha384-SkxM9T9sKiH/xiC/0gIuZ9hJ/d9kvIPDo0mldOh8IwYpbgCveNNXBIeTq5vsuUV6"
  crossorigin="anonymous"
/>
```

O copia `v1.0.2/tokens.css`, `v1.0.2/components.css` y `v1.0.2/fonts/` con su licencia (Geist y Geist Mono: SIL OFL en `fonts/OFL.txt`; el resto del repositorio: MIT). `starter.html` muestra la base de página optativa con `body.ds-starter`.

Las versiones publicadas viven en `/vX.Y.Z/` (inmutable). La actual es `1.0.2`; las versiones previas siguen inmutables. La versión 1.0.0 no cumple el requisito de borde de tarjeta ≥3:1; usa 1.0.1 o superior.

El script de tema usa la clave `visualmanual-theme` con los valores `light`, `dark` o `system`. Sin JavaScript, el CSS aplica el tema del sistema con `@media (prefers-color-scheme: dark)`; el script solo evita el destello y respeta la elección guardada.

### Integridad (SRI)

Si sirves tu copia, recalcula `integrity` para esa copia exacta. No copies el hash de la documentación para un fichero distinto. Si el SRI falla, el navegador bloquea la hoja.

```bash
openssl dgst -sha384 -binary tokens.css | openssl base64 -A
openssl dgst -sha384 -binary components.css | openssl base64 -A
```

Usa el resultado como `integrity="sha384-..."` en el `<link>` correspondiente. Alternativa con Node:

```bash
node -e "const fs=require('fs');const c=require('crypto');for(const f of ['tokens.css','components.css']){console.log(f, 'sha384-'+c.createHash('sha384').update(fs.readFileSync(f)).digest('base64'))}"
```

El hash se calcula sobre los bytes exactos que sirves. Si tu CDN minifica, comprime o añade un salto de línea, el hash cambia. Calcula sobre el fichero que realmente se sirve.

## Estrategia de versión

**Contraste de tarjeta contra lienzo:** requisito ≥3:1 en ambos temas, mediante el borde de `.ds-card` con `--ds-border`. No es solo informe. El fondo de la tarjeta puede seguir siendo sutil (1.04:1 en claro y 1.12:1 en oscuro). Cualquier variante de tarjeta sin borde debe cumplir fondo ≥3:1 o no existir. Las tarjetas anidadas conservan su borde propio.

**`starter.html` en la verificación:** la `starter.html` fuente en raíz se valida siempre como bloqueante. La copia versionada de 1.0.0 (inmutable) queda en aviso. Desde `1.0.1`, la copia versionada se valida como bloqueante.

**Redirecciones:** `/tokens.css` → `/vX.Y.Z/tokens.css`, `/components.css` → `/vX.Y.Z/components.css`. Redirección temporal 302/307. Vercel no aplica cabeceras personalizadas a las redirecciones: sirve `Cache-Control: public, max-age=0, must-revalidate`, que obliga a revalidar en cada uso (equivalente a `no-cache`). Los ficheros en `/vX.Y.Z/` son inmutables y se enlazan en producción siempre con SRI. Nunca enlazar la raíz en producción. `/starter.html` en raíz es fuente, no artefacto de consumo: no redirige.

El destino de las redirecciones sale de `VERSION`: `make check` falla si `vercel.json` no coincide y `make release-assets` lo regenera con `scripts/update-vercel-redirects.mjs`. No edites las redirecciones a mano.

## Estructura del repositorio

```
sitio.json              # páginas, secciones y datos de security.txt
piezas.json             # fichas, familias, estados y clases
VERSION                 # versión de la biblioteca
content/manifest.json   # exportación de navegación y catálogo
DESIGN.md               # reglas de diseño y principios citables
tokens.css              # fuente de verdad de tokens y reglas de tema
components.css          # biblioteca de componentes
docs.css                # estilos de la guía
catalog.js              # efectos de la guía: DOM, tema, búsqueda y copia
catalog-logic.js        # lógica pura y comprobable del catálogo
icons.svg               # fuente de los símbolos embebidos
scripts/                # generación y verificaciones
vX.Y.Z/                 # artefacto inmutable: hojas, fuentes, plantilla y SRI
CHANGELOG.md            # fuente de la sección Cambios
```

`tokens.css` en la raíz es la fuente que se edita; `vX.Y.Z/tokens.css` es el artefacto inmutable que se publica y se enlaza con SRI. `catalog-logic.js` concentra la lógica sin DOM y `catalog.js` solo aplica efectos; la guía carga primero la lógica y después los efectos.

| Fuente                                    | Salida                                                                             |
| ----------------------------------------- | ---------------------------------------------------------------------------------- |
| `tokens.css` y `scripts/token-roles.mjs`  | Temas, reserva sRGB, tabla e índice de tokens, `tokens.json` y snippet de Tailwind |
| `piezas.json` y `components.css`          | Mapa, metadatos y tokens de cada ficha, cifras de portada                          |
| `sitio.json`, `piezas.json` e `icons.svg` | Menú, enlaces entre fichas, manifiesto y símbolos embebidos                        |
| `VERSION` y `CHANGELOG.md`                | Cambios, insignia, pie, sitemap, robots, 404 y security.txt                        |

Los tokens de cada pieza se derivan de `components.css`. Una clase raíz `.ds-*` nueva exige una entrada en `piezas.json`.

## Verificación

Usa Node 24, la serie declarada en `.nvmrc`, y ejecuta las comprobaciones de CI.

| Control                                                                                                                                                                             | Cuándo se comprueba                                                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| [CI](https://github.com/Alexendros/visualmanual/actions/workflows/ci.yml)                                                                                                           | Valida el código, los archivos generados y las pruebas de navegador. Revisa `ci-gate` antes de integrar.                                         |
| [Dependency Review](https://github.com/Alexendros/visualmanual/actions/workflows/dependency-review.yml)                                                                             | En cada PR a `main`, bloquea nuevas dependencias con alertas altas o críticas en ejecución o desarrollo, y licencias fuera de la lista admitida. |
| [CodeQL](https://github.com/Alexendros/visualmanual/actions/workflows/codeql.yml) y [Secret Scanning](https://github.com/Alexendros/visualmanual/actions/workflows/secret-scan.yml) | Publican resultados de seguridad en sus propios flujos, aparte de los dos controles anteriores.                                                  |

```sh
npm ci
make check
npx playwright install --with-deps chromium
make check-browser
```

`make check` valida el HTML, el hash CSP (también en `starter.html`), la paridad con la paleta de DESIGN.md, los selectores públicos, el espaciado y la cobertura de pares de color en ambos temas. También exige la ficha de cada pieza, la tabla de tokens, el botón de copiar, `tokens.json`, las descargas en local y el título de cada diálogo. Los mínimos son 4,5:1 para texto, 3:1 para bordes de control y foco, y 3:1 para el borde de tarjeta contra el lienzo.

**Contraste de tarjeta, `starter.html` y redirecciones:** ver “Estrategia de versión”. El contraste de tarjeta es requisito, no informe. `starter.html` es aviso solo para la copia 1.0.0 inmutable y bloqueante desde `1.0.1`. Las redirecciones son temporales y están listadas en “Estrategia de versión”; su destino se sincroniza desde `VERSION` y `make check` falla si `vercel.json` se queda atrás.

`make check` verifica las salidas generadas en modo lectura. `make build` las actualiza a partir de sus fuentes. Para preparar una nueva versión de la biblioteca, actualiza `VERSION` y ejecuta `make release-assets`. El comando crea una copia nueva y rechaza los directorios ya existentes.

Edita los valores de origen al principio de `tokens.css` y ejecuta `make tokens` para actualizar las reglas de tema del sistema y la reserva sRGB, incluidas sus transparencias. La página y el CI comparten la conversión y el umbral en `color.js`.

Última pasada: 2026-12-04. Las filas de Chromium 149 y Orca 51.2 se conservan como registro histórico; la pasada actual usó Chromium 159.0.8154.6 con Playwright 1.65.1.

| Entorno                                                | Comprobación                                                                                                                                |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Chromium 159.0.8154.6 y Playwright 1.65.1 (2026-12-04) | `make check`, `make check-browser`, axe, reflow 320 px, foco, tema, copia y CLS 0                                                           |
| Chromium 149.0.7827.55 por HTTP local (histórico)      | CSP de Vercel, claro y oscuro, axe, teclado, foco, colores forzados y movimiento reducido                                                   |
| Chromium 149.0.7827.55 desde disco (histórico)         | Catálogo, diálogo y página consumidora. Tema del sistema con JavaScript desactivado                                                         |
| Orca 51.2 y Chromium 149.0.7827.55 (histórico)         | Al enfocar se anunció «Brillo», el rol y el valor inicial. Flecha derecha cambió de 60 a 61 y produjo un único «61» en la salida de voz.    |
| WebKitGTK 2.54.3 desde disco (histórico)               | En una ventana GTK4 con WebView se comprobaron tema oscuro, muestra de color, diálogo, retorno de foco del aviso y etiqueta del deslizador. |

`node scripts/font-check.mjs` mide el desplazamiento de diseño y las transferencias de fuentes al abrir y recargar la guía en un servidor local. Admite como argumento otra copia del sitio para comparar revisiones.

La adopción de las hojas por las apps de la flota es el siguiente hito (véase `ROADMAP.md`). Las decisiones de diseño y producto se mantienen en `DESIGN.md` y `PRODUCT.md`.
