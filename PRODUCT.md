# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

HTML, CSS y un script propio. Sin framework y sin servicio. La página se abre en el navegador. Lo decidió el plan aprobado: catálogo estático, sin Storybook.

## Users

Alexendros, cuando va a construir o a retocar la interfaz de sus programas y quiere que se vean de la misma familia. Llega con una app a medias (web o local) y busca el token, el componente y la regla, no un argumento de venta.

## Product Purpose

Un sistema de diseño único para las interfaces de la flota, visible en una página. El éxito de este paso es poder recorrer componentes, estados, colores, interlineado y contraste, y salir sabiendo qué hay que cumplir. Las apps (iLutex, Zedazo, loghub, machineroom) no cambian todavía.

## Positioning

La hoja de tokens se distribuye para navegador. El catálogo también se ha probado desde disco en WebKitGTK 2.54.3. La mesa de luz de iLutex 3.1.1 utiliza controles nativos de GTK4 y libadwaita. No hay una piel para la web y otra para el escritorio. GTK y la terminal se nombran como traducciones posteriores, no como una segunda marca.

## Operating Context

Se abre el `index.html` en local. El tema sigue al escritorio (claro, oscuro o sistema) y se puede forzar. El trabajo de verdad ocurre de día o de noche frente al ordenador, a menudo con el tema oscuro del sistema.

## Capabilities and Constraints

- Tokens `--ds-*` en OKLCH, con hex de respaldo publicado al lado. La versión vigente se registra en [VERSION](VERSION). Las apps de la flota aún no consumen las hojas.
- Claro, oscuro y sistema, sin destello al cargar.
- Objetivo WCAG 2.2 AA para el contenido web, con [evidencia por superficie](ACCESSIBILITY.md).
- UI en español.
- No se tocan iLutex, Zedazo, loghub ni machineroom en este paso.
- Acento opcional apagado por defecto: `data-accent="violet"` solo define `--ds-accent*`. Sin atributo, el cromo calculado no cambia.

## Brand Commitments

El nombre del sistema es VisualManual. El oficio pedido es el de los productos de SpaceXAI y la gramática de componentes de shadcn. Adwaita no es el aspecto de destino. El papel crema anterior tampoco. «NOKE, LH» del encargo se leyó como OKLCH y como interlineado, y el plan aprobado lo dejó así.

## Evidence on Hand

No hay clientes, precios ni métricas que inventar. Los ejemplos de la página (una fila de registro, una tabla de tres líneas) son sintéticos y van marcados como ejemplo. Las cuatro apps existen en el taller y no se modifican.

## Product Principles

- Un nombre de token. La fuente es `tokens.css`. De ella salen la hoja, `tokens.json` y el snippet de Tailwind.
- El color dice estado. El cromo no lleva un acento de más.
- Lo que no pasa 4.5:1 no entra, aunque el gris quede más claro de lo que dicta la moda.
- HTML nativo antes que un widget inventado.
- La página enseña el sistema funcionando. No lo anuncia.

## Accessibility & Inclusion

Las comprobaciones de contraste usan sRGB. El manual prueba pares de texto y controles, reflow, dianas y recorridos de teclado. La evaluación de un consumidor y de los requisitos aplicables de EN 301 549 requiere evidencia de ese producto.
