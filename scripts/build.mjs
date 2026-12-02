import { readFileSync, writeFileSync } from "node:fs";

// scripts/build.mjs — Única fuente de nav y versión.
// Extrae el rail de nav de la plantilla base (index.html), lo valida contra
// content/manifest.json e inyecta el mismo fragmento en cada página, con
// aria-current="page" solo en el enlace de la página actual.
// Los sub-enlaces se resuelven respecto a la página actual:
//   misma página   -> "#ancla"
//   otra página    -> "pagina#ancla"
// Reemplaza el bloque nav completo (incluida su indentación inicial) por uno
// generado con indentación fija (idéntica al original), por lo que es
// byte-identico e idempotente. Node nativo, sin dependencias.

const root = new URL("../", import.meta.url);
const read = name => readFileSync(new URL(name, root), "utf8");
const manifest = JSON.parse(read("content/manifest.json"));
const version = manifest.version;

const paginas = [
  "index.html",
  "fundamentos.html",
  "componentes.html",
  "uso.html",
  "starter.html",
];

// Plantilla de nav completa extraída de index.html.
const navPatron = /^([ \t]*)<nav class="rail" aria-label="Secciones">[\s\S]*?<\/nav>/m;
const base = read("index.html");
const m = base.match(navPatron);
if (!m) throw Error("No se encontró el rail de nav en index.html");
const navPlantilla = m[0];

// Valida que el nav de la plantilla (index.html) cubra las secciones de nivel
// superior y los sub-enlaces de manifest.json.
function hrefDe(sub, paginaActual) {
  return sub.pagina === paginaActual ? "#" + sub.ancla : sub.pagina + "#" + sub.ancla;
}
for (const seccion of manifest.nav) {
  if (!navPlantilla.includes('href="' + seccion.page + '"')) {
    throw Error("manifest: falta la sección de nav " + seccion.page);
  }
  for (const sub of seccion.sub) {
    const esperado = hrefDe(sub, "index.html");
    if (!navPlantilla.includes('href="' + esperado + '"')) {
      throw Error("manifest: falta el sub-enlace de nav " + esperado + " (seccion " + seccion.page + ")");
    }
  }
}

// Nav sin su indentación inicial (4 espacios). Se le añade 4 espacios al inyectar.
const navSinIndent = navPlantilla.replace(/^[ \t]*/, "");

function navPara(paginaActual) {
  let nav = navSinIndent.replace(/ aria-current="page"/g, "");
  // Enlace de nivel superior (sin class="rail-sub") cuyo href es exactamente la página.
  nav = nav.replace('<a href="' + paginaActual + '"', '<a href="' + paginaActual + '" aria-current="page"');
  // Sub-enlaces: reescribir el href de plantilla (desde index.html) al href de la página actual.
  for (const seccion of manifest.nav) {
    for (const sub of seccion.sub) {
      const hrefEnPlantilla = hrefDe(sub, "index.html");
      const hrefNuevo = hrefDe(sub, paginaActual);
      if (hrefEnPlantilla !== hrefNuevo) {
        nav = nav.replace('<a class="rail-sub" href="' + hrefEnPlantilla + '"',
          '<a class="rail-sub" href="' + hrefNuevo + '"');
      }
    }
  }
  return "    " + nav; // 4 espacios = indentación original del bloque <nav>
}

// Patrón que captura todo el bloque nav (espacios iniciales + nav + cierre).
const reemplazoPatron = new RegExp(
  "^[ \t]*<nav class=\"rail\" aria-label=\"Secciones\">[\\s\\S]*?<\\/nav>",
  "m",
);

let huboCambios = false;
for (const pagina of paginas) {
  const ruta = new URL(pagina, root);
  const actual = read(pagina);
  if (!reemplazoPatron.test(actual)) {
    console.log("nav no encontrado (sin cambios) en " + pagina);
    continue;
  }
  const navNuevo = navPara(pagina);
  const siguiente = actual.replace(reemplazoPatron, navNuevo);
  if (siguiente !== actual) {
    writeFileSync(ruta, siguiente);
    huboCambios = true;
    console.log("nav inyectado en " + pagina);
  } else {
    console.log("nav sin cambios en " + pagina);
  }
}

console.log("Build " + (huboCambios ? "completa" : "sin cambios") + " · versión " + version + " · " + manifest.piezas.length + " piezas · " + manifest.nav.length + " secciones de nav.");
