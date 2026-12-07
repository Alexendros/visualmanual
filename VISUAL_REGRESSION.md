# Regresión visual

GitHub Actions ejecuta Chromium fijado por el bloqueo de dependencias en Ubuntu 24.04. Las pruebas usan las fuentes Geist y Geist Mono incluidas en el manual, un píxel por píxel CSS, movimiento reducido y los esquemas claro y oscuro explícitos.

| Muestra                               | Diferencia permitida |
| ------------------------------------- | -------------------: |
| Página completa a 320, 768 y 1.280 px |     0,3 % de píxeles |
| Previsualización de botón             |          120 píxeles |
| Tarjeta y borde                       |           96 píxeles |
| Anillo de foco                        |           64 píxeles |
| Indicador de pestaña activa           |           24 píxeles |

El umbral de color por píxel es 0,12. Los límites de las muestras acotadas permiten diferencias pequeñas y hacen que un cambio en el borde, foco o indicador tenga peso propio. Las comprobaciones de estilo exigen un borde visible con su token, un indicador activo de 2 px y un anillo de foco de al menos 2 px. Una mutación de control vuelve transparentes el borde y el indicador y debe ser detectada.

`make test-visual` ejecuta la comparación en Chromium. Los resultados incluyen metadatos de navegador. En caso de fallo, CI conserva las imágenes de diferencia disponibles.
