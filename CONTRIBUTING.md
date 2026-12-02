# Contribuir a VisualManual

VisualManual es el manual de diseño de la flota de Alexendros. Este documento explica cómo contribuir.

## Requisitos

- Node.js (véase `.nvmrc`)
- npm (las dependencias son mínimas; `make check` usa `html-validate` y `postcss` vía `package.json`)

## Flujo de trabajo

1. Crea una rama desde `main`.
2. Haz tus cambios.
3. Ejecuta `make check` desde la raíz del repositorio. Debe salir limpio e idempotente (`make check && git diff --exit-code`).
4. Abre un pull request. Las GitHub Actions ejecutarán `make check` en cada PR.

## Convenciones de commits

Usa [Conventional Commits](https://www.conventionalcommits.org/):

- `build:` cambios en el generador (`scripts/build.mjs`, `Makefile`)
- `refactor(tokens):` cambios en `tokens.css` o `token-roles.mjs`
- `refactor(components):` cambios en `components.css` o taxonomía de piezas
- `chore:` tareas de mantenimiento (SRI, whitelist, scripts de check)
- `docs:` README, CHANGELOG, CONTRIBUTING

Cada commit debe limitarse a los cambios que correspondan al encargo.

## Estructura del repositorio

```
tokens/          # (futuro) core.css + semantic.css
src/components.css  # librería, 1 sección por ficha
site.css            # ex docs.css, solo documentación
site.js             # ex catalog.js, solo documentación
content/manifest.json # fuente única: piezas, familias, estados, nav
pages/              # plantillas (futuro)
scripts/            # build, contrast, check-*, release
dist/vX.Y.Z/        # inmutable: tokens.css, components.css, tokens.json, SRI
```

## Verificación

```
make check        # ejecuta build, contraste, catálogo, comportamiento, glosario, html-validate
make build        # genera nav y tokens desde content/manifest.json
```

## Versiones

La política de versiones está en el `CHANGELOG.md` y en `USO` → "Aplicar". Un renombre de token o de clase sube de versión.

## Contacto

Abre un issue o un PR en https://github.com/Alexendros/visualmanual.
