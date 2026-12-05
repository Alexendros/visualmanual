# Arquitectura — VisualManual

## Flujo de datos

```
Fuentes de verdad                    Generadores                    Salidas
---------------                    ----------                    -------
tokens.css  ──┐                                 tokens.mjs ──────► tokens.css (reserva sRGB + tema sistema)
              │                                 tokens-json.mjs ─► tokens.json, tailwind.snippet.js
components.css ──┴─► token-roles.mjs ──► render-tokens.mjs ───► fundamentos.html (tabla tokens)
piezas.json ──┘                                 render-piezas.mjs ───► componentes.html (mapa + fichas)
                                                      │                    index.html (cifras portada)
                                                      │                    catalog.js (índices)
sitio.json ──► render-sitio.mjs ───────────────────► manifest.json, rail de navegación
VERSION  ──┤                                        render-publicacion.mjs ─► pie, cambios, sitemap, robots, 404
CHANGELOG ───┘                                        update-vercel-redirects.mjs ─► vercel.json
```

## Capas

| Capa         | Archivos                                  | Responsabilidad                                                                                       |
| ------------ | ----------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Tokens       | `tokens.css`, `scripts/tokens.mjs`        | Valores de diseño en OKLCH, temas claro/oscuro, acento opcional, reserva sRGB para navegadores legacy |
| Lógica pura  | `catalog-logic.js`, `color.js`            | Funciones sin DOM: resolución de tema, marcado de piezas, contraste, búsqueda, formateo HTML          |
| Efectos DOM  | `catalog.js`                              | Event listeners, diálogos, tema persistente, sliders, búsqueda, aterrizaje de anclas                  |
| Estilos guía | `docs.css`, `components.css`              | Estilos de documentación y biblioteca de componentes `.ds-*`                                          |
| Páginas      | `*.html`                                  | Cinco páginas estáticas: Empieza, Fundamentos, Componentes, Patrones, Uso                             |
| Generadores  | `scripts/`                                | Build, render, check, release, SBOM, firma                                                            |
| Config       | `vercel.json`, `package.json`, `Makefile` | Despliegue, dependencias, tareas                                                                      |

## Inmutabilidad y versión

- Las versiones publicadas viven en `/vX.Y.Z/` (inmutables, `Cache-Control: immutable`, SRI en `sri.json`)
- La raíz redirige `/tokens.css` y `/components.css` a `/vX.Y.Z/` con 307 y `max-age=0, must-revalidate`
- Un renombre de token o clase sube de versión (semver)
- `make release-assets` crea el directorio de versión y rechaza duplicados

## Contratos verificados por `make check`

- Paridad de color: `DESIGN.md` frontmatter ↔ `tokens.css` ↔ `tokens.json`
- Contraste WCAG 2.2 AA: 4.5:1 texto, 3:1 UI/bordes/foco, tarjeta ≥3:1 contra lienzo
- CSP: hash del script en línea en todas las páginas, vercel.json sincronizado con VERSION
- HTML válido: html-validate en las 6 páginas
- Tokens documentados: cada `--ds-*` tiene rol, grupo, y uso en al menos una pieza
- Selectores públicos: ámbito `ds-`, sin IDs, sin literales de color, espaciado en escala `ds-space-*`
- Glosario: orden alfabético, definiciones idénticas en Uso y Componentes

## Entorno de ejecución

- Abre `index.html` desde disco (sin servidor) o por HTTP con `make check-browser`
- Tema: script en línea resuelve `light`/`dark`/`system` antes del primer paint (sin FOUC)
- Sin framework, sin bundle, módulos ES nativos
