import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import postcss from "postcss";
import parseSelectors from "postcss-selector-parser";
import { themes } from "./tokens.mjs";
import { pairs } from "./pairs.mjs";

const read = name => readFileSync(new URL("../" + name, import.meta.url), "utf8");
const html = read("index.html");
const csp = JSON.parse(read("vercel.json")).headers[0].headers.find(h => h.key === "Content-Security-Policy").value;
const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)];
assert(scripts.length > 0, "Falta el arranque de tema");
for (const [, script] of scripts) {
  const hash = createHash("sha256").update(script).digest("base64");
  assert(csp.split(";").find(d => d.trim().startsWith("script-src ")).split(" ").includes("'sha256-" + hash + "'"), "Hash CSP desactualizado");
}
assert.match(csp, /(?:^|;)\s*style-src 'self'\s*(?:;|$)/);
const documented = new Set(html.match(/--ds-[\w-]+/g));
const defined = new Set(read("tokens.css").match(/--ds-[\w-]+/g));
for (const name of defined) assert(documented.has(name), "Token sin documentar: " + name);

const expected = {};
for (const [theme, props] of Object.entries(themes)) {
  for (const [key, raw] of Object.entries(props)) {
    const alias = raw.match(/^var\((--ds-[\w-]+)\)$/);
    const value = alias ? props[alias[1]] : raw;
    if (!value.startsWith("oklch(") || key === "--ds-scrim") continue;
    if (theme === "light" && key.startsWith("--ds-destructive") && value === themes.dark[key]) continue;
    expected[(theme === "light" ? "light-" : "") + key.slice(5)] = value;
  }
}
const frontmatter = read("DESIGN.md").split("\ncolors:\n")[1].split("\ntypography:")[0];
const actual = Object.fromEntries([...frontmatter.matchAll(/^  ([\w-]+): "([^"]+)"$/gm)].map(m => m.slice(1)));
assert.deepEqual(actual, expected, "La paleta de DESIGN.md difiere de tokens.css");

// Cada rama empieza en una pieza. Un combinador de hermanos necesita otra raíz.
function isScoped(selector) {
  let scoped = false;
  for (const node of selector.nodes) {
    if (node.type === "class" && node.value.startsWith("ds-")) scoped = true;
    if (node.type === "pseudo" && [":where", ":is"].includes(node.value) && node.nodes.every(isScoped)) scoped = true;
    if (node.type === "combinator") {
      if (!scoped) return false;
      if (node.value.trim() === "+" || node.value.trim() === "~") scoped = false;
    }
  }
  return scoped;
}

const textPairs = new Set(pairs.filter(([, , min]) => min >= 4.5).map(([fg, bg]) => fg + "/" + bg));
for (const file of ["components.css", "docs.css"]) {
  const sheet = postcss.parse(read(file));
  sheet.walkRules(rule => {
    if (rule.parent.name === "keyframes") return;
    if (file === "components.css") {
      const selectors = parseSelectors().astSync(rule.selector);
      selectors.walkIds(id => assert.fail("ID en la biblioteca: " + id));
      selectors.each(selector => assert(isScoped(selector), "Selector público sin ámbito: " + selector));
    }
    const props = {};
    rule.walkDecls(d => {
      assert(!d.value.includes("oklch("), "Color literal en " + rule.selector);
      if (/^(?:(?:padding|margin)(?:-[\w-]+)?|(?:row-|column-)?gap)$/.test(d.prop)) {
        for (const unit of d.value.split(/\s+/)) {
          if (rule.selector === ".ds-vh" && d.prop === "margin" && unit === "-1px") continue;
          assert(/^(?:0|auto|var\(--ds-space-\d+\))$/.test(unit), d.prop + " fuera de escala en " + rule.selector);
        }
      }
      props[d.prop] = d.value.match(/^var\((--ds-[\w-]+)\)$/)?.[1];
    });
    const bg = props.background || props["background-color"];
    if (props.color && bg) assert(textPairs.has(props.color + "/" + bg), "Par de texto sin prueba: " + rule.selector);
  });
}
console.log("Catálogo OK · " + defined.size + " tokens documentados, paridad de color, CSP, componentes y espaciado.");
