import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const version = (await readFile(new URL("VERSION", root), "utf8")).trim();
const dest = new URL(`v${version}/`, root);
const stylesheets = ["tokens.css", "components.css"];
const fonts = await readdir(new URL("fonts/", root));
const files = [...stylesheets, "starter.html", ...fonts.map(font => `fonts/${font}`)];
const write = process.argv.includes("--write");

if (write) await mkdir(new URL("fonts/", dest), { recursive: true });
for (const file of files) {
  const source = new URL(file, root);
  const target = new URL(file, dest);
  if (write) await cp(source, target);
  else {
    const [original, versioned] = await Promise.all([readFile(source), readFile(target)]);
    assert(original.equals(versioned), `v${version}/${file} no coincide con la fuente. Ejecuta make assets.`);
  }
}

const sri = {};
for (const file of stylesheets) {
  sri[file] = "sha384-" + createHash("sha384").update(await readFile(new URL(file, dest))).digest("base64");
}
const sriJson = JSON.stringify(sri, null, 2) + "\n";
const sriFile = new URL("sri.json", dest);
if (write) await writeFile(sriFile, sriJson);
else assert.equal(await readFile(sriFile, "utf8"), sriJson, "SRI de la versión desactualizado");

const expectedLinks = [...stylesheets].sort();
const cdnLink = /(href="https:\/\/visualmanual\.alexendros\.dev\/)v\d+\.\d+\.\d+\/(tokens\.css|components\.css)" integrity="sha384-[^"]+"/g;
const localAsset = /(["`])v\d+\.\d+\.\d+\/(tokens\.css|components\.css|fonts\/)(?=["`])/g;
for (const name of ["index.html", "uso.html", "README.md"]) {
  const page = new URL(name, root);
  const html = await readFile(page, "utf8");
  const linked = [...html.matchAll(cdnLink)].map(match => match[2]).sort();
  assert.deepEqual(linked, expectedLinks, "Faltan los enlaces CDN con SRI en " + name);
  const updated = html
    .replace(cdnLink, (_, prefix, file) => `${prefix}v${version}/${file}" integrity="${sri[file]}"`)
    .replace(localAsset, (_, quote, file) => `${quote}v${version}/${file}`);
  if (updated === html) continue;
  assert(write, "Enlaces de versión o SRI desactualizados en " + name);
  await writeFile(page, updated);
}
