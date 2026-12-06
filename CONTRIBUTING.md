# Contribuir a VisualManual

VisualManual es el manual de diseño de la flota de Alexendros. Este documento explica cómo contribuir.

## Requisitos

- Node.js (véase `.nvmrc`)
- npm (las dependencias son mínimas; `make check` usa `html-validate` y `postcss` vía `package.json`)

## Flujo de trabajo

1. Crea una rama desde `main`.
2. Haz tus cambios.
3. Ejecuta `make build` si has cambiado una fuente de generación. Valida con `make check` y `make check-browser`. Incluye las salidas generadas en el mismo cambio.
4. Abre un pull request. La CI verifica las salidas, la idempotencia de la generación y el sitio en Chromium.

## Convenciones de commits

Usa [Conventional Commits](https://www.conventionalcommits.org/):

- `build:` cambios en el generador (`scripts/`, `Makefile`)
- `refactor(tokens):` cambios en `tokens.css` o `token-roles.mjs`
- `refactor(components):` cambios en `components.css` o taxonomía de piezas
- `chore:` tareas de mantenimiento (SRI, whitelist, scripts de check)
- `docs:` README, CHANGELOG, CONTRIBUTING

Cada commit debe limitarse a los cambios que correspondan al encargo.

## Verificación

```sh
make build          # actualiza las salidas generadas
make check          # verifica las salidas y los contratos en modo lectura
make check-browser  # prueba el sitio por HTTP y desde disco
```

La tabla de fuentes y salidas está en [README.md](README.md#estructura-del-repositorio).

## Versiones

La política de versiones está en [CHANGELOG.md](CHANGELOG.md) y en [Uso](uso.html#aplicar). Un renombre de token o clase sube de versión. Usa `make release-dry-run` para ensayar el siguiente parche. El procedimiento completo de preparación y publicación está en [RELEASE.md](RELEASE.md).

El SRI histórico de `v0.3.0/components.css` que figura en su `sri.json` difiere del hash de la hoja publicada. Para nuevas integraciones, usa los enlaces con SRI de la versión vigente que muestra la guía.

## Contacto

Abre un issue o un PR en https://github.com/Alexendros/visualmanual.
