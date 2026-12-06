# Publicación de VisualManual

1. Ejecuta `make release-dry-run` para ensayar el siguiente parche. Genera y valida el paquete en un directorio temporal sin modificar los archivos del repositorio.
2. Ejecuta `make release-patch`, `make release-minor` o `make release-major` para preparar la versión. El comando prepara el paquete, actualiza las referencias del manual y deja los cambios para revisión.
3. Ejecuta `make check && make check-browser`. Integra en `main` el paquete y todas las salidas generadas.
4. Tras autorizar la publicación, etiqueta el commit integrado como `vX.Y.Z` y sube la etiqueta. GitHub Actions comprueba que la etiqueta coincide con `VERSION`, valida el commit etiquetado, adjunta el ZIP, su firma y el SBOM, y despliega ese mismo commit en Vercel.

Usa un parche para correcciones compatibles, una versión menor para piezas nuevas compatibles y una versión mayor para cambios incompatibles en clases, tokens o selectores públicos.

## Contenido y paridad

| Recurso                                                                                 | Regla de verificación                                                            |
| --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `tokens.css`, `components.css`, `starter.html`, `starter-theme.js`, `LICENSE`, `fonts/` | Copia byte a byte de las fuentes, incluidas las licencias.                       |
| `tokens.json`, `tailwind.snippet.js`                                                    | Copia byte a byte de las salidas generadas para `VERSION`.                       |
| `symbols.svg`                                                                           | Copia de `icons.svg` con el atributo de ocultación del sprite en línea retirado. |
| `sri.json`                                                                              | SHA-384 de las dos hojas distribuidas.                                           |

Las versiones 1.0.0–1.0.2 se comprueban contra el inventario y los hashes SHA-256 de los archivos publicados. El paquete vigente posterior se comprueba contra las salidas generadas. `make verify-generated` falla si falta un archivo, aparece uno adicional o cambia algún byte.

## Consumo

Descarga el ZIP de la versión elegida y conserva su carpeta `vX.Y.Z/`. Sirve `starter.html` por HTTP para usar el sprite externo. El ZIP contiene todos los recursos de la plantilla. Para consumir las hojas por CDN enlaza las rutas de esa misma versión y usa los valores de `sri.json`. Las rutas de raíz son accesos de conveniencia.

## Pruebas de publicación

| Superficie  | Comprobación                                                                                                                                       |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Preparación | Repetir el ensayo, simular una colisión y comprobar que la versión anterior permanece íntegra.                                                     |
| Paridad     | Introducir divergencias en una copia de la versión vigente y de una histórica. Ambas deben detener la verificación.                                |
| Etiqueta    | Aceptar la etiqueta de `VERSION` y rechazar un valor distinto.                                                                                     |
| Consumo     | Servir el paquete solo y comprobar sus enlaces, campo, tarjeta e icono. Probar teclado, selector de tema y preferencia del sistema sin JavaScript. |
