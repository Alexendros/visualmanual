# Evidencia de accesibilidad

VisualManual usa WCAG 2.2 AA como objetivo para el contenido web. Esta tabla documenta las comprobaciones disponibles y su alcance para 2.0.0.

| Criterio o prueba                                        | Superficie                           | Método y evidencia                                                                                                   |
| -------------------------------------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| 1.4.3 Contraste mínimo                                   | Manual y pares de tokens             | `make check` comprueba los pares registrados en claro y oscuro.                                                      |
| 1.4.11 Contraste no textual                              | Controles y muestras                 | Se comprueban los pares registrados para bordes y foco. El borde de tarjeta de 3:1 es una regla de VisualManual.     |
| 1.4.10 Reflow                                            | Cinco páginas del manual             | `make check-browser` comprueba el reflow a 320 px en los flujos probados.                                            |
| 2.1.1 Teclado, 2.4.3 Orden del foco y 2.4.7 Foco visible | Manual y recetas                     | Playwright recorre el buscador, pestañas, diálogo, aviso y controles seleccionados.                                  |
| 2.5.8 Tamaño del objetivo                                | Controles seleccionados              | Se comprueban las dianas de las muestras y controles incluidos en la suite.                                          |
| 3.1.1 Idioma, 4.1.2 Nombre, función y valor              | Páginas y muestras cubiertas por axe | Las pruebas automáticas ejecutan las reglas aplicables en Chromium, Firefox y WebKit.                                |
| 4.1.3 Mensajes de estado                                 | Receta de aviso breve y piloto       | La suite verifica el marcado y el retorno de foco. Orca anunció el resultado de la eliminación en el piloto. |
| Tema y consumo aislado                                   | Plantilla versionada                 | La plantilla y las recetas seleccionadas se prueban fuera del manual con los recursos de la versión.                 |
| Tarea completa con teclado y lector                      | Piloto de Zedazo                     | Eliminación verificada con teclado y Orca en ambos temas. Consulta el [registro del piloto](ADOPTIONS.md#zedazo--ejecuciones). |

El resultado de axe cubre las reglas que puede automatizar. Las pruebas históricas de WebKitGTK y Orca se detallan en el [registro de verificación](https://github.com/Alexendros/visualmanual/blob/main/README.md#verificaci%C3%B3n). Para evaluar EN 301 549, documenta las pruebas aplicables de la edición y la superficie del producto que se evalúe.

Consulta los [criterios y requisitos de conformidad de WCAG 2.2](https://www.w3.org/TR/WCAG22/).
