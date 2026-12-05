// Servidor de desarrollo en http://127.0.0.1:8080 con las cabeceras de vercel.json.
import { resolve } from 'node:path'
import { serve } from './serve.mjs'

const PORT = 8080
const server = await serve(resolve(process.cwd()), { port: PORT })
console.log(`Servidor en ${server.url}`)
process.stdin.resume()
