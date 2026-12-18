/** Un nivel de la jerarquía (p. ej. etapa → módulo → lote). `valor` es su subtotal. */
export interface NodoJerarquia {
  /** Único en todo el árbol. */
  clave: string
  nombre: string
  valor: number
  /** Marca cubetas de valores faltantes ("Sin etapa", etc.) para dejarlas siempre al final. */
  esVacio?: boolean
  hijos?: NodoJerarquia[]
}

export type ColumnaOrden = 'nombre' | 'valor'
export type DireccionOrden = 'asc' | 'desc'

export interface OrdenTabla {
  columna: ColumnaOrden
  direccion: DireccionOrden
}

const comparadorNatural = new Intl.Collator('es', { numeric: true, sensitivity: 'base' })

function esNodoVacio(nodo: NodoJerarquia): boolean {
  return nodo.esVacio === true || nodo.nombre.startsWith('Sin ')
}

/**
 * Alterna el orden al hacer clic en el encabezado de una columna:
 * - En valores (`Kilos` / `%`): mayor a menor → menor a mayor → orden original.
 * - En nombres: A–Z (natural) → Z–A → orden original.
 */
export function alternarOrdenTabla(
  actual: OrdenTabla | null,
  columna: ColumnaOrden,
): OrdenTabla | null {
  const primeraDireccion: DireccionOrden = columna === 'valor' ? 'desc' : 'asc'
  const segundaDireccion: DireccionOrden = columna === 'valor' ? 'asc' : 'desc'

  if (!actual || actual.columna !== columna) {
    return { columna, direccion: primeraDireccion }
  }
  if (actual.direccion === primeraDireccion) {
    return { columna, direccion: segundaDireccion }
  }
  return null
}

/**
 * Ordena recursivamente cada nivel del árbol respetando la jerarquía padre → hijos
 * y dejando siempre al final los nodos marcados como vacíos (`Sin ...`).
 */
export function ordenarNodosJerarquia(
  nodos: readonly NodoJerarquia[],
  orden: OrdenTabla | null,
): NodoJerarquia[] {
  if (!orden) {
    return nodos.map((n) =>
      n.hijos ? { ...n, hijos: ordenarNodosJerarquia(n.hijos, null) } : n,
    )
  }

  const factor = orden.direccion === 'asc' ? 1 : -1

  return [...nodos]
    .sort((a, b) => {
      const aVacio = esNodoVacio(a)
      const bVacio = esNodoVacio(b)
      if (aVacio !== bVacio) return aVacio ? 1 : -1

      if (orden.columna === 'valor') {
        const dif = (a.valor - b.valor) * factor
        if (dif !== 0) return dif
        return comparadorNatural.compare(a.nombre, b.nombre)
      }

      return comparadorNatural.compare(a.nombre, b.nombre) * factor
    })
    .map((n) => (n.hijos ? { ...n, hijos: ordenarNodosJerarquia(n.hijos, orden) } : n))
}

export function clavesConHijos(nodos: readonly NodoJerarquia[]): string[] {
  return nodos.flatMap((n) => (n.hijos?.length ? [n.clave, ...clavesConHijos(n.hijos)] : []))
}
