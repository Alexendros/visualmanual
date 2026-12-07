# Roadmap — VisualManual

## Decidido (v0.2.0, publicado)

- Sitio estático multipágina (Empieza, Fundamentos, Componentes, Uso) con navegación única generada desde `sitio.json` y `piezas.json`.
- Hojas versionadas e inmunes en `/vX.Y.Z/` con SRI (`/v0.1.0/` y `/v0.2.0/`).
- Capa de tokens `--ds/*` (claro/oscuro) con alias `var()` para duplicados de valor (`--ds-muted`, `--ds-ring`).
- Acento opcional (`data-accent`, `--ds-accent*`, estado `opcional`, sin consumidor de librería).
- 12 piezas con ficha propia, estado de madurez y «Por qué» citable a ancla (`DESIGN.md#p1..#p8`).
- Puerta de calidad: `make check` (contraste AA, CSP en todas las páginas, html-validate, manifest, tokens estables no huérfanos) e idempotencia (`make build && git diff --exit-code`) en CI.
- Release `v0.2.0` publicada en GitHub.

## Siguiente hito

**Adopción por las apps de la flota.** El piloto local de Zedazo prueba las hojas versionadas en la eliminación de una ejecución. El alcance y las comprobaciones pendientes se detallan en [Adopciones](ADOPTIONS.md). Cuando una pantalla de la flota necesite una pieza, o la guía la use, entra la pieza. Si se retira, la página nombra la sustituta antes de quitar la clase. El registro está en `CHANGELOG.md`.

El despliegue de la biblioteca en iLutex, Zedazo, loghub y machineroom sigue pendiente.

## No está en este hito

- Tokens `--vm-*` documentados como contrato público (siguen siendo solo documentación).
- Nueva versión de hojas (solo sube si se renombra un token o una clase).
