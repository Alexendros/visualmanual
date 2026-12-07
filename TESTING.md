# Testing — VisualManual

## Ejecutar todo

```bash
npm ci                                    # Instala dependencias
npx playwright install --with-deps chromium
make build                                # Regenera salidas
make check                                # Verificación estática (sin servidor)
make check-browser                        # Pruebas de browser (HTTP + desde disco)
```

## Comandos individuales

| Comando                     | Qué hace                                                                                      |
| --------------------------- | --------------------------------------------------------------------------------------------- |
| `npm run lint`              | ESLint en todos los JS/mjs                                                                    |
| `npm run lint:fix`          | ESLint con autocorrección                                                                     |
| `npm run type-check`        | TypeScript check (JSDoc gradual)                                                              |
| `npm run format`            | Prettier check                                                                                |
| `npm run format:write`      | Prettier write                                                                                |
| `npm run audit`             | Auditoría de dependencias (nivel high)                                                        |
| `make check`                | verify-generated + contrast + check-catalog + check-behavior + check-glosario + html-validate |
| `make check-browser`        | functional + a11y + performance + visual + browser.mjs integrado                              |
| `make test-functional`      | Pruebas funcionales E2E                                                                       |
| `make test-a11y`            | Accesibilidad axe-core WCAG 2.2 AA                                                            |
| `make test-a11y-enterprise` | Orden de lectura, foco, lentes de daltonismo                                                  |
| `make test-performance`     | Core Web Vitals                                                                               |
| `make test-visual`          | Regresión visual con screenshots                                                              |

## Umbrales de calidad

| Métrica                         | Umbral   |
| ------------------------------- | -------- |
| Contraste texto                 | ≥ 4.5:1  |
| Contraste UI / bordes / foco    | ≥ 3:1    |
| Borde de tarjeta contra lienzo  | ≥ 3:1    |
| Diana táctil mínima             | ≥ 24 px  |
| Control normal                  | ≥ 36 px  |
| LCP                             | ≤ 2.5 s  |
| CLS                             | ≤ 0.1    |
| TBT                             | ≤ 200 ms |
| INP                             | ≤ 200 ms |
| FCP                             | ≤ 1.8 s  |
| TTFB                            | ≤ 800 ms |
| Visual regression maxDiffPixels | ≤ 500    |
| Visual regression threshold     | ≤ 0.002  |

## Añadir un nuevo test

1. Crea el archivo en `scripts/browser/` siguiendo el patrón de `a11y-enterprise.mjs`
2. Importa `serve` de `../serve.mjs` y `stageSite` de `./browser-utils.mjs` para fixtures aislados
3. Usa `test.describe()` para agrupar, `test()` para casos individuales
4. Añade el comando a `package.json` y al `Makefile`
5. Ejecuta `npx playwright test scripts/browser/tu-test.mjs --project=chromium`

## CI

La CI ejecuta en paralelo: lint-and-verify, browser-tests (Chromium), browser-tests-matrix (WebKit/Firefox), visual-regression, accessibility, performance. Todos deben pasar antes del `ci-gate`.

## Evidencia por proyecto del navegador

CI ejecuta accesibilidad y rendimiento en los proyectos Chromium, Firefox, WebKit, Chrome móvil emulado y Safari móvil emulado. Cada fila instala el motor que usa. La regresión visual compara las capturas de Chromium en los tres tamaños y ambos temas.

Los artefactos `browser-evidence-*` incluyen un JSON por prueba con proyecto, motor, versión, viewport inicial y final, idioma, esquema de color, fecha y commit. Un fallo de lanzamiento hace fallar la fila. Si un motor carece de una capacidad de emulación, la prueba específica queda omitida con su motivo. Los resultados históricos de WebKitGTK siguen siendo evidencia manual separada.

Consulta [el presupuesto de rendimiento](PERFORMANCE.md) y [los umbrales visuales](VISUAL_REGRESSION.md) para interpretar los artefactos.
