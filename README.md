# VisualManual

Manual de diseño de la flota de Alexendros. Sitio estático multipágina (Empieza, Fundamentos, Componentes, Patrones, Uso). Para leer, abre `index.html` desde disco; para verificar producción (CSP, rutas y SRI), usa el servidor local con `make check-browser`. Visita [VisualManual](https://visualmanual.alexendros.dev/).

## Consumo

Enlaza las hojas inmunes de una versión (la URL de una versión no cambia; un renombre de token o de clase sube de versión):

```html
<link
  rel="stylesheet"
  href="https://visualmanual.alexendros.dev/v3.0.0/tokens.css"
  integrity="sha384-ylJkoin2OpDulawoeMT3geti9JumKyrzZywWGs3YVdv4oIh44vsoBiga4st3xl1U"
  crossorigin="anonymous"
/>
<link
  rel="stylesheet"
  href="https://visualmanual.alexendros.dev/v3.0.0/components.css"
  integrity="sha384-lVwS3jVMaBCGO/WKvzvATkhs0dMpSKMCqj+cow2ys15yFz/2+Nf+nS9TWQFk3vpm"
  crossorigin="anonymous"
/>
```

Descarga el ZIP de [GitHub Releases](https://github.com/Alexendros/visualmanual/releases) o copia la carpeta `vX.Y.Z/` completa. Sirve `starter.html` por HTTP desde esa carpeta. Incluye las hojas, fuentes y licencias, el sprite `symbols.svg`, el JSON de tokens y el adaptador Tailwind. Los recursos en raíz son accesos de conveniencia.

La biblioteca es CSS. El paquete no distribuye JavaScript de conducta: el aviso breve, las pestañas, el diálogo, el cajón y el interruptor son recetas del consumidor. Cada ficha declara la suya y `catalog-logic.js` de esta guía sirve de implementación de referencia.

Las versiones publicadas viven en `/vX.Y.Z/` (inmutable). La actual es `3.0.0`; las versiones previas siguen inmutables. La versión 1.0.0 no cumple el requisito de borde de tarjeta ≥3:1; usa 1.0.1 o superior.

La plantilla usa la preferencia del sistema mediante CSS y permite cambiar el tema de la página con `starter-theme.js`. El propio manual guarda su preferencia con la clave `visualmanual-theme`.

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

La exportación 2.0.0 incluye `tokens.json` (DTCG), `tokens.resolver.json` (tema y acento) y `tokens.index.json` (rutas CSS y semánticas). Consulta la [migración de tokens](RELEASE.md#migración-de-tokens-a-200).

## Estrategia de versión

**Contraste de tarjeta contra lienzo:** requisito ≥3:1 en ambos temas, mediante el borde de `.ds-card` con `--ds-border`. No es solo informe. El fondo de la tarjeta puede seguir siendo sutil (1.00:1 en claro y 1.09:1 en oscuro). Cualquier variante de tarjeta sin borde debe cumplir fondo ≥3:1 o no existir. Las tarjetas anidadas conservan su borde propio.

**`starter.html` en la verificación:** la `starter.html` fuente en raíz se valida siempre como bloqueante. Las versiones 1.0.0–1.0.3 se cotejan con sus bytes publicados. Los nuevos paquetes se contrastan con sus fuentes y su SRI. Toda divergencia es bloqueante.

**Redirecciones:** `/tokens.css` → `/vX.Y.Z/tokens.css`, `/components.css` → `/vX.Y.Z/components.css`. Redirección temporal 302/307. Vercel no aplica cabeceras personalizadas a las redirecciones: sirve `Cache-Control: public, max-age=0, must-revalidate`, que obliga a revalidar en cada uso (equivalente a `no-cache`). Los ficheros en `/vX.Y.Z/` son inmutables y se enlazan en producción siempre con SRI. Nunca enlazar la raíz en producción. `/starter.html` en raíz es fuente, no artefacto de consumo: no redirige.

`vercel.json` fija `Cache-Control` una sola vez por ruta: el grupo global no lo declara, cada versión lo fija como inmutable y las rutas de raíz revalidan por el comportamiento de la plataforma. Las antiguas reglas `no-cache` de `/tokens.css` y `/components.css` eran inalcanzables tras la redirección y ya no se emiten. `scripts/verify-production-release.mjs` comprueba la política en producción: versión inmutable, redirección y raíz con revalidación.

El destino de las redirecciones sale de `VERSION`: `make check` falla si `vercel.json` no coincide y `make release-assets` lo regenera con `scripts/update-vercel-redirects.mjs`. No edites las redirecciones a mano.

## Estructura del repositorio

```
sitio.json              # páginas, secciones y datos de security.txt
componentes.registry.json # contratos de componentes, grupos y familias
piezas.json             # catálogo agrupado generado desde el registro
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

| Fuente                                                  | Salida                                                                             |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `tokens.css` y `scripts/token-roles.mjs`                | Temas, reserva sRGB, tabla e índice de tokens, `tokens.json` y snippet de Tailwind |
| `componentes.registry.json` y `components.css`          | Mapa, metadatos y tokens de cada ficha, cifras de portada                          |
| `sitio.json`, `componentes.registry.json` e `icons.svg` | Menú, enlaces entre fichas, manifiesto y símbolos embebidos                        |
| `VERSION` y `CHANGELOG.md`                              | Cambios, insignia, pie, sitemap, robots, 404 y security.txt                        |

Los tokens de cada pieza se derivan de `components.css`. Añade las clases raíz nuevas a `componentes.registry.json`. Cada contrato documenta los estados, el teclado y la semántica. `make build` genera el catálogo agrupado y los destinos del manifiesto.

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

`make check` valida el HTML, los hashes CSP de los scripts en línea, la paridad con la paleta de DESIGN.md, los selectores públicos, el espaciado y la cobertura de pares de color en ambos temas. También exige la ficha de cada pieza, la tabla de tokens, el botón de copiar, `tokens.json`, las descargas en local y el título de cada diálogo. Los mínimos son 4,5:1 para texto, 3:1 para bordes de control y foco, y 3:1 para el borde de tarjeta contra el lienzo.

El contraste de tarjeta, la paridad de la plantilla y las redirecciones de la versión se verifican según la estrategia de versión anterior.

`make check` verifica las salidas generadas en modo lectura. `make build` las actualiza a partir de sus fuentes. Para preparar una nueva versión de la biblioteca, ejecuta `make release-patch`, `make release-minor` o `make release-major`. `make release-dry-run` ensaya el parche en un directorio temporal.

Edita los valores de origen al principio de `tokens.css` y ejecuta `make tokens` para actualizar las reglas de tema del sistema y la reserva sRGB, incluidas sus transparencias. La página y el CI comparten la conversión y el umbral en `color.js`.

Última pasada: 2026-12-11. Las filas de Chromium 149 y Orca 51.2 se conservan como registro histórico; la pasada actual usó Chromium 159.0.8154.6 con Playwright 1.65.1.

| Entorno                                                | Comprobación                                                                                                                                |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Chromium 159.0.8154.6 y Playwright 1.65.1 (2026-12-11) | `make check`, `make check-browser`, funcional 27, axe 12, enterprise 4, rendimiento 8, visual 34, reflow 320 px, foco, tema, copia y CLS 0  |
| Chromium 149.0.7827.55 por HTTP local (histórico)      | CSP de Vercel, claro y oscuro, axe, teclado, foco, colores forzados y movimiento reducido                                                   |
| Chromium 149.0.7827.55 desde disco (histórico)         | Catálogo, diálogo y página consumidora. Tema del sistema con JavaScript desactivado                                                         |
| Orca 51.2 y Chromium 149.0.7827.55 (histórico)         | Al enfocar se anunció «Brillo», el rol y el valor inicial. Flecha derecha cambió de 60 a 61 y produjo un único «61» en la salida de voz.    |
| WebKitGTK 2.54.3 desde disco (histórico)               | En una ventana GTK4 con WebView se comprobaron tema oscuro, muestra de color, diálogo, retorno de foco del aviso y etiqueta del deslizador. |

WebKit, Firefox y los viewports móviles se ejecutan en la CI; el host local solo tiene Chromium instalado.

`node scripts/font-check.mjs` mide el desplazamiento de diseño y las transferencias de fuentes al abrir y recargar la guía en un servidor local. Admite como argumento otra copia del sitio para comparar revisiones.

Zedazo Web ya adopta las hojas versionadas en `/ejecuciones` (2.1.0) y el portal de alexendros.dev en todas sus páginas (2.3.0). iLutex, loghub y machineroom siguen pendientes (véase `ROADMAP.md` y `ADOPTIONS.md`). Las decisiones de diseño y producto se mantienen en `DESIGN.md` y `PRODUCT.md`.
