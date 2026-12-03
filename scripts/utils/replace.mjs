// Utilidades de sustitución en archivos — evita duplicación en 5+ scripts.
import assert from "node:assert/strict";

/**
 * Reemplaza el contenido entre dos marcadores (inicio/fin) en un texto.
 * @param {string} texto - Texto completo
 * @param {string} inicio - Marcador de apertura (se conserva)
 * @param {string} fin - Marcador de cierre (se conserva)
 * @param {string} cuerpo - Nuevo contenido entre marcadores
 * @param {string} [sangria="    "] - Sangría para el cuerpo
 * @returns {string} Texto con la sustitución aplicada
 */
export function sustituir(texto, inicio, fin, cuerpo, sangria = "    ") {
  const escape = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patron = new RegExp(escape(inicio) + "[\\s\\S]*?" + escape(fin));
  assert(patron.test(texto), `Falta la marca "${inicio}"`);
  return texto.replace(patron, () => `${inicio}\n${sangria}${cuerpo}\n${sangria}${fin}`);
}

/**
 * Versión simple: busca inicio...fin y reemplaza todo entre ellos (incluye marcadores).
 * @param {string} file - Ruta del archivo
 * @param {string} start - Marcador inicio
 * @param {string} end - Marcador fin
 * @param {string} body - Nuevo contenido
 * @returns {string} Contenido actualizado
 */
export function replaceInFile(file, start, end, body) {
  const { readFileSync } = await import("node:fs");
  const full = readFileSync(file, "utf8");
  const escape = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(escape(start) + "[\\s\\S]*?" + escape(end));
  if (!pattern.test(full)) throw new Error(`Falta la marca "${start}" en ${file}`);
  return full.replace(pattern, start + "\n" + body + "\n" + end);
}

/**
 * Reemplazo por función: permite transformar el match.
 * @param {string} texto - Texto completo
 * @param {string} inicio - Marcador apertura
 * @param {string} fin - Marcador cierre
 * @param {Function} fn - Recibe el match completo, devuelve reemplazo
 * @returns {string}
 */
export function reemplazarFn(texto, inicio, fin, fn) {
  const escape = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patron = new RegExp(escape(inicio) + "[\\s\\S]*?" + escape(fin));
  assert(patron.test(texto), `Falta la marca "${inicio}"`);
  return texto.replace(patron, (match) => fn(match));
}
