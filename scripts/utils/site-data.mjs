import { readFileSync } from 'node:fs'

// Desde scripts/utils/ -> subir dos niveles para llegar a la raíz del proyecto
const root = new URL('../../', import.meta.url)
/**
 *
 * @param file
 */
const read = file => readFileSync(new URL(file, root), 'utf8')

export const sitio = JSON.parse(read('sitio.json'))
export const catalogo = JSON.parse(read('piezas.json'))
export const version = read('VERSION').trim()
export const origen = 'https://visualmanual.alexendros.dev'

/**
 *
 * @param pagina
 */
export function secciones(pagina) {
  if (pagina.secciones !== 'piezas') return pagina.secciones
  return [
    { id: 'mapa', nombre: 'Mapa de piezas' },
    ...catalogo.piezas.map(pieza => ({
      id: pieza.id,
      nombre: pieza.corto ?? pieza.nombre,
      grupo: catalogo.familias.find(familia => familia.id === pieza.familia)?.nombre ?? ''
    }))
  ]
}
