# Release — VisualManual

## Proceso de release

El release se gestiona desde GitHub Actions (`.github/workflows/release.yml`) o manualmente con `make release-*`.

### Pasos

1. **Bump de versión** (`make release-patch`, `make release-minor`, `make release-major`)
   - Actualiza `VERSION`, `CHANGELOG.md`, `vercel.json`
   - Crea directorio inmutable `vX.Y.Z/`
   - Commitea y etiqueta (`git tag vX.Y.Z`)

2. **Build de activos** (`make build && make release-assets`)
   - Regenera todas las salidas desde las fuentes
   - Valida que `vX.Y.Z/` coincida con las fuentes (no sobrescribe versiones existentes)

3. **Verificación** (`make check && make contrast`)
   - Paridad de color, CSP, componentes, tokens no huérfanos
   - Contraste WCAG 2.2 AA en claro y oscuro

4. **SBOM** (`make sbom`)
   - Genera `sbom.spdx.json` y `sbom.cyclonedx.json`

5. **Firma** (`make sign`)
   - Firma artefactos con cosign keyless/OIDC

6. **GitHub Release**
   - Publica etiqueta, notas de cambios (desde CHANGELOG), activos firmados y SBOM

7. **Despliegue a Vercel**
   - Despliega automáticamente en merge a `main` o push de etiqueta

## Reglas de versión

- **patch**: correcciones internas, sin cambios en API pública
- **minor**: nueva pieza, nuevo token, nueva característica sin rupturas
- **major**: renombre de token o clase, cambio en selectores públicos, ruptura intencional

> Un renombre de token o de clase sube de versión. Las versiones publicadas son inmutables: nunca se sobrescriben.

## Artefactos publicados

| Artefacto        | Ruta                     | Notas                                 |
| ---------------- | ------------------------ | ------------------------------------- |
| Tokens           | `/vX.Y.Z/tokens.css`     | SRI en `sri.json`, inmutable          |
| Componentes      | `/vX.Y.Z/components.css` | SRI en `sri.json`, inmutable          |
| Fuentes          | `/vX.Y.Z/fonts/`         | Geist y Geist Mono (SIL OFL)          |
| Plantilla        | `/vX.Y.Z/starter.html`   | Base de página optativa               |
| SRI              | `/vX.Y.Z/sri.json`       | Hashes SHA-384 de las hojas           |
| Tokens JSON      | `/tokens.json`           | Formato Design Tokens Community Group |
| Tailwind snippet | `/tailwind.snippet.js`   | Snippet para Tailwind CSS             |

## Consumo en producción

```html
<link
  rel="stylesheet"
  href="https://visualmanual.alexendros.dev/vX.Y.Z/tokens.css"
  integrity="sha384-..."
  crossorigin="anonymous"
/>
<link
  rel="stylesheet"
  href="https://visualmanual.alexendros.dev/vX.Y.Z/components.css"
  integrity="sha384-..."
  crossorigin="anonymous"
/>
```

Nunca enlazar la raíz en producción (redirección 307 con revalidación obligatoria).
