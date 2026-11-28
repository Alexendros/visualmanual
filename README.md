# visualmanual

Guía de diseño de Alexendros. Cubre estilos, formatos, lenguaje, color, tipografía y componentes.

El sistema se llama Instrumento. La guía es una página estática: ábrela en `index.html` o en [designsystems.alexendros.dev](https://designsystems.alexendros.dev/). La misma CSS vale en el navegador y en un visor local. La página dice cuándo usar cada pieza, cómo juntarla, cómo escribir el texto y qué términos usa.

```bash
make check
```

`make check` corre el contraste y, además, el hash del script de tema y la cobertura de tokens. El contraste lee `tokens.css`, convierte OKLCH a sRGB y falla si un par de texto baja de 4.5:1 o un borde de control baja de 3:1, en claro y en oscuro. El hash tiene que estar en `vercel.json`. Cada `--ds-*` de `tokens.css` tiene que aparecer en `index.html`, y `catalog.css` no puede llevar un `oklch(` suelto.

Geist y Geist Mono están en `fonts/` bajo la licencia SIL OFL (`fonts/OFL.txt`). El resto del repositorio está en MIT.

iLutex, Zedazo, loghub y machineroom no consumen estas hojas todavía.

El mantenimiento de las decisiones está en `DESIGN.md` y `PRODUCT.md`. La página es la guía que se lee.
