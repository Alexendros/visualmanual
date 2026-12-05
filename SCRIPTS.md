# Catálogo de scripts — VisualManual

Todos los scripts se ejecutan desde la raíz del repositorio con Node.js (véase `.nvmrc`).

## Generadores (`make build` ejecuta todos en modo lectura/escritura)

| Script                                | Propósito                                                       | Entrada                                             | Salida                                            |
| ------------------------------------- | --------------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------- |
| `scripts/tokens.mjs`                  | Genera reserva sRGB y tema del sistema                          | `tokens.css`                                        | `tokens.css` (sección generada)                   |
| `scripts/assets.mjs`                  | Copia activos a `vX.Y.Z/`, calcula SRI                          | `tokens.css`, `components.css`, `fonts/`, `LICENSE` | `vX.Y.Z/`, `sri.json`                             |
| `scripts/render-tokens.mjs`           | Genera tabla de tokens, chips, índice JS                        | `tokens.css`, `token-roles.mjs`                     | `fundamentos.html`, `docs.css`, `catalog.js`      |
| `scripts/render-piezas.mjs`           | Genera mapa de piezas, fichas, índice de búsqueda               | `piezas.json`, `components.css`, `catalog.js`       | `componentes.html`, `index.html`, `catalog.js`    |
| `scripts/render-sitio.mjs`            | Genera rail de navegación, manifest, enlaces Anterior/Siguiente | `sitio.json`, `piezas.json`                         | `*.html`, `content/manifest.json`                 |
| `scripts/render-publicacion.mjs`      | Genera pie, cambios, sitemap, robots, 404, theme-color          | `VERSION`, `CHANGELOG.md`, `sitio.json`             | `*.html`, `sitemap.xml`, `robots.txt`, `404.html` |
| `scripts/tokens-json.mjs`             | Genera `tokens.json` y snippet de Tailwind                      | `tokens.css`, `token-roles.mjs`                     | `tokens.json`, `tailwind.snippet.js`              |
| `scripts/update-vercel-redirects.mjs` | Sincroniza redirecciones con VERSION                            | `VERSION`, `vercel.json`                            | `vercel.json`                                     |

## Verificaciones (`make check` ejecuta todas en modo lectura)

| Script                       | Propósito                                                           |
| ---------------------------- | ------------------------------------------------------------------- |
| `scripts/contrast.mjs`       | Valida pares de color WCAG 2.2 AA en claro y oscuro                 |
| `scripts/check-catalog.mjs`  | Paridad DESIGN.md, CSP, componentes, espaciado, tokens no huérfanos |
| `scripts/check-behavior.mjs` | Pruebas unitarias de lógica pura (color, piezas, búsqueda, tema)    |
| `scripts/check-glosario.mjs` | Orden alfabético y definiciones consistentes                        |

## Pruebas de browser (Playwright)

| Script                                | Propósito                                                                      | Comando                     |
| ------------------------------------- | ------------------------------------------------------------------------------ | --------------------------- |
| `scripts/browser/functional.mjs`      | Funcionales E2E: navegación, formularios, diálogos, toast, tabs, slider, copia | `make test-functional`      |
| `scripts/browser/a11y.mjs`            | Accesibilidad axe-core WCAG 2.2 AA                                             | `make test-a11y`            |
| `scripts/browser/a11y-enterprise.mjs` | Orden de lectura, foco, lentes de daltonismo, anillo de foco                   | `make test-a11y-enterprise` |
| `scripts/browser/performance.mjs`     | Core Web Vitals (LCP, CLS, TBT, INP, FCP, TTFB)                                | `make test-performance`     |
| `scripts/browser/visual.mjs`          | Regresión visual (5 viewports × 2 temas × 5 páginas)                           | `make test-visual`          |
| `scripts/browser.mjs`                 | Runner de check-browser: prepara sitio y arnés, ejecuta el núcleo              | `make check-browser`        |

### Módulos internos de check-browser

| Módulo                         | Propósito                                                                                                    |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `scripts/browser/fixtures.mjs` | Fixtures sintéticas compartidas (`writeFixtures`): duplicado, consumer, control, reserva, acento, controles. |
| `scripts/browser/harness.mjs`  | Arnés (`createHarness`): browser, contexto, CSP, errores y helpers.                                          |
| `scripts/browser/checks.mjs`   | Comprobaciones nombradas (violeta, controles, starter, 404, release, riel, impresión, redirecciones).        |
| `scripts/browser/core.mjs`     | Núcleo de comprobaciones integrales (`runCoreChecks`).                                                       |

## Release

| Script                       | Propósito                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------------------ |
| `scripts/version-bump.mjs`   | Bump semver (patch/minor/major), actualiza VERSION, CHANGELOG, vercel.json, crea `vX.Y.Z/` |
| `scripts/changelog.mjs`      | Genera entrada de CHANGELOG desde commits convencionales                                   |
| `scripts/sbom.mjs`           | Genera SBOM SPDX y CycloneDX                                                               |
| `scripts/sign-artifacts.mjs` | Firma artefactos con cosign (keyless/OIDC)                                                 |

## Utilidades

| Script                        | Propósito                                                                 |
| ----------------------------- | ------------------------------------------------------------------------- |
| `scripts/serve.mjs`           | Servidor HTTP local con vercel.json headers y redirecciones (puerto 8080) |
| `scripts/server.mjs`          | Servidor HTTP simple (misma lógica, para desarrollo)                      |
| `scripts/utils/replace.mjs`   | Utilidades de sustitución por marcadores (usado por generadores)          |
| `scripts/utils/constants.mjs` | Umbrales, selectores, rutas, configuración compartida                     |
| `scripts/utils/site-data.mjs` | Carga `sitio.json`, `piezas.json`, `VERSION`, origen                      |

## Convenciones

- Los scripts que terminan en `.mjs` son módulos ES
- Los scripts que terminan en `.js` son CommonJS (compatibilidad con Node)
- Los generadores usan marcadores HTML (`<!-- inicio -->...<!-- fin -->`) para inyectar contenido generado
- `make build` regenera todas las salidas; `make check` verifica que estén actualizadas sin modificarlas
- `make build && git diff --exit-code` verifica idempotencia en CI
