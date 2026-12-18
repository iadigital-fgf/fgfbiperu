import type { Filtros, FiltrosKilos } from './tipos'

/**
 * Filtros opcionales del reporte (etapa → módulo → lote). Viven en la URL junto al
 * período (?etapa=Etapa 1&modulo=Módulo 02&lote=39) y las opciones salen de /filtros.
 *
 * Los valores null del catálogo ("Sin etapa", ...) no se ofrecen como filtro: la API no
 * puede filtrar por "vacío". Igual aparecen en el desglose.
 */
export const SIN_FILTROS: FiltrosKilos = { etapa: null, modulo: null, lote: null }
const MAX_TEXTO = 100 // mismo límite que valida el backend
const ENTERO = /^\d{1,9}$/

function texto(valor: string | null): string | null {
  const limpio = valor?.trim()
  return limpio && limpio.length <= MAX_TEXTO ? limpio : null
}

/** Lee los filtros de la URL. Un valor con forma inválida se descarta. */
export function leerFiltros(params: URLSearchParams): FiltrosKilos {
  const lote = params.get('lote')
  return {
    etapa: texto(params.get('etapa')),
    modulo: texto(params.get('modulo')),
    lote: lote && ENTERO.test(lote) ? Number(lote) : null,
  }
}

/** Escribe los filtros en la URL sin tocar los demás parámetros (el período). */
export function escribirFiltros(params: URLSearchParams, filtros: FiltrosKilos): URLSearchParams {
  const nuevos = new URLSearchParams(params)
  for (const clave of ['etapa', 'modulo', 'lote'] as const) {
    const valor = filtros[clave]
    if (valor === null) nuevos.delete(clave)
    else nuevos.set(clave, String(valor))
  }
  return nuevos
}

export function hayFiltros(filtros: FiltrosKilos): boolean {
  return filtros.etapa !== null || filtros.modulo !== null || filtros.lote !== null
}

/**
 * Quita un chip de filtro respetando la cascada etapa → módulo → lote:
 * quitar etapa limpia también módulo y lote; quitar módulo limpia también lote.
 */
export function quitarFiltro(
  filtros: FiltrosKilos,
  clave: keyof FiltrosKilos,
): FiltrosKilos {
  if (clave === 'etapa') return SIN_FILTROS
  if (clave === 'modulo') return { etapa: filtros.etapa, modulo: null, lote: null }
  return { etapa: filtros.etapa, modulo: filtros.modulo, lote: null }
}

// --- Catálogo: opciones en cascada ---------------------------------------------------

interface Lote {
  etapa: string
  modulo: string
  lote: number
}

/** Todas las combinaciones etapa + módulo + lote del catálogo, sin los null. */
function lotesDelCatalogo(catalogo: Filtros): Lote[] {
  return catalogo.etapas.flatMap(({ etapa, modulos }) =>
    etapa === null
      ? []
      : modulos.flatMap(({ modulo, lotes }) =>
          modulo === null
            ? []
            : lotes.flatMap((lote) => (lote === null ? [] : [{ etapa, modulo, lote }])),
        ),
  )
}

const unicos = <T>(valores: T[]) => [...new Set(valores)]

/** Opciones de cada filtro según lo elegido arriba: el módulo depende de la etapa, el lote del módulo. */
export function opciones(catalogo: Filtros, filtros: FiltrosKilos) {
  const todos = lotesDelCatalogo(catalogo)
  const deEtapa = todos.filter((l) => filtros.etapa === null || l.etapa === filtros.etapa)
  const deModulo = deEtapa.filter((l) => filtros.modulo === null || l.modulo === filtros.modulo)
  return {
    etapas: unicos(todos.map((l) => l.etapa)),
    modulos: unicos(deEtapa.map((l) => l.modulo)),
    lotes: unicos(deModulo.map((l) => l.lote)).sort((a, b) => a - b),
  }
}

/**
 * Deja solo los filtros que existen en el catálogo y son coherentes entre sí
 * (p. ej. un lote de otro módulo, o un valor viejo que quedó en un enlace).
 */
export function validarContraCatalogo(catalogo: Filtros, filtros: FiltrosKilos): FiltrosKilos {
  const todos = lotesDelCatalogo(catalogo)
  const etapa = todos.some((l) => l.etapa === filtros.etapa) ? filtros.etapa : null
  const modulo = todos.some(
    (l) => l.modulo === filtros.modulo && (etapa === null || l.etapa === etapa),
  )
    ? filtros.modulo
    : null
  const lote = todos.some(
    (l) =>
      l.lote === filtros.lote &&
      (etapa === null || l.etapa === etapa) &&
      (modulo === null || l.modulo === modulo),
  )
    ? filtros.lote
    : null
  return { etapa, modulo, lote }
}

/**
 * Al elegir un módulo o un lote sin lo de arriba, completa sus "padres" (cada lote es de
 * un solo módulo y cada módulo de una etapa), así los tres selectores quedan coherentes.
 */
export function completarPadres(catalogo: Filtros, filtros: FiltrosKilos): FiltrosKilos {
  const todos = lotesDelCatalogo(catalogo)
  const coincidentes = todos.filter(
    (l) =>
      (filtros.etapa === null || l.etapa === filtros.etapa) &&
      (filtros.modulo === null || l.modulo === filtros.modulo) &&
      (filtros.lote === null || l.lote === filtros.lote),
  )
  // Solo se completa si hay un único candidato; si no, queda "todos".
  const unico = <T>(valores: T[]) => (unicos(valores).length === 1 ? valores[0]! : null)
  const eligioAbajoDeEtapa = filtros.modulo !== null || filtros.lote !== null
  return {
    etapa: filtros.etapa ?? (eligioAbajoDeEtapa ? unico(coincidentes.map((l) => l.etapa)) : null),
    modulo:
      filtros.modulo ?? (filtros.lote !== null ? unico(coincidentes.map((l) => l.modulo)) : null),
    lote: filtros.lote,
  }
}
