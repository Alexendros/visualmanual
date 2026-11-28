import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(resolve(root, "index.html"), "utf8");
const vercel = readFileSync(resolve(root, "vercel.json"), "utf8");
const tokens = readFileSync(resolve(root, "tokens.css"), "utf8");
const catalog = readFileSync(resolve(root, "catalog.css"), "utf8");

let failed = 0;

const hashes = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(
  (match) => "sha256-" + createHash("sha256").update(match[1]).digest("base64"),
);
if (hashes.length === 0) {
  console.error("NO  no hay script en línea");
  failed += 1;
}
for (const hash of hashes) {
  const ok = vercel.includes(hash);
  console.log(`${ok ? "ok" : "NO"}  csp  ${hash}`);
  if (!ok) failed += 1;
}

const defined = [...new Set([...tokens.matchAll(/--ds-[a-z0-9-]+/g)].map((match) => match[0]))].sort();
const documented = new Set([...html.matchAll(/--ds-[a-z0-9-]+/g)].map((match) => match[0]));
const missing = defined.filter((name) => !documented.has(name));
if (missing.length) {
  failed += missing.length;
  console.error("NO  tokens sin nombrar en index.html:");
  for (const name of missing) console.error(`  ${name}`);
} else {
  console.log(`ok  ${defined.length} tokens nombrados`);
}

const css = catalog.replace(/\/\*[\s\S]*?\*\//g, "");
if (/oklch\(/.test(css)) {
  failed += 1;
  console.error("NO  catalog.css tiene un oklch suelto");
} else {
  console.log("ok  catalog.css sin oklch suelto");
}

if (failed) {
  console.error(`\n${failed} comprobaciones no pasan.`);
  process.exit(1);
}
console.log("\ncátálogo OK");
