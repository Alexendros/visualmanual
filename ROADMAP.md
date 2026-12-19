# Roadmap — VisualManual

## Edición vigente

<!-- edicion:start -->

Edición [v2.2.0](https://github.com/Alexendros/visualmanual/releases/tag/v2.2.0). 5 páginas, 17 fichas y 7 familias. [Cambios de esta edición](uso.html#v2-2-0).
<!-- edicion:end -->

- La navegación parte de `sitio.json` y del [registro de componentes](componentes.registry.json).
- Las hojas se distribuyen en `/vX.Y.Z/` con SRI. La raíz apunta a la edición vigente.
- `make check` y `make check-browser` verifican el catálogo, los contratos y los recorridos. La CI comprueba que regenerar el sitio deja los mismos archivos.

## Decisiones de v0.2.0 · 1 de diciembre de 2026

El catálogo salió con cuatro páginas y 12 fichas. La navegación compartida, las hojas versionadas y el acento opcional pasaron al sitio multipágina. El historial completo se conserva en [Cambios](CHANGELOG.md).

## Backlog posterior a 2.2.0

- Promover Carrusel e Índice de la página de beta a estable tras una segunda adopción además de `/aprende`.
- Promover a estable los contratos experimentales `.ds-term`, `.ds-code-block`, `.ds-annotated`, `.ds-stats`, `.ds-card--fluid` y `.ds-meter` con evidencia de uso en dos productos.
- Publicar el rastreo de adopción de alexendros.dev (2.2.0) cuando se fusione la PR de `/aprende`.
- Vigilar `::details-content` en `.ds-details` al imprimir: la regla depende de un pseudoelemento reciente.

## Siguiente hito

**Adopción por las apps de la flota.** Zedazo Web consume las hojas versionadas en `/ejecuciones` (v2.1.0) y la adopción está integrada y registrada en [Adopciones](ADOPTIONS.md). El siguiente paso es llevar la biblioteca a iLutex, loghub y machineroom y actualizar cada adopción con la siguiente versión compatible. Cuando una pantalla de la flota necesite una pieza, o la guía la use, entra la pieza. Si se retira, la página nombra la sustituta antes de quitar la clase. El registro está en `CHANGELOG.md`.

Queda pendiente el despliegue de la biblioteca en iLutex, loghub y machineroom.

## Fuera del hito de adopción

- Tokens `--vm-*` documentados como contrato público (siguen siendo solo documentación).
