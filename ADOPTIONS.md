# Adopciones de VisualManual

## Zedazo · Ejecuciones

Piloto local del [issue #61](https://github.com/Alexendros/visualmanual/issues/61) sobre Zedazo Web 0.6.5, basado en el [commit 5518094a](https://github.com/Soluciones-Alexendros/zedazo/commit/5518094a). La revisión local probada es `4c0c735d` de la rama `feat/visualmanual-ejecuciones`. Prueba realizada el 7 de diciembre de 2026.

| Campo                     | Resultado                                                                                                                                                                                                                                                                   |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pantalla                  | `/ejecuciones`. Lista, filtros y operaciones del producto con expedientes sintéticos.                                                                                                                                                                                       |
| Versión fijada            | `v2.0.0`, instalada desde el [ZIP publicado](https://github.com/Alexendros/visualmanual/releases/tag/v2.0.0) mediante un instalador con SHA-256 fijado.                                                                                                                     |
| Alcance                   | `ds-dialog`, `ds-button`, `ds-alert` y `ds-toast` en la eliminación. Zedazo conserva sus estilos en el resto de la pantalla.                                                                                                                                                |
| Excepciones               | El instalador adapta los selectores de raíz y tema de `tokens.css` para acotar las variables a los componentes del piloto. Las fuentes y la hoja de componentes se sirven localmente.                                                                                       |
| Estados de lista          | Verificados con Chromium y axe. Carga, error, vacío y lista poblada.                                                                                                                                                                                                        |
| Teclado en claro y oscuro | Verificado. Enter abre el diálogo y enfoca «Cancelar». Escape devuelve el foco y conserva el registro. Tras un fallo se puede reintentar. Al eliminar se actualiza la lista, se muestra el aviso y el foco vuelve al buscador.                                              |
| Lector de pantalla        | Orca 51.2 con Chromium 158 y AT-SPI 2.62 en X11. En ambos temas anunció el diálogo con el nombre del archivo, el botón «Cancelar» y una sola vez «Ejecución eliminada.». El primer ensayo perdió el anuncio de éxito. El piloto lo emite tras devolver el foco al buscador. |
| Actualización             | Instalado y construido el candidato local `v2.0.1`. Pasaron las dos pruebas de eliminación y alcance de estilos. Queda repetir la actualización desde la próxima publicación.                                                                                               |

La adopción sigue en piloto local. El issue permanece abierto hasta integrar la pantalla en el producto y verificar la actualización publicada.
