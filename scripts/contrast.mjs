import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(resolve(root, "tokens.css"), "utf8");

function blockProps(source, selector) {
  const at = source.indexOf(selector);
  if (at < 0) throw new Error(`no está el bloque ${selector}`);
  const open = source.indexOf("{", at);
  let depth = 0;
  let end = open;
  for (let i = open; i < source.length; i++) {
    if (source[i] === "{") depth++;
    else if (source[i] === "}") {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  const body = source.slice(open + 1, end);
  const props = {};
  for (const match of body.matchAll(/(--ds-[\w-]+)\s*:\s*([^;]+);/g)) {
    props[match[1]] = match[2].trim();
  }
  return props;
}

function parseOklch(value) {
  const match = value.match(
    /oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)/,
  );
  if (!match) return null;
  let alpha = 1;
  if (match[4]) {
    alpha = match[4].endsWith("%") ? parseFloat(match[4]) / 100 : parseFloat(match[4]);
  }
  return {
    l: parseFloat(match[1]),
    c: parseFloat(match[2]),
    h: parseFloat(match[3]),
    a: alpha,
  };
}

function linearize(channel) {
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
}

function gammaEncode(channel) {
  const clipped = Math.min(1, Math.max(0, channel));
  return clipped <= 0.0031308 ? 12.92 * clipped : 1.055 * clipped ** (1 / 2.4) - 0.055;
}

function oklchToSrgb(color) {
  const a = color.c * Math.cos((color.h * Math.PI) / 180);
  const b = color.c * Math.sin((color.h * Math.PI) / 180);
  const l_ = color.l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = color.l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = color.l - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bl = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  return { r: gammaEncode(r), g: gammaEncode(g), bl: gammaEncode(bl), a: color.a };
}

function composite(fg, bg) {
  const a = fg.a;
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    bl: fg.bl * a + bg.bl * (1 - a),
    a: 1,
  };
}

function luminance(rgb) {
  const r = linearize(rgb.r);
  const g = linearize(rgb.g);
  const b = linearize(rgb.bl);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratioOf(fgName, bgName, props) {
  const fg = parseOklch(props[fgName]);
  const bg = parseOklch(props[bgName]);
  if (!fg || !bg) throw new Error(`falta color ${fgName} o ${bgName}`);
  const bgRgb = composite(oklchToSrgb({ ...bg, a: bg.a }), { r: 1, g: 1, bl: 1, a: 1 });
  const fgRgb = composite(oklchToSrgb(fg), bgRgb);
  const l1 = luminance(fgRgb);
  const l2 = luminance(bgRgb);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function hexOf(name, props) {
  const rgb = oklchToSrgb(parseOklch(props[name]));
  const byte = (channel) => Math.round(Math.min(1, Math.max(0, channel)) * 255);
  return `#${[rgb.r, rgb.g, rgb.bl].map(byte).map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

const shared = blockProps(css, ":root {");
const light = { ...shared, ...blockProps(css, ':root,\n[data-theme="light"]') };
const dark = { ...light, ...blockProps(css, '[data-theme="dark"]') };

const pairs = [
  ["--ds-foreground", "--ds-background", 4.5, "texto", true],
  ["--ds-muted-foreground", "--ds-background", 4.5, "texto suave", true],
  ["--ds-muted-foreground", "--ds-card", 4.5, "texto suave sobre tarjeta", true],
  ["--ds-foreground", "--ds-card", 4.5, "texto sobre tarjeta", true],
  ["--ds-foreground", "--ds-secondary", 4.5, "texto sobre secundario", true],
  ["--ds-primary-foreground", "--ds-primary", 4.5, "botón principal", true],
  ["--ds-primary-foreground", "--ds-primary-hover", 4.5, "botón principal, hover y pulsado", true],
  ["--ds-destructive-foreground", "--ds-destructive", 4.5, "botón peligro", true],
  ["--ds-destructive-foreground", "--ds-destructive-hover", 4.5, "botón peligro, hover y pulsado", true],
  ["--ds-success", "--ds-background", 4.5, "éxito", true],
  ["--ds-success", "--ds-success-soft", 4.5, "éxito sobre suave", true],
  ["--ds-warning", "--ds-background", 4.5, "aviso", true],
  ["--ds-warning", "--ds-warning-soft", 4.5, "aviso sobre suave", true],
  ["--ds-danger", "--ds-background", 4.5, "peligro", true],
  ["--ds-danger", "--ds-danger-soft", 4.5, "peligro sobre suave", true],
  ["--ds-info", "--ds-background", 4.5, "info", true],
  ["--ds-info", "--ds-info-soft", 4.5, "info sobre suave", true],
  ["--ds-border", "--ds-background", 3, "borde", true],
  ["--ds-border", "--ds-card", 3, "borde sobre tarjeta", true],
  ["--ds-ring", "--ds-background", 3, "foco", true],
  ["--ds-ring", "--ds-card", 3, "foco sobre tarjeta", true],
  ["--ds-ring", "--ds-destructive", 3, "foco sobre destructivo", true],
  ["--ds-border", "--ds-success-soft", 3, "borde sobre éxito suave", false],
  ["--ds-border", "--ds-warning-soft", 3, "borde sobre aviso suave", false],
  ["--ds-border", "--ds-danger-soft", 3, "borde sobre peligro suave", false],
  ["--ds-border", "--ds-info-soft", 3, "borde sobre info suave", false],
  ["--ds-muted-foreground", "--ds-success-soft", 4.5, "texto suave sobre éxito suave", false],
  ["--ds-muted-foreground", "--ds-warning-soft", 4.5, "texto suave sobre aviso suave", false],
  ["--ds-muted-foreground", "--ds-danger-soft", 4.5, "texto suave sobre peligro suave", false],
  ["--ds-muted-foreground", "--ds-info-soft", 4.5, "texto suave sobre info suave", false],
  ["--ds-card", "--ds-background", 1, "tarjeta contra lienzo", false],
];

let failed = 0;
for (const theme of [
  ["claro", light],
  ["oscuro", dark],
]) {
  const [name, props] = theme;
  console.log(`\n${name}`);
  for (const [fg, bg, min, label, gate] of pairs) {
    const ratio = ratioOf(fg, bg, props);
    const ok = ratio + 1e-6 >= min;
    if (gate && !ok) failed += 1;
    const mark = !gate ? "nota" : ok ? "ok" : "NO";
    console.log(
      `${mark}  ${ratio.toFixed(2)}  (mín ${min})  ${label}  ${hexOf(fg, props)} sobre ${hexOf(bg, props)}`,
    );
  }
}

if (failed) {
  console.error(`\n${failed} pares no llegan.`);
  process.exit(1);
}
console.log("\ncontraste OK");
