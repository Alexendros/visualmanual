import { readFileSync, writeFileSync } from "node:fs";
import { themes } from "./tokens.mjs";
import { groupOrder, ratios, roles } from "./token-roles.mjs";

const root = new URL("../", import.meta.url);
const read = name => readFileSync(new URL(name, root), "utf8");
const defined = [...new Set(read("tokens.css").match(/--ds-[\w-]+/g))];
const missing = defined.filter(name => !roles[name]);
const extra = Object.keys(roles).filter(name => !defined.includes(name));
if (missing.length || extra.length) {
  throw Error("Papeles de token desfasados. Faltan: " + missing.join(", ") + ". Sobran: " + extra.join(", "));
}

const esc = value => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;");

const chipName = name => name.slice(5);
const isColor = value => value.startsWith("oklch(") || value.startsWith("var(--ds-");
const opaque = value => /^oklch\([^/]+\)$/.test(value.trim()) || /^var\(--ds-[\w-]+\)$/.test(value.trim());

function row(name) {
  const { papel } = roles[name];
  const light = themes.light[name];
  const dark = themes.dark[name];
  const color = isColor(light);
  const sample = color ? `<span class="chip chip-${chipName(name)}"></span>` : "—";
  const ratio = ratios[name];
  const ratioCell = ratio
    ? `<span data-ratio data-fg="${ratio[0]}" data-bg="${ratio[1]}"${ratio[2] ? ` data-min="${ratio[2]}"` : ""}></span> <span data-pass></span>`
    : "—";
  const hex = color && opaque(light)
    ? `<span data-hex="${name}" data-theme="light"></span><br><span data-hex="${name}" data-theme="dark"></span>`
    : "—";
  return `          <tr data-token="${name}" data-role="${esc(papel)}">
            <td>${sample}</td>
            <td><code>${name}</code></td>
            <td class="prose">${esc(papel)}</td>
            <td><code>${esc(light)}</code></td>
            <td><code>${esc(dark)}</code></td>
            <td class="mono">${hex}</td>
            <td>${ratioCell}</td>
          </tr>`;
}

const body = groupOrder.map(group => {
  const names = defined.filter(name => roles[name].group === group);
  if (!names.length) return "";
  return `          <tr class="token-group"><th colspan="7" scope="col">${group}</th></tr>\n` + names.map(row).join("\n");
}).filter(Boolean).join("\n");

const table = `<table class="docs-table">
        <caption>Tokens de VisualManual. El hex y el ratio se calculan al vuelo.</caption>
        <thead>
          <tr>
            <th scope="col">Muestra</th>
            <th scope="col">Nombre</th>
            <th scope="col">Papel</th>
            <th scope="col">Claro</th>
            <th scope="col">Oscuro</th>
            <th scope="col">Hex</th>
            <th scope="col">Ratio</th>
          </tr>
        </thead>
        <tbody>
${body}
        </tbody>
      </table>`;

const chips = defined.filter(name => isColor(themes.light[name])).map(name =>
  `.chip-${chipName(name)} { background: var(${name}); }`).join("\n");

const index = defined.map(name =>
  `    { title: ${JSON.stringify(name)}, href: "fundamentos.html#tokens", kind: ${JSON.stringify(roles[name].papel)} },`).join("\n");

function replace(file, start, end, body) {
  const full = read(file);
  const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(escape(start) + "[\\s\\S]*?" + escape(end));
  if (!pattern.test(full)) throw Error("Falta la marca " + start + " en " + file);
  return full.replace(pattern, start + "\n" + body + "\n" + end);
}

const nextHtml = replace("fundamentos.html", "<!-- tokens:start -->", "<!-- tokens:end -->", table);
const nextCss = replace("docs.css", "/* chips:start */", "/* chips:end */", chips);
const nextJs = replace("catalog.js", "/* tokens-index:start */", "/* tokens-index:end */", index);

if (process.argv.includes("--write")) {
  writeFileSync(new URL("fundamentos.html", root), nextHtml);
  writeFileSync(new URL("docs.css", root), nextCss);
  writeFileSync(new URL("catalog.js", root), nextJs);
} else if (nextHtml !== read("fundamentos.html") || nextCss !== read("docs.css") || nextJs !== read("catalog.js")) {
  throw Error("Tabla de tokens desactualizada. Ejecuta node scripts/render-tokens.mjs --write");
}
