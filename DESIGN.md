---
name: VisualManual
description: 'VisualManual. Chroma-0 neutrals, inverted ink, shadcn grammar.'
colors:
  # Sin prefijo para oscuro. light-* para claro.
  background: 'oklch(0.141 0 0)'
  foreground: 'oklch(0.985 0 0)'
  card: 'oklch(0.21 0 0)'
  card-foreground: 'oklch(0.985 0 0)'
  popover: 'oklch(0.21 0 0)'
  popover-foreground: 'oklch(0.985 0 0)'
  primary: 'oklch(0.985 0 0)'
  primary-hover: 'oklch(0.85 0 0)'
  primary-foreground: 'oklch(0.141 0 0)'
  secondary: 'oklch(0.274 0 0)'
  secondary-foreground: 'oklch(0.985 0 0)'
  muted: 'oklch(0.274 0 0)'
  muted-foreground: 'oklch(0.712 0 0)'
  wash: 'oklch(0.32 0 0)'
  destructive: 'oklch(0.577 0.215 27)'
  destructive-hover: 'oklch(0.48 0.18 27)'
  destructive-foreground: 'oklch(0.985 0 0)'
  border: 'oklch(0.712 0 0)'
  input: 'oklch(0.712 0 0)'
  separator: 'oklch(0.32 0 0)'
  ring: 'oklch(0.985 0 0)'
  success: 'oklch(0.787 0.104 158)'
  success-soft: 'oklch(0.28 0.04 158)'
  warning: 'oklch(0.781 0.156 72)'
  warning-soft: 'oklch(0.3 0.05 72)'
  danger: 'oklch(0.757 0.146 31)'
  danger-soft: 'oklch(0.3 0.05 31)'
  info: 'oklch(0.809 0.096 252)'
  info-soft: 'oklch(0.28 0.04 252)'
  accent: 'oklch(0.82 0.12 300)'
  accent-foreground: 'oklch(0.141 0 0)'
  accent-soft: 'oklch(0.28 0.06 300)'
  light-background: 'oklch(1 0 0)'
  light-foreground: 'oklch(0.141 0 0)'
  light-card: 'oklch(0.985 0 0)'
  light-card-foreground: 'oklch(0.141 0 0)'
  light-popover: 'oklch(1 0 0)'
  light-popover-foreground: 'oklch(0.141 0 0)'
  light-primary: 'oklch(0.141 0 0)'
  light-primary-hover: 'oklch(0.28 0 0)'
  light-primary-foreground: 'oklch(0.985 0 0)'
  light-secondary: 'oklch(0.967 0 0)'
  light-secondary-foreground: 'oklch(0.141 0 0)'
  light-muted: 'oklch(0.967 0 0)'
  light-muted-foreground: 'oklch(0.442 0 0)'
  light-wash: 'oklch(0.94 0 0)'
  light-border: 'oklch(0.552 0 0)'
  light-input: 'oklch(0.552 0 0)'
  light-separator: 'oklch(0.92 0 0)'
  light-ring: 'oklch(0.141 0 0)'
  light-success: 'oklch(0.45 0.1 164)'
  light-success-soft: 'oklch(0.96 0.02 164)'
  light-warning: 'oklch(0.47 0.1 76)'
  light-warning-soft: 'oklch(0.96 0.03 76)'
  light-danger: 'oklch(0.505 0.19 27.5)'
  light-danger-soft: 'oklch(0.96 0.02 27)'
  light-info: 'oklch(0.423 0.111 255)'
  light-info-soft: 'oklch(0.96 0.02 255)'
  light-accent: 'oklch(0.42 0.18 300)'
  light-accent-foreground: 'oklch(0.985 0 0)'
  light-accent-soft: 'oklch(0.96 0.03 300)'
typography:
  xs:
    fontFamily: 'Geist, system-ui, sans-serif'
    fontSize: '0.64rem'
    fontWeight: 400
    lineHeight: 1.5
  sm:
    fontFamily: 'Geist, system-ui, sans-serif'
    fontSize: '0.8rem'
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: 'Geist, system-ui, sans-serif'
    fontSize: '1rem'
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: 'tabular-nums'
  label:
    fontFamily: 'Geist, system-ui, sans-serif'
    fontSize: '0.8rem'
    fontWeight: 500
    lineHeight: 1.5
  control:
    fontFamily: 'Geist, system-ui, sans-serif'
    fontSize: '1rem'
    fontWeight: 500
    lineHeight: 1
  title:
    fontFamily: 'Geist, system-ui, sans-serif'
    fontSize: '1.25rem'
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: '-0.02em'
  lg:
    fontFamily: 'Geist, system-ui, sans-serif'
    fontSize: '1.563rem'
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: '-0.02em'
  headline:
    fontFamily: 'Geist, system-ui, sans-serif'
    fontSize: '1.953rem'
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: '-0.02em'
  display:
    fontFamily: 'Geist, system-ui, sans-serif'
    fontSize: '2.441rem'
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: '-0.02em'
  display-xl:
    fontFamily: 'Geist, system-ui, sans-serif'
    fontSize: '3.052rem'
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: '-0.02em'
  mono:
    fontFamily: 'Geist Mono, ui-monospace, monospace'
    fontSize: '0.92em'
    fontWeight: 400
    lineHeight: 1.45
rounded:
  sm: '0.375rem'
  md: '0.5rem'
  pill: '999px'
spacing:
  space-1: '0.25rem'
  space-2: '0.5rem'
  space-3: '0.75rem'
  space-4: '1rem'
  space-5: '1.5rem'
  space-6: '2rem'
  space-8: '3rem'
  space-10: '4.5rem'
components:
  button-primary:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.primary-foreground}'
    typography: '{typography.control}'
    rounded: '{rounded.md}'
    padding: '0 1rem'
    height: '2.25rem'
  button-primary-hover:
    backgroundColor: '{colors.primary-hover}'
    textColor: '{colors.primary-foreground}'
    typography: '{typography.control}'
    rounded: '{rounded.md}'
    padding: '0 1rem'
    height: '2.25rem'
  button-secondary:
    backgroundColor: '{colors.secondary}'
    textColor: '{colors.secondary-foreground}'
    typography: '{typography.control}'
    rounded: '{rounded.md}'
    padding: '0 1rem'
    height: '2.25rem'
  button-secondary-hover:
    backgroundColor: '{colors.wash}'
    textColor: '{colors.secondary-foreground}'
    typography: '{typography.control}'
    rounded: '{rounded.md}'
    padding: '0 1rem'
    height: '2.25rem'
  button-outline:
    backgroundColor: 'transparent'
    textColor: '{colors.foreground}'
    typography: '{typography.control}'
    rounded: '{rounded.md}'
    padding: '0 1rem'
    height: '2.25rem'
  button-outline-hover:
    backgroundColor: '{colors.wash}'
    textColor: '{colors.foreground}'
    typography: '{typography.control}'
    rounded: '{rounded.md}'
    padding: '0 1rem'
    height: '2.25rem'
  button-ghost:
    backgroundColor: 'transparent'
    textColor: '{colors.foreground}'
    typography: '{typography.control}'
    rounded: '{rounded.md}'
    padding: '0 1rem'
    height: '2.25rem'
  button-ghost-hover:
    backgroundColor: '{colors.wash}'
    textColor: '{colors.foreground}'
    typography: '{typography.control}'
    rounded: '{rounded.md}'
    padding: '0 1rem'
    height: '2.25rem'
  button-link:
    backgroundColor: 'transparent'
    textColor: '{colors.foreground}'
    typography: '{typography.control}'
    rounded: '{rounded.md}'
    padding: '0'
    height: '1.5rem'
  button-link-hover:
    backgroundColor: 'transparent'
    textColor: '{colors.foreground}'
    typography: '{typography.control}'
    rounded: '{rounded.md}'
    padding: '0'
    height: '1.5rem'
  button-destructive:
    backgroundColor: '{colors.destructive}'
    textColor: '{colors.destructive-foreground}'
    typography: '{typography.control}'
    rounded: '{rounded.md}'
    padding: '0 1rem'
    height: '2.25rem'
  button-destructive-hover:
    backgroundColor: '{colors.destructive-hover}'
    textColor: '{colors.destructive-foreground}'
    typography: '{typography.control}'
    rounded: '{rounded.md}'
    padding: '0 1rem'
    height: '2.25rem'
  button-accent:
    backgroundColor: '{colors.accent}'
    textColor: '{colors.accent-foreground}'
    typography: '{typography.control}'
    rounded: '{rounded.md}'
    padding: '0 1rem'
    height: '2.25rem'
  button-accent-hover:
    backgroundColor: '{colors.accent}'
    textColor: '{colors.accent-foreground}'
    typography: '{typography.control}'
    rounded: '{rounded.md}'
    padding: '0 1rem'
    height: '2.25rem'
  button-sm:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.primary-foreground}'
    typography: '{typography.label}'
    rounded: '{rounded.md}'
    padding: '0 0.75rem'
    height: '2rem'
  button-lg:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.primary-foreground}'
    typography: '{typography.control}'
    rounded: '{rounded.md}'
    padding: '0 1rem'
    height: '2.75rem'
  button-icon:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.primary-foreground}'
    typography: '{typography.control}'
    rounded: '{rounded.md}'
    padding: '0'
    height: '2.25rem'
    width: '2.25rem'
  input:
    backgroundColor: '{colors.background}'
    textColor: '{colors.foreground}'
    typography: '{typography.body}'
    rounded: '{rounded.md}'
    padding: '0 0.75rem'
    height: '2.25rem'
  badge:
    backgroundColor: '{colors.secondary}'
    textColor: '{colors.secondary-foreground}'
    typography: '{typography.label}'
    rounded: '{rounded.pill}'
    padding: '0 0.5rem'
    height: '1.5rem'
  badge-success:
    backgroundColor: '{colors.success-soft}'
    textColor: '{colors.success}'
    typography: '{typography.label}'
    rounded: '{rounded.pill}'
    padding: '0 0.5rem'
    height: '1.5rem'
  badge-warning:
    backgroundColor: '{colors.warning-soft}'
    textColor: '{colors.warning}'
    typography: '{typography.label}'
    rounded: '{rounded.pill}'
    padding: '0 0.5rem'
    height: '1.5rem'
  badge-danger:
    backgroundColor: '{colors.danger-soft}'
    textColor: '{colors.danger}'
    typography: '{typography.label}'
    rounded: '{rounded.pill}'
    padding: '0 0.5rem'
    height: '1.5rem'
  badge-info:
    backgroundColor: '{colors.info-soft}'
    textColor: '{colors.info}'
    typography: '{typography.label}'
    rounded: '{rounded.pill}'
    padding: '0 0.5rem'
    height: '1.5rem'
  card:
    backgroundColor: '{colors.card}'
    textColor: '{colors.card-foreground}'
    rounded: '{rounded.md}'
    padding: '1.5rem'
---

# Design System: VisualManual

## Overview

**Creative North Star: "VisualManual"**

VisualManual is a night tool for building interfaces, not a brand campaign. The pinned line is «VisualManual, con el oficio de los productos de SpaceXAI y la gramática de shadcn.» The craft is the working surface of those products. The grammar is the component set: a primary action, a quiet secondary, an outline, a ghost, a link, and a destructive action, with fields, badges, and cards that behave the same way in every theme.

The field is neutral and chroma 0. Primary is inverted ink, not a hue. Brand accent is an optional `data-accent` layer that only sets `--ds-accent*`; default is none. Dark is the reference field. The default follows the operating system, and claro, oscuro, or sistema can be forced. The first paint uses the resolved theme. Chromatic color is reserved for éxito, aviso, peligro, and info, and for the destructive action. Depth is the card sitting on the canvas, plus one short shadow. The 1px edge in the border token, at 3:1 or more against its ground, is the signature: edges you can see, with no soft shadows and no ghost cards. The catalog was exercised from disk in WebKitGTK 2.54.3. Labels are Spanish.

Rejected, and not available as alternatives: cream paper, the hard print shadow, Adwaita as the target look, and a SpaceX marketing costume (photography, billboard uppercase, a pure #000 canvas). GTK and the terminal are later translations. They are not components of this sheet.

**Key Characteristics:**

- Night tool. Dark is the reference field. The default follows the OS.
- Neutrals are chroma 0. Primary is inverted ink, not a hue. Optional accent via `data-accent` only.
- Chromatic color only for éxito, aviso, peligro, and info, plus the destructive action.
- The visible edge is the signature: 1px in the border token, at least 3:1 against its ground. No soft shadow, no ghost card.
- Focus is a 2px ring, offset 2px, in the current ink, with no exception. Forced colors follow the system Highlight; selection swaps ink and canvas.
- Motion is one curve and two durations: 150ms for the press and the switch thumb, 250ms for the theme crossfade.
- Self-hosted Geist and Geist Mono. One modular 1.25 scale. Measure 68ch.
- Radius 8px on controls and cards. One shadow, 0 1px 2px. Depth is the card on the canvas.
- WCAG 2.2 AA, measured in sRGB. OKLCH stays the color source.

## Manifiesto

VisualManual es una herramienta nocturna para construir interfaces, no una campaña de marca. Se lee como la mesa de trabajo de quien va a tocar una pantalla: tokens, piezas y reglas, sin argumento de venta. El campo oscuro es la referencia porque el trabajo ocurre de noche; el claro se resuelve sobre él.

Se niega a ser un escaparate. Cada negativa tiene su principio:

- Sin un menú de producto que sustituya al control nativo, sin tooltip decorativo y sin avatar: el control nativo manda (p1).
- Sin acento de marca por defecto: tinta invertida y croma 0; el acento es una capa opcional con `data-accent` (p2).
- Sin versales de escaparate ni lienzo negro puro: el campo es neutro y la tipografía trabaja a su tamaño, no a la escala de un cartel (p2; véanse The One Face Rule y The Measure Rule).
- Sin fotografía: la profundidad es la tarjeta sobre el lienzo, no una imagen de ambiente (p5).
- Sin sombra dura de imprenta ni tarjeta fantasma: el borde de 1px con ≥3:1 es la firma (p5).

Los principios p1–p8 se citan por referencia y no se repiten aquí. Viven en [Principios](#principios).

## Colors

The palette is a chroma-0 instrument. Unprefixed keys are the night field. `light-` keys are the day field. The live sheet uses one name per role and swaps the value with the theme. Without a theme attribute, `:root` holds the day field. The page resolves system, claro, or oscuro before first paint. Dark remains the reference. Hex figures below are measured sRGB beside the source, not a second source. APCA does not decide.

### Primary

- **Inverted ink** (`oklch(0.985 0 0)` at night, `oklch(0.141 0 0)` by day): the primary action. Night ink on that button is `oklch(0.141 0 0)`; day label ink is `oklch(0.985 0 0)`. Hover is `oklch(0.85 0 0)` at night and `oklch(0.28 0 0)` by day. Not a hue.
- Measured sRGB for the ink pair: `#090909` on `#ffffff` is 19.89:1. `#fafafa` on `#090909` is 19.05:1.

### Neutral

- **Night canvas** (`oklch(0.141 0 0)`): the reference ground. Day canvas is `oklch(1 0 0)`.
- **Near-white ink** (`oklch(0.985 0 0)`): text and icons on the night field. Day ink is `oklch(0.141 0 0)`.
- **Raised panel** (`oklch(0.21 0 0)`): cards, popovers, and the dialog on the night field. Day card is `oklch(0.985 0 0)`. Day popover is `oklch(1 0 0)`. Card text follows the color role declared by the card contract above.
- **Night fill** (`oklch(0.274 0 0)`): secondary button and muted surface at night. Day fill is `oklch(0.967 0 0)`.
- **Quiet ink** (`oklch(0.712 0 0)` at night, `oklch(0.442 0 0)` by day): secondary text, placeholders, captions. It is not a lighter fashion gray.
- **Hover wash** (`oklch(0.32 0 0)` at night, `oklch(0.94 0 0)` by day): the hover surface on secondary, outline, and ghost. It is not a brand accent.
- **Control edge** (`oklch(0.712 0 0)` at night, `oklch(0.552 0 0)` by day): borders of controls, inputs, outline buttons, and the secondary button. The input token equals the border token. Measured sRGB: `#727272` on white is 4.81:1. `#a2a2a2` on `#090909` is 7.78:1.
- **Quiet hairline** (`oklch(0.32 0 0)` at night, `oklch(0.92 0 0)` by day): the separator between regions and table rows. It may sit under 3:1. It must not be the only edge of a control.
- **Focus ink** (`oklch(0.985 0 0)` at night, `oklch(0.141 0 0)` by day): the focus ring. It is the current ink, not a colored glow.
- Selection swaps ink and canvas.

### Status

Chroma lives here and nowhere else.

- **Destructive** (`oklch(0.577 0.215 27)`, hover `oklch(0.48 0.18 27)`, label `oklch(0.985 0 0)`): the destructive button, both themes. Measured sRGB: `#fafafa` on `#dc2627` is 4.63:1. This is the button fill, not the status text.
- **Éxito** (night `oklch(0.787 0.104 158)`, day `oklch(0.45 0.1 164)`): success text and the status dot. The soft wash is night `oklch(0.28 0.04 158)`, day `oklch(0.96 0.02 164)`.
- **Aviso** (night `oklch(0.781 0.156 72)`, day `oklch(0.47 0.1 76)`): warning. Soft wash night `oklch(0.3 0.05 72)`, day `oklch(0.96 0.03 76)`.
- **Peligro** (night `oklch(0.757 0.146 31)`, day `oklch(0.505 0.19 27.5)`): danger text, the invalid field edge, and the error message. Not the same token as the destructive button. Soft wash night `oklch(0.3 0.05 31)`, day `oklch(0.96 0.02 27)`.
- **Info** (night `oklch(0.809 0.096 252)`, day `oklch(0.423 0.111 255)`): information. Soft wash night `oklch(0.28 0.04 252)`, day `oklch(0.96 0.02 255)`.

### Named Rules

**The Inverted Ink Rule.** Primary is not a hue. On the night field it is near-white ink, oklch(0.985 0 0), on night ink. On the day field it is night ink, oklch(0.141 0 0), on near-white. No brand accent sits beside it.

**The State Color Rule.** Neutrals stay at chroma 0. Chroma is allowed only for éxito, aviso, peligro, and info, and for the destructive action. The color is never the only signal. The word is always there.

**The Three-to-One Edge Rule.** A control border meets 3:1 against its ground. That visible 1px edge is the signature of the sheet: edges you can see, with no soft shadow and no ghost card. The separator may be quieter and must not be the only edge of a control. The secondary button uses the border token as its edge. Skeleton bars are block boxes painted with that same border token.

## Typography

**Display Font:** Geist (with system-ui, sans-serif)
**Body Font:** Geist (with system-ui, sans-serif)
**Label/Mono Font:** Geist Mono (with ui-monospace, monospace)

**Character:** One working sans and one mono, both self-hosted variable files (weight axis 100–900, `font-display: swap`). The weights in use are 400, 500, and 600. Headings are semibold and slightly tight. They are never billboard uppercase. Mono is for data, code, and keys. Tabular figures are on for the sans.

The scale is modular 1.25: 0.64, 0.8, 1, 1.25, 1.563, 1.953, 2.441, 3.052 rem. Body line-height is 1.5. Heading line-height is 1.25. Mono line-height is 1.45.

### Hierarchy

- **Page title** (600, 3.052rem, line-height 1.25, letter-spacing -0.02em): `--ds-text-3xl`, the page title.
- **Subtitle** (600, 1.563rem, 1.25, -0.02em): `--ds-text-lg`, the lede under that title.
- **Headline** (600, 1.953rem, 1.25, -0.02em): the section title.
- **Title** (600, 1.25rem, 1.25, -0.02em): the subsection and the card title.
- **Body** (400, 1rem, 1.5): running text, held to 68ch.
- **Label** (500, 0.8rem, 1.5): field labels, badges, secondary copy, and captions. A table header at this size is semibold (600).
- **Mono** (400, 0.92em, 1.45): data, code, and keys, in Geist Mono.
- **Label tracking** (0.08em, `--ds-tracking-label`): only the small navigation labels set in versals. It is the boundary: body copy, headings, buttons, and field labels never take tracking.
- **Ramp step still shown, not a role:** 2.441rem (`--ds-text-2xl`) stays on the type specimen.
- **Reserved:** 0.64rem (`--ds-text-xs`) is registered as reserved and appears only in the type specimen; it has no role until the review on 2027-05-30.

### Named Rules

**The One Face Rule.** UI text is self-hosted Geist, with system-ui, sans-serif as the fallback. Data, code, and keys are self-hosted Geist Mono, with ui-monospace, monospace as the fallback. Do not swap either face. Weights in use are 400, 500, and 600.

**The Measure Rule.** Body copy stays within 68ch, at 1rem and line-height 1.5. Headings use line-height 1.25 and letter-spacing -0.02em. Mono uses line-height 1.45.

**The Label Tracking Rule.** Versals with tracking are admitted only on small navigation labels. `--ds-tracking-label` (0.08em) is the boundary; no body copy, heading, button, or field label takes letter-spacing. The token serves the header and nowhere else.

## Layout

The shell has a sticky one-row header: the wordmark, the five pages as primary navigation, and the actions, with the theme segment and the version badge at the right. From 960px the body is a grid: a sticky rail 15rem wide, then one column capped at 64rem. Below 1024px the five pages are a native disclosure inside the header, and below 960px the header stacks its actions and the section list stays a native disclosure below it. The sticky offsets follow the measured header height — 65px from 960px and three control rows on mobile — and account for the collapsed section list on mobile. Section spacing uses the upper steps of the shared scale. At 800px the column padding tightens and the state samples stack. From 1100px a component piece places the copy beside the live sample. Below 1100px the sample stays under the copy.

The pages are Empieza, Fundamentos, Componentes, Patrones, and Uso. Empieza holds the opening specimen and Principios. Fundamentos holds Color, Tipo, and Medida. Componentes holds each piece with its states and keyboard interactions. Patrones indexes task recipes, an example page, and the assembled screen. The writing guidance lives in [Directrices de contenido](CONTENIDO.md). Uso holds Aplicar, Cambios, Compatibilidad, Accesibilidad, and Glosario. Color is one generated table. Prose stays within the measure. Specimens stay within the column.

The spacing scale is 0.25, 0.5, 0.75, 1, 1.5, 2, 3, and 4.5 rem. Component padding uses these steps. Clusters wrap on a 0.5rem gap. A compact table applies its density within its own collection.

The first paint uses the theme already resolved from the stored choice or the operating system, so the canvas does not flash from one field to the other.

### Named Rules

**The One Sheet Rule.** The catalog was exercised from disk in WebKitGTK 2.54.3. The same layout grid holds standard and compact collections. GTK and terminal translations remain future work.

## Elevation & Depth

Depth is tonal. The card, the specimen, and the dialog sit one step off the canvas, with a 1px edge and one short shadow. The shadow does not lift the control on hover. Flat regions, the header, and the rail stay on the canvas. A dialog adds a scrim, not a second shadow. The toast is inverted ink, the foreground color used as its ground, and it carries the same short shadow.

### Shadow Vocabulary

- **Day hairline** (`box-shadow: 0 1px 2px oklch(0.141 0 0 / 0.06)`): cards, specimens, and dialogs on the day field.
- **Night hairline** (`box-shadow: 0 1px 2px oklch(0 0 0 / 0.4)`): the same shadow on the night field.
- **Scrim** (`--ds-scrim`, `oklch(0 0 0 / 0.55)`): the dialog backdrop only. Not a drop shadow.

### Named Rules

**The Card Step Rule.** Depth is tonal: the card sits one step off the canvas, with a hairline edge and one shadow, 0 1px 2px. Day shadow is oklch(0.141 0 0 / 0.06). Night shadow is oklch(0 0 0 / 0.4). There is no hard offset and no second elevation.

## Shapes

Corners are lightly rounded and consistent. The shared radius is 8px (0.5rem). A 6px step (0.375rem) is used only by the rail link, the key, and the color swatch. The pill (999px) is used by the badge, the theme segment, the switch track, and the skeleton caps. The drawer sheet is square on its outer edge (radius 0). Buttons, fields, cards, alerts, dialogs, tables, and toasts take the 8px radius, not the pill.

Controls draw a 1px solid edge in the border token. Region dividers and table row rules use the separator. A code block may use the separator as its edge because it is not a control.

### Named Rules

**The Eight Pixel Rule.** The shared corner is 8px (0.5rem) on buttons, fields, cards, alerts, dialogs, tables, toasts, and empty states. The 6px step (0.375rem) is only the rail link, the key, and the swatch. The pill is the badge, the theme segment, the switch track, and the skeleton caps. Buttons, fields, cards, and dialogs do not take a pill. The drawer sheet is square on its outer edge.

## Motion

Motion is one gesture, not a repertoire. The curve is `--ds-ease-out`, `cubic-bezier(0.16, 1, 0.3, 1)`. There are two durations: 150ms for the press and the switch thumb, and 250ms for the theme crossfade, which is the signature gesture. Two exceptions are documented: the waiting spinner, 700ms linear, and the sweep of the indeterminate progress bar, 1400ms with the system curve. Both stop under reduced motion. A new animation cannot use another curve or duration without a registered decision in this sheet.

Registered decision (2.2.0): the guide's reading rule, a single 2px mark in the rail, slides to the current section with `transform` in 250ms on `--ds-ease-out`. It is guide chrome, not a library piece, and it jumps without transition under reduced motion or the «Sin movimiento» lens. On load an anchor lands at once; smooth scrolling only accompanies jumps inside the page.

`prefers-reduced-motion` collapses both durations to 0.01ms and stops the spinner. The crossfade covers every surface with a ground, ink, or border, including hover and a theme change; the layout and the shadow do not animate on hover.

### Named Rules

<a name="the-one-curve-rule"></a>

**The One Curve Rule.** One curve, `--ds-ease-out` (cubic-bezier(0.16, 1, 0.3, 1)), and two durations: 150ms for the press and the switch thumb, 250ms for the theme crossfade. The spinner (700ms linear) and the indeterminate progress sweep (1400ms, system curve) are the documented exceptions. No new animation adds a curve or a duration without a registered decision.

## Components

Native controls first. What is drawn on top does not change the role. The interface language is Spanish. A press and the switch thumb move in 150ms. Ground, ink, borders and shadows crossfade in 250ms with cubic-bezier(0.16, 1, 0.3, 1), including hover and a theme change, so no surface changes abruptly. `prefers-reduced-motion` collapses the durations to 0.01ms and stops the spinner. Keyboard focus is the signature: a 2px ring, offset 2px, in the current ink, on every focusable element, without exception. In forced-colors mode the ring uses the system Highlight. Pointer focus does not keep a second outline, and selection swaps ink and canvas as part of the same gesture.

### Buttons

Restrained and immediate. Five ways to act, plus a destructive action. Radius 8px (0.5rem). Weight 500. Default height 36px (2.25rem), padding 0 1rem. Small is 32px (2rem), padding 0 0.75rem, at 0.8rem. Large is 44px (2.75rem), padding 0 1rem. The icon button is square with padding 0 at every size: 36px, 32px, and 44px. Disabled is opacity 0.45, not clickable, and not in the tab order. A loading button stays in the tab order with aria-disabled and aria-busy, keeps the visible label «Guardando…» at full opacity on its fill, and a click does nothing. Its progress cursor is tied to aria-busy. It does not use pointer-events: none. The spinner turns in 700ms, linear, and stops when motion is reduced.

- **Primary:** inverted ink on the primary-foreground ink. Hover uses the primary hover ink. Border is transparent.
- **Secondary:** the fill token, foreground ink, and the border token as its edge. Hover washes with the wash surface. The border stays.
- **Outline:** transparent ground, foreground ink, border token. Hover washes with the wash surface.
- **Ghost:** transparent ground, no visible edge, foreground ink. Hover washes with the wash surface.
- **Link:** transparent, underlined, underline offset 0.18em, minimum height 24px (1.5rem), padding 0. Hover does not add a fill.
- **Destructive:** the destructive fill and its near-white label. Hover uses the deeper destructive ink. It is the only chromatic action in the base field.
- **Accent:** the accent fill and its accent label, with a transparent border. It is the only signature consumer of `--ds-accent*`, and it follows one accent per view, never two. Hover darkens the fill with `filter: brightness(0.92)`, so no second accent token is needed. It takes the base radius, height, and weight.

### Badges

A status chip, not a button. Pill, minimum height 24px (1.5rem), padding 0 0.5rem, 0.8rem medium. The neutral badge uses the secondary fill and its ink. Éxito, aviso, peligro, and info use the soft wash and the status ink. The word is the signal. The color repeats it.

### Cards

The card is the raised panel with an 8px radius, a 1px control border, the short shadow, and 1.5rem of padding. Its text color comes from the CSS role linked in the card contract. A card title is the title size. Its elevation stays constant.

### Inputs

A field is a native input, textarea, or select. Height 36px (2.25rem), padding 0 0.75rem, 8px radius, 1px input edge (the border token), canvas ground, foreground ink. Placeholder is the quiet ink at full opacity. The label above is 0.8rem medium. Invalid sets `aria-invalid`, turns the edge to peligro, and shows an error in that same ink at 0.8rem. The error is text, not color alone. A textarea starts at 6.5rem and can grow vertically.

A field does change size. Small is 32px and large is 44px, the same steps as the button, on input and select. A textarea scales its start height instead: 4.5rem small, 6.5rem default, 8rem large, and it still grows vertically. Radius, edge, ground, and ink do not change with size. Keep one size per row and never mix sizes on controls that play the same role.

Checkbox and radio are native, 24px (1.5rem), accented with the foreground ink. The switch is a 2.75rem by 1.5rem pill, edged with the border token, thumb in the foreground ink. Checked, it takes primary ink. The slider is native, 24px tall, accented with the foreground ink.

### Navigation

The header is guide chrome (`.docs-header`), not a piece of the library: `components.css` carries no header and the guide owns its structure. From 1024px it is one band: the wordmark on the left, the five pages as the primary navigation in the middle, and the actions on the right. Buscar is the primary action (Ctrl+K), followed by the accent and lens selectors, the theme segment, and the version badge. The band stays on the canvas, sticky, with a 1px bottom edge in the border token and no shadow. Navigation labels are small versals at 0.8rem with `--ds-tracking-label`; the wordmark stays semibold at -0.02em. The search action always carries its magnifier: between 1024px and 1099px it keeps only the icon and its accessible name so the tracked labels fit, and from 1100px it shows the word. From 1024px to 1279px the cluster tightens and the selectors ellipsize instead of wrapping, so the header never takes a second row. Below 1024px the five pages collapse into a single native disclosure (`Menú`) inside the header: the band stays one row down to 960px and its panel opens under it as an overlay, so the content does not move and the header height does not change. The 1024px threshold is the measured fit; at 960px the five tracked versals, the six actions, and the wordmark do not share one band, and the reference guide also hides its section navigation below its large breakpoint. The theme segment is a pill edged with the border token. Its options are claro, oscuro, and sistema. The pressed option is inverted ink. Each option is at least 32px tall. The error page keeps the band with the wordmark and the theme segment.

From 960px the rail lists the five pages and, under each, its sections. Quiet ink at rest, foreground and semibold when current, with a 6px corner. It is not a filled button. Below 960px that same list is a native disclosure, the secondary index of sections behind the header navigation; its page names work as group headings, not as a second primary menu. A skip link uses the primary pair and appears on focus.

Tabs are text buttons. The current tab is foreground ink with a 2px bottom edge in that ink. The row's hairline is the separator, not the tab's only edge.

### Alerts, status, and feedback

An alert is an 8px panel with a 1px edge in the border token. The neutral alert uses the card. Éxito, aviso, peligro, and info use the soft wash, the status color as the edge, and that same color for the words. A status line pairs an 8px dot with a word. The dot is never alone.

The toast sits bottom-right, inverted (foreground ground, canvas ink), 8px radius, the short shadow. Its dismiss control is at least 24px tall and underlined. Its focus ring uses canvas ink. Closing a focused toast returns focus to its opener.

A dialog is the popover surface, 8px radius, the border token, the short shadow, and the scrim. The drawer sheet drops the radius on its outer edge and spans the viewport height. Empty states and disclosures are bordered in the border token, 8px, padding 1.5rem, and flat. Skeleton bars are block boxes, 0.75rem tall, pill caps, painted with the border token. They are not text and not a flex row of anonymous spans.

The meter (`.ds-meter`, experimental since 2.2.0) is a native `meter` for a measure inside a known range, such as contrast. It shares the progress track: 0.75rem tall, pill caps, the border token as its edge and the fill token as its ground. The value is painted in foreground ink; `low`, `high` and `optimum` move it to aviso or peligro. The figure is always written beside the bar: the color repeats it.

A key is mono at 0.8rem, the border token, the 6px radius, and the card ground. A code block is mono at line-height 1.45, card ground, 8px radius, and the separator as its edge.

### Named Rules

**The Target Rule.** Nothing clickable is under 24px (1.5rem). The default button is 36px (2.25rem), the small button is 32px (2rem), the large button is 44px (2.75rem), and the icon button is a square at 36, 32, or 44px. The link action and the toast dismiss use the 24px floor as their minimum height.

**The Accent Rule.** One accent per view, never two. `--ds-accent*` is optional and arrives only with `data-accent`; its single signature consumer is `.ds-button--accent`. The rest of the interface stays neutral and the accent never becomes chrome.

**Height, density, and emphasis.** Control height follows the control's size. A standard form uses 36px. A compact collection uses a 32px base row height via `.ds-table--compact`, including beside a standard form. Rows can grow when the content wraps. The 44px action is an emphasis option for the primary action of a task or region. Use the same height on controls that share a row and play equivalent roles.

<a name="the-focus-rule"></a>

**The Focus Rule.** Keyboard focus is the signature of the library: a 2px ring, offset 2px, in the current ink, on every focusable element, including the links inside a card, alert, disclosure or toast. There is no exception: no control hides the ring, and no colored glow replaces it. In forced-colors mode the ring keeps its 2px width and offset and takes the system Highlight color; the toast dismiss control keeps canvas ink outside that mode. Selection swaps ink and canvas as part of the same gesture. A press and the switch thumb move in 150ms. Ground, ink, borders and shadows crossfade in 250ms with cubic-bezier(0.16, 1, 0.3, 1), including a theme change. prefers-reduced-motion collapses those durations to 0.01ms and stops the spinner.

## Do's and Don'ts

### Do:

- **Do** keep every neutral at chroma 0, in both themes.
- **Do** paint the primary action with inverted ink, and keep dark as the reference field.
- **Do** follow the OS unless claro or oscuro is forced, and paint the resolved theme on first paint.
- **Do** measure WCAG 2.2 AA in sRGB. Text at least 4.5:1. Large text, control borders, and the focus ring at least 3:1. Leave OKLCH as the source.
- **Do** give the secondary button the border token as its edge, and paint skeleton bars as block boxes in that token.
- **Do** give the accent one consumer, `.ds-button--accent`, and keep one accent per view.
- **Do** keep the 1px edge at 3:1 and the 2px focus ring as the two visible signatures of the sheet.
- **Do** keep one curve and two durations, and register any new motion decision before it ships.
- **Do** use the self-hosted Geist and Geist Mono files. system-ui and ui-monospace are fallbacks only. Write the labels in Spanish.

### Don't:

- **Don't** use cream paper, a hard offset print shadow, or Adwaita as the target look.
- **Don't** costume the interface as SpaceX marketing: no photography, no billboard uppercase, no pure #000 canvas.
- **Don't** paint chrome with a brand accent by default. Optional accent is `data-accent` on `--ds-accent*` only. Chroma in the base field stays for éxito, aviso, peligro, info, and destructive. The single signature consumer is `.ds-button--accent`; a second accent control in the same view is a defect.
- **Don't** let the separator be the only edge of a control. A panel edged only with the separator is a ghost card, not a card.
- **Don't** hide focus behind a colored glow, drop the ring, or keep a second pointer outline.
- **Don't** add an animation with a curve or duration outside The One Curve Rule.
- **Don't** put a pill radius on a button, a field, a card, or a dialog.
- **Don't** draw a clickable control under 24px, and don't swap the typefaces.
- **Don't** specify GTK widgets or a terminal theme as components of this system. They are later translations.
- **Don't** treat this sheet as already in use on an application. iLutex 3.1.1 uses native GTK4 and libadwaita controls.

## Principios

Cada «Por qué» de las piezas cita el principio que lo justifica.

<a name="p1"></a>

### p1 — Controles nativos primero

El control nativo manda. Solo se añade capa propia cuando el nativo no alcanza: select para listas cerradas, details para pliegues, diálogo para confirmaciones. El error se lee en el sitio, no se disfraza.

<a name="p2"></a>

### p2 — Tinta invertida y cromático-0

Neutrals en chroma 0, en ambos temas. La acción principal se pinta con tinta invertida. Oscuro es el campo de referencia; claro se resuelve sobre él.

<a name="p3"></a>

### p3 — Un principal por tarea o región

Cada tarea o región tiene una acción principal en tinta invertida. Una confirmación modal constituye su propia tarea mientras está abierta. Tamaño y acento son decisiones independientes del rango de la acción.

<a name="p4"></a>

### p4 — Los estados son de primera clase

El vacío, la carga y el aviso breve son estados, no omisiones. Tienen ficha propia y diana de 24 px.

<a name="p5"></a>

### p5 — La profundidad es la tarjeta sobre el lienzo

La tarjeta se lee sobre el fondo, no como un segundo cromo. Sombra corta y borde de 1 px en el token de borde (≥3:1) definen el borde. «Suave» significa sin sombra dura de imprenta, no borde tenue.

<a name="p6"></a>

### p6 — El camino es un nav corto

Las migas son un nav corto hacia atrás, no un segundo menú ni un select disfrazado.

<a name="p7"></a>

### p7 — Cada salto es un enlace real

La paginación son enlaces reales con diana de 24 px, no un control inventado.

<a name="p8"></a>

### p8 — El avance se lee sin inventar

El progreso se comunica sin inventar una barra propia; el control nativo basta.

## Documentation

The catalog is five static pages, in Spanish. It opens from disk. The specimens stay synthetic.

Each fact has one home. Empieza states what the system is, who it is for, the counts, five adoption steps, and the downloads. The scope box names what stays outside. The ingest table lives in Ficha and, as a full screen, in En conjunto. Principios holds four testable rules. Dark is the design reference. The default still follows the system.

Color and the token list are one generated table. Fixed decisions do not change with theme: type, spacing, radius, shadow, focus, and time. Color is one semantic name with two values. The component class consumes that name. There is no third per-component token and no hue ramp. Medida shows the fixed spacing, radius, shadow, and timing tokens. It adds none. The contrast bar lives under Accesibilidad.

Below 960px the section list is a native disclosure. From 960px it is a sticky rail. The same links appear on every page.

The guide's signature is the measuring instrument: it measures instead of decorating. The opening bench shows real pieces with a dimension bracket and mono figures read from the computed CSS (height, radius, focus ring and live contrast). Each piece sample has a «Cotas» toggle that overlays box, height and radius without entering the accessibility tree. The contrast rule under Accesibilidad draws each registered pair on a 1–21 scale with the 3:1 and 4.5:1 marks. Everything stays at chroma 0 except the state a figure fails.

Each component piece identifies its purpose, usage, alternative, live sample, code, and contract. When a piece needs behavior that CSS cannot carry, the piece also states the consumer conduct and points to the reference recipe; the package itself ships no behavior JavaScript. The [content guidelines](CONTENIDO.md) cover labels, errors, and status wording. Accesibilidad documents the shared focus and target checks.

[Patrones](patrones.html) renders recipe examples and links each one to its component contracts. The registry records task, context, components, outcomes, and recovery. The intake screen is an assembled example. [Aplicar](uso.html#aplicar) links the stylesheets for the current edition. Published URLs remain immutable, and [RELEASE.md](RELEASE.md) defines version changes. [Adopciones](ADOPTIONS.md) records consumer integrations. The glossary defines the vocabulary used in the manual.
