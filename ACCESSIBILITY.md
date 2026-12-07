# Evidencia de accesibilidad

VisualManual usa WCAG 2.2 AA como objetivo para el contenido web. Esta tabla documenta las comprobaciones disponibles y su alcance para 2.0.0.

| Criterio o prueba | Superficie | Método | Resultado observado |
| --- | --- | --- | --- |
| 1.4.3 Contraste mínimo | Manual y tokens de la biblioteca | `make check`, pares registrados de texto y fondo | Los pares registrados alcanzan su umbral en claro y oscuro. |
| 1.4.11 Contraste no textual | Controles y muestras de la biblioteca | `make check`, pares registrados de bordes y foco | Los pares registrados alcanzan 3:1. El borde de tarjeta de 3:1 es una regla de VisualManual. |
| 1.4.10 Reflow | Cinco páginas del manual | `make check-browser`, recorrido a 320 px | Sin desborde horizontal en los recorridos probados. |
| 2.1.1 Teclado, 2.4.3 Orden del foco y 2.4.7 Foco visible | Manual y recetas | Playwright, recorrido de buscador, pestañas, diálogo, aviso y controles seleccionados | Se verificó el foco en los pasos cubiertos. |
| 2.5.8 Tamaño del objetivo | Controles seleccionados | Playwright, medición en las muestras de la suite | Las dianas comprobadas alcanzan 24 px. |
| 3.1.1 Idioma, 4.1.2 Nombre, función y valor | Páginas y muestras incluidas en la suite | axe en Chromium, Firefox y WebKit | Las reglas automáticas aplicables pasaron en las superficies probadas. |
| 4.1.3 Mensajes de estado | Receta de aviso breve y piloto local | Playwright verifica el marcado y el retorno de foco. Orca verifica la salida de voz del piloto. | La suite pasó y Orca anunció el resultado de la eliminación. |
| Tema y consumo aislado | Plantilla versionada | `make check-browser`, plantilla fuera del manual con los recursos de la versión | Se verificaron la conexión de recursos, el teclado y el tema en los casos probados. |
| Tarea completa con teclado y lector | Piloto de Zedazo | Teclado X11 y Orca en claro y oscuro | Se completó la eliminación y se verificó un anuncio de éxito por tema. [Registro del piloto](ADOPTIONS.md#zedazo--ejecuciones). |

El resultado de axe cubre las reglas que puede automatizar. Las pruebas históricas de WebKitGTK y Orca se detallan en el [registro de verificación](https://github.com/Alexendros/visualmanual/blob/main/README.md#verificaci%C3%B3n). Para evaluar EN 301 549, documenta las pruebas aplicables de la edición y la superficie del producto que se evalúe.

Consulta los [criterios y requisitos de conformidad de WCAG 2.2](https://www.w3.org/TR/WCAG22/).
