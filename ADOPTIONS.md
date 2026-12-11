# Adopciones de VisualManual

## Zedazo · Ejecuciones

<!-- adoption: integrated -->

Adopción integrada del [issue #61](https://github.com/Alexendros/visualmanual/issues/61). La pantalla `/ejecuciones` de Zedazo Web consume el paquete publicado desde la [PR #147](https://github.com/Soluciones-Alexendros/zedazo/pull/147), integrada en `main` el 11 de diciembre de 2026 (commit `7f6a0b6f`). La adopción empezó como piloto local sobre Zedazo 0.6.5 y hoy forma parte del producto.

| Campo                     | Resultado                                                                                                                                                                                                                                                                         |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Producto                  | Zedazo Web, repo `Soluciones-Alexendros/zedazo`, pantalla `/ejecuciones`. Lista, filtros y operaciones del producto con expedientes sintéticos.                                                                                                                                   |
| Versión fijada            | `v2.1.0`, instalada desde el [ZIP publicado](https://github.com/Alexendros/visualmanual/releases/tag/v2.1.0) mediante `apps/web/scripts/install-visualmanual.mjs` con SHA-256 fijado en `visualmanual.json` (`d9605b919ddac088f6878b97807e51568b808b5363539089d12e88303dc1994f`). |
| Alcance                   | `ds-dialog`, `ds-button`, `ds-alert` y `ds-toast` en la eliminación. Zedazo conserva sus estilos en el resto de la pantalla.                                                                                                                                                      |
| Excepciones               | El instalador adapta los selectores de raíz y tema de `tokens.css` para acotar las variables a los componentes del piloto. Las fuentes y la hoja de componentes se sirven localmente. El paquete `v2.0.0` anterior se conserva como artefacto vendido inmutable.                  |
| Estados de lista          | Verificados con Chromium y axe. Carga, error, vacío y lista poblada, además del descarte de un listado anterior a la eliminación confirmada.                                                                                                                                      |
| Teclado en claro y oscuro | Verificado. Enter abre el diálogo y enfoca «Cancelar». Escape devuelve el foco y conserva el registro. Tras un fallo se puede reintentar. Al eliminar se actualiza la lista, se muestra el aviso y el foco vuelve al buscador.                                                    |
| Lector de pantalla        | Orca 51.2 con Chromium 158 y AT-SPI 2.62 en X11 durante el piloto. En ambos temas anunció el diálogo con el nombre del archivo, el botón «Cancelar» y una sola vez «Ejecución eliminada.». La suite `a11y.spec.ts` mantiene axe en verde en la integración.                       |
| Actualización             | De `v2.0.0` a `v2.1.0` desde el release publicado. `pnpm build`, `pnpm test:e2e` (26), `pnpm test` (22), `pnpm lint`, `pnpm typecheck` y `make ci` verdes en la PR #147; el trabajo de CI incluye `Web (apps/web)`, `Web E2E API real` y `ci-gate`.                               |

La adopción queda trazada a una pantalla y a una versión publicada. Las próximas versiones compatibles se actualizan con el mismo instalador y se registra el resultado antes de subir de versión menor.
