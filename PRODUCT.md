# Product

<!-- impeccable:product-schema 1 -->

<!-- edicion:start -->

Edición [v3.0.0](https://github.com/Alexendros/visualmanual/releases/tag/v3.0.0). 5 páginas, 24 fichas y 7 familias. [Cambios de esta edición](uso.html#v3-0-0).
<!-- edicion:end -->

## Platform

web

## Stack

Catálogo estático de HTML, CSS y JavaScript. Se abre desde disco o desde el sitio publicado.

## Users

Alexendros, cuando va a construir o a retocar la interfaz de sus programas y quiere que se vean de la misma familia. Llega con una app a medias (web o local) y busca el token, el componente y la regla, no un argumento de venta. Quien visita la web de Alexendros para contratar un servicio ve las mismas piezas: necesita entender qué se ofrece, cuánto cuesta y cómo pedirlo.

## Product Purpose

El manual documenta los tokens, contratos de componentes, patrones y reglas para las interfaces web de la flota y para la web comercial de Alexendros. La biblioteca publica hojas versionadas que se pueden instalar por separado.

## Positioning

La hoja de tokens se distribuye para navegador. La mesa de luz de iLutex 3.1.1 utiliza controles nativos de GTK4 y libadwaita. GTK y la terminal se contemplan como posibles traducciones de los contratos web. Los ensayos históricos de WebKitGTK se registran en [Verificación](README.md#verificación).

## Operating Context

Se abre el `index.html` en local. El tema sigue al escritorio (claro, oscuro o sistema) y se puede forzar. El trabajo de verdad ocurre de día o de noche frente al ordenador, a menudo con el tema oscuro del sistema.

## Capabilities and Constraints

- Tokens `--ds-*` en OKLCH con reserva sRGB y exportación DTCG. Las hojas se publican desde la versión fijada en [VERSION](VERSION).
- Claro, oscuro y sistema, sin destello al cargar.
- Objetivo WCAG 2.2 AA para el contenido web, con [evidencia por superficie](ACCESSIBILITY.md).
- UI en español.
- El alcance de cada integración de la flota figura en [Adopciones](ADOPTIONS.md).
- El atributo `data-accent="violet"` activa el acento opcional mediante `--ds-accent*`. Sin él, el único color de marca es el ámbar.

## Brand Commitments

El nombre del sistema es VisualManual. Desde la versión 3 la marca es ámbar con tinta, Archivo y canto recto, con inspiración comercial y carácter sobrio (decisión del titular, 22 de diciembre de 2026). La gramática de componentes es la de shadcn. Adwaita no es el aspecto de destino. El papel crema anterior tampoco. «NOKE, LH» del encargo se leyó como OKLCH y como interlineado, y el plan aprobado lo dejó así.

## Evidence on Hand

Los ejemplos del manual usan datos sintéticos. El [piloto de Zedazo](ADOPTIONS.md#zedazo--ejecuciones) registra la versión instalada, las excepciones y el recorrido verificado.

## Product Principles

- Un nombre de token. La fuente es `tokens.css`. De ella salen la hoja, `tokens.json` y el snippet de Tailwind.
- El ámbar dice marca y los colores de estado dicen estado. No se intercambian.
- Lo que no pasa 4.5:1 no entra, aunque el gris quede más claro de lo que dicta la moda.
- HTML nativo antes que un widget inventado.
- La página enseña el sistema funcionando. No lo anuncia.
- El precio lleva su condición al lado: «desde», «+ IVA» y plazo.

## Accessibility & Inclusion

Las comprobaciones de contraste usan sRGB. El manual prueba pares de texto y controles, reflow, dianas y recorridos de teclado. La evaluación de un consumidor y de los requisitos aplicables de EN 301 549 requiere evidencia de ese producto.
