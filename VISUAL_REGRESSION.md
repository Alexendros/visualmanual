# Regresión visual

GitHub Actions ejecuta Chromium fijado por el bloqueo de dependencias en Ubuntu 24.04. Las pruebas usan las fuentes Archivo y Geist Mono incluidas en el manual, un píxel por píxel CSS, movimiento reducido y los esquemas claro y oscuro explícitos.

| Muestra                               | Diferencia permitida |
| ------------------------------------- | -------------------: |
| Página completa a 320, 768 y 1.280 px |     0,3 % de píxeles |
| Previsualización de botón             |          120 píxeles |
| Tarjeta y borde                       |           96 píxeles |
| Anillo de foco                        |           64 píxeles |
| Indicador de pestaña activa           |           24 píxeles |

El umbral de color por píxel es 0,12. Los límites de las muestras acotadas permiten diferencias pequeñas y hacen que un cambio en el borde, foco o indicador tenga peso propio. Las comprobaciones de estilo exigen un borde visible con su token, un indicador activo de 2 px y un anillo de foco de al menos 2 px. Una mutación de control vuelve transparentes el borde y el indicador y debe ser detectada.

`make test-visual` ejecuta la comparación en Chromium. Los resultados incluyen metadatos de navegador. En caso de fallo, CI conserva las imágenes de diferencia disponibles.

## Regenerar las bases

Las bases `*-chromium-linux.png` de `scripts/browser/visual.mjs-snapshots/` dependen de las fuentes y del renderizado del sistema. Una base generada en otro entorno (por ejemplo Arch con fuentes Liberation) difiere en torno al 3 % de píxeles en CI y hace fallar el trabajo "Visual Regression (Chromium)". Por eso las bases solo se regeneran en un entorno equivalente al de CI:

1. Lanza el workflow `Visual Baselines` (`.github/workflows/visual-baselines.yml`) desde la rama del cambio, con "Run workflow" en la pestaña Actions o con `gh workflow run visual-baselines.yml --ref <rama>`. Se ejecuta en `ubuntu-24.04`, hace `make build` y `npx playwright test scripts/browser/visual.mjs --project=chromium --update-snapshots=all` (regenera todas las bases, no solo las que fallan la comparación).
2. Descarga el artefacto `visual-baselines-chromium` y copia su contenido sobre `scripts/browser/visual.mjs-snapshots/`.
3. Revisa las imágenes cambiadas y confírmalas en la rama del cambio. El workflow no hace commit ni push, y tampoco modifica los umbrales.

Alternativa local: ejecutar la misma orden dentro de la imagen oficial de Playwright basada en Ubuntu 24.04, `mcr.microsoft.com/playwright:v1.65.2-noble`. La documentación de Playwright confirma el formato de etiqueta `v<versión>-noble`; no se ha verificado que la etiqueta `v1.65.2-noble` concreta exista en el registro, y `package-lock.json` fija `@playwright/test` 1.65.2 pero `playwright` 1.65.1. Comprueba la etiqueta con `docker pull` y alinea la versión con la instalada antes de fiarte de esas bases; ante cualquier duda, usa el workflow.

No generes ni subas bases desde un equipo local sin esa imagen.
