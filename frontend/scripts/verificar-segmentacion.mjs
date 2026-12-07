// Verifica las reglas de segmentación del frontend (corre con `npm run lint` y en la CI).
//
//   app/          → puede importar de todo (es la raíz de composición)
//   portal/       → solo de core/ y de sí mismo
//   sistemas/<x>/ → solo de core/ y de sí mismo (nunca de otro sistema ni de portal/)
//   core/         → solo de sí mismo (no conoce ningún sistema)
//
// Mismas reglas que import-linter en el backend (backend/pyproject.toml).
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src')
const EXTENSIONES = /\.(ts|tsx)$/
// import ... from 'x' | export ... from 'x' | import('x') | import 'x'
const IMPORTS = /(?:from\s+|import\s*\(\s*|import\s+)['"]([^'"]+)['"]/g

function archivos(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = join(dir, e.name)
    return e.isDirectory() ? archivos(ruta) : EXTENSIONES.test(e.name) ? [ruta] : []
  })
}

/** Capa de un archivo dentro de src/: "app", "portal", "core", "sistemas/<x>" o null. */
function capa(rutaAbsoluta) {
  const partes = relative(SRC, rutaAbsoluta).split(sep)
  if (partes[0] === '..') return null
  if (partes[0] === 'sistemas') return partes.length > 2 ? `sistemas/${partes[1]}` : 'sistemas'
  return ['app', 'portal', 'core'].includes(partes[0]) ? partes[0] : null
}

function permitido(origen, destino) {
  if (destino === null || origen === destino) return true
  if (origen === 'app' || origen === null) return true
  if (destino === 'core') return true
  return false
}

const violaciones = []
for (const archivo of archivos(SRC)) {
  const origen = capa(archivo)
  const codigo = readFileSync(archivo, 'utf8')
  for (const [, especificador] of codigo.matchAll(IMPORTS)) {
    let destinoAbs
    if (especificador.startsWith('@/')) destinoAbs = join(SRC, especificador.slice(2))
    else if (especificador.startsWith('.')) destinoAbs = resolve(dirname(archivo), especificador)
    else continue // paquete de npm
    const destino = capa(destinoAbs)
    if (!permitido(origen, destino)) {
      violaciones.push(`  ${relative(SRC, archivo)}: "${especificador}" (${origen} → ${destino})`)
    }
  }
}

if (violaciones.length) {
  console.error('Segmentación: imports no permitidos\n' + violaciones.join('\n'))
  console.error('\nVer reglas en frontend/scripts/verificar-segmentacion.mjs y docs/arquitectura.md')
  process.exit(1)
}
console.log('Segmentación: OK')
