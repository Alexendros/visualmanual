# Presupuesto de rendimiento

La suite mide páginas servidas en un entorno local de Playwright. Cada proyecto registra su propio navegador y viewport y mide con un solo worker para evitar que otras pruebas retrasen el renderizado. Las cifras de esta suite son de laboratorio. No se combinan con datos de campo.

| Métrica            | Presupuesto | Ventana                                                                                                                                                                     |
| ------------------ | ----------: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TTFB               |      800 ms | Desde el inicio de la navegación hasta la primera respuesta.                                                                                                                |
| FCP                |    1.800 ms | Primera entrada `first-contentful-paint`.                                                                                                                                   |
| LCP                |    2.500 ms | Último candidato observado después de cargar fuentes y antes de abrir el buscador.                                                                                          |
| CLS                |        0,10 | Máxima suma en una sesión de hasta cinco segundos, con menos de un segundo entre desplazamientos. Se excluyen los desplazamientos que siguieron a una interacción reciente. |
| TBT de laboratorio |      200 ms | Suma de la parte que supera 50 ms de cada tarea larga, recortada entre FCP y el fin de la ventana de carga. El final es el corte de esta prueba, no el TTI de Lighthouse.   |
| INP de laboratorio |      200 ms | Interacción con el buscador. Event Timing agrupa eventos por ID, conserva la mayor latencia de cada grupo y descarta un máximo extremo por cada 50 interacciones.           |

Los artefactos `browser-evidence-*` incluyen informes `performance-*.json` con valor, límite y resultado. Una API no disponible o una ventana sin muestras se registra como `unavailable` con su motivo. Todos los motores deben medir TTFB. Chromium también debe medir FCP, LCP, CLS y TBT. Una métrica disponible que excede su umbral hace fallar la prueba.

La página de control inserta el contenido principal a los 2,7 segundos y desplaza el contenido visible. Su prueba exige que LCP y CLS superen sus presupuestos.

## Falso positivo conocido: robots.txt en Lighthouse

Lighthouse (12.6.1) puntúa SEO 92 en la portada con el aviso «Lighthouse was unable to download a robots.txt file». `/robots.txt` responde 200 y es válido. El recolector `seo/robots-txt` lo descarga con `Network.loadNetworkResource` en el contexto del frame de la página. La CSP del sitio declara `connect-src 'none'`. Lo más probable es que esa directiva bloquee la descarga. A los rastreadores no les afecta, porque piden el archivo directamente y no desde la página.

No se relaja `connect-src`: el sitio no hace peticiones desde el navegador y la directiva sirve para comprobarlo. Si el aviso cambia de motivo o el archivo deja de responder 200, deja de ser un falso positivo:

```sh
curl -sI https://visualmanual.alexendros.dev/robots.txt
```
