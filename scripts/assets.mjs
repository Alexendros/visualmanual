import { createHash } from "node:crypto";
import { cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const version = readFileSync(new URL("VERSION", root), "utf8").trim();
const dest = new URL("v" + version + "/", root);
const files = ["tokens.css", "components.css", "starter.html"];
const write = process.argv.includes("--write");

async function bytes(url) {
  return readFile(url);
}

async function same(a, b) {
  const [left, right] = await Promise.all([bytes(a), bytes(b)]);
  return left.equals(right);
}

if (write) {
  await mkdir(new URL("fonts/", dest), { recursive: true });
  for (const file of files) await cp(new URL(file, root), new URL(file, dest));
  for (const font of await readdir(new URL("fonts/", root))) {
    await cp(new URL("fonts/" + font, root), new URL("fonts/" + font, dest));
  }
}

for (const file of files) {
  if (!await same(new URL(file, root), new URL(file, dest))) {
    throw Error("v" + version + "/" + file + " no coincide con la fuente. Ejecuta node scripts/assets.mjs --write");
  }
}
for (const font of await readdir(new URL("fonts/", root))) {
  if (!await same(new URL("fonts/" + font, root), new URL("fonts/" + font, dest))) {
    throw Error("v" + version + "/fonts/" + font + " no coincide. Ejecuta node scripts/assets.mjs --write");
  }
}

const sri = {};
for (const file of ["tokens.css", "components.css"]) {
  sri[file] = "sha384-" + createHash("sha384").update(await bytes(new URL(file, dest))).digest("base64");
}
const html = readFileSync(new URL("index.html", root), "utf8") + readFileSync(new URL("uso.html", root), "utf8");
for (const file of ["tokens.css", "components.css"]) {
  if (!html.includes(sri[file])) throw Error("Falta el integrity de " + file + " en Empieza o Aplicar: " + sri[file]);
}
if (write) await writeFile(new URL("sri.json", dest), JSON.stringify(sri, null, 2) + "\n");
