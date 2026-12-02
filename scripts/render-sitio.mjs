// Genera desde sitio.json y piezas.json la navegación lateral de las cuatro páginas
// y los enlaces Anterior/Siguiente de las fichas. Una sola fuente, cero copias a mano.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = name => readFileSync(new URL(name, root), "utf8");
const sitio = JSON.parse(read("sitio.json"));
const { piezas } = JSON.parse(read("piezas.json"));

const secciones = pagina => pagina.secciones === "piezas"
  ? [{ id: "mapa", nombre: "Mapa de piezas" }, ...piezas.map(p => ({ id: p.id, nombre: p.corto ?? p.nombre }))]
  : pagina.secciones;

function rail(actual) {
  const enlaces = sitio.paginas.flatMap(pagina => {
    const aqui = pagina.href === actual;
    const cabecera = `        <a href="${pagina.href}"${aqui ? ' aria-current="page"' : ""}>${pagina.nombre}</a>`;
    const subs = secciones(pagina).map(s =>
      `        <a class="rail-sub" href="${aqui ? "" : pagina.href}#${s.id}">${s.nombre}</a>`);
    return [cabecera, ...subs];
  });
  return `<nav class="rail" aria-label="Secciones">
      <details class="rail-menu">
        <summary>Secciones</summary>
        <div class="rail-links">
${enlaces.join("\n")}
        </div>
      </details>
    </nav>`;
}

// Cadena lineal de lectura: todas las secciones, página tras página.
const cadena = sitio.paginas.flatMap(pagina =>
  secciones(pagina).map(s => ({ ...s, pagina: pagina.href })));
const destino = (de, a) => (a.pagina === de ? "" : a.pagina) + "#" + a.id;

function sustituir(texto, inicio, fin, cuerpo) {
  const e = v => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patron = new RegExp(e(inicio) + "[\\s\\S]*?" + e(fin));
  assert(patron.test(texto), "Falta la marca " + inicio);
  return texto.replace(patron, () => inicio + "\n    " + cuerpo + "\n    " + fin);
}

const cambios = {};
for (const pagina of sitio.paginas) {
  let html = read(pagina.href);
  html = sustituir(html, "<!-- rail:start -->", "<!-- rail:end -->", rail(pagina.href));
  if (pagina.href === "componentes.html") {
    // Enlaces tras cada ficha: se quitan y se regeneran desde la cadena.
    html = html.replace(/(<\/article>)\s*<p class="next">.*?<\/p>/gs, "$1");
    for (const pieza of piezas) {
      const i = cadena.findIndex(c => c.pagina === "componentes.html" && c.id === pieza.id);
      const antes = cadena[i - 1];
      const despues = cadena[i + 1];
      const par = `<p class="next"><a href="${destino("componentes.html", antes)}">Anterior: ${antes.nombre}</a>${despues ? ` · <a href="${destino("componentes.html", despues)}">Siguiente: ${despues.nombre}</a>` : ""}</p>`;
      const abre = html.indexOf(`<article class="piece" id="${pieza.id}"`);
      const cierra = html.indexOf("</article>", abre) + "</article>".length;
      html = html.slice(0, cierra) + "\n        " + par + html.slice(cierra);
    }
  }
  cambios[pagina.href] = html;
}

// Enlaces que cruzan páginas.
const vecino = (pagina, id, dir) => {
  const i = cadena.findIndex(c => c.pagina === pagina && c.id === id);
  return cadena[i + dir];
};
function reenlazar(pagina, id, dir) {
  const otro = vecino(pagina, id, dir);
  const etiqueta = dir < 0 ? "Anterior" : "Siguiente";
  const patron = new RegExp(`<a href="[^"]*">${etiqueta}: [^<]*</a>`);
  const html = cambios[pagina];
  const abre = html.search(new RegExp(`<(?:section|article)[^>]*id="${id}"`));
  assert(abre >= 0, `No hay sección ${id} en ${pagina}`);
  const resto = html.slice(abre);
  const nuevo = resto.replace(patron, `<a href="${destino(pagina, otro)}">${etiqueta}: ${otro.nombre}</a>`);
  cambios[pagina] = html.slice(0, abre) + nuevo;
}
reenlazar("fundamentos.html", "movimiento", 1);
reenlazar("uso.html", "patrones", -1);

if (process.argv.includes("--write")) {
  for (const [pagina, html] of Object.entries(cambios)) writeFileSync(new URL(pagina, root), html);
} else {
  for (const [pagina, html] of Object.entries(cambios)) {
    if (html !== read(pagina)) throw Error(`Navegación de ${pagina} desactualizada. Ejecuta node scripts/render-sitio.mjs --write`);
  }
}
