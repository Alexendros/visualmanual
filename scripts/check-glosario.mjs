// El glosario tiene un orden (alfabético) y una definición por término.
// Los popovers de la guía repiten la definición: tienen que decir lo mismo.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

/**
 *
 * @param name
 */
const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8')
const uso = read('uso.html')
const componentes = read('componentes.html')

const terminos = [...uso.matchAll(/<dt>([^<]+)<\/dt>/g)].map(m => m[1])
const ordenados = [...terminos].sort((a, b) => a.localeCompare(b, 'es'))
assert.deepEqual(terminos, ordenados, 'El glosario no está en orden alfabético')
assert.equal(new Set(terminos).size, terminos.length, 'Término repetido en el glosario')

/**
 *
 * @param html
 * @param prefijo
 */
const popovers = (html, prefijo) =>
  Object.fromEntries(
    [...html.matchAll(new RegExp(`id="${prefijo}-([a-z]+)" popover[^>]*>([^<]+)<`, 'g'))].map(m => [
      m[1],
      m[2]
    ])
  )
const enUso = popovers(uso, 'glos')
const enComponentes = popovers(componentes, 'pop')
for (const [clave, texto] of Object.entries(enUso)) {
  assert(enComponentes[clave], `El popover «${clave}» está en Uso y no en Componentes`)
  assert.equal(
    texto,
    enComponentes[clave],
    `La definición de «${clave}» difiere entre Uso y Componentes`
  )
}
for (const clave of Object.keys(enComponentes)) {
  assert(
    terminos.some(t => t.toLowerCase() === clave),
    `«${clave}» no está en el glosario`
  )
}
