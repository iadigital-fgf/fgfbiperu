/** Un nivel de la jerarquía (p. ej. etapa → módulo → lote). `valor` es su subtotal principal. */
export interface NodoJerarquia {
  /** Único en todo el árbol. */
  clave: string
  nombre: string
  valor: number
  /** Valores numéricos auxiliares por id de columna (p. ej. `{ jabas: 398, kgPorJaba: 21 }`). */
  extras?: Readonly<Record<string, number>>
  /** Marca cubetas de valores faltantes ("Sin etapa", etc.) para dejarlas siempre al final. */
  esVacio?: boolean
  hijos?: NodoJerarquia[]
}

export interface DefinicionColumnaExtra {
  id: string
  etiqueta: string
  /** Ubicación respecto de la columna principal (`valor`). Por defecto: `'antes'`. */
  posicion?: 'antes' | 'despues'
  /** Si es true, permite ordenar las filas usando `nodo.extras?.[id]`. */
  ordenable?: boolean
  /** Texto formateado para una fila. */
  formatear: (nodo: NodoJerarquia) => string
  /** Texto para el pie (`Total`) de esta columna. */
  pie: string
}

export type ColumnaOrden = 'nombre' | 'valor' | `extra:${string}`
export type DireccionOrden = 'asc' | 'desc'

export interface OrdenTabla {
  columna: ColumnaOrden
  direccion: DireccionOrden
}

const comparadorNatural = new Intl.Collator('es', { numeric: true, sensitivity: 'base' })

function esNodoVacio(nodo: NodoJerarquia): boolean {
  return nodo.esVacio === true || nodo.nombre.startsWith('Sin ')
}

function valorColumna(nodo: NodoJerarquia, columna: ColumnaOrden): number {
  if (columna === 'valor') return nodo.valor
  if (columna.startsWith('extra:')) {
    const id = columna.slice('extra:'.length)
    return nodo.extras?.[id] ?? 0
  }
  return 0
}

/**
 * Alterna el orden al hacer clic en el encabezado de una columna:
 * - En columnas numéricas (`valor` o `extra:*`): mayor a menor → menor a mayor → original.
 * - En nombres: A–Z (natural) → Z–A → original.
 */
export function alternarOrdenTabla(
  actual: OrdenTabla | null,
  columna: ColumnaOrden,
): OrdenTabla | null {
  const esNumerica = columna !== 'nombre'
  const primeraDireccion: DireccionOrden = esNumerica ? 'desc' : 'asc'
  const segundaDireccion: DireccionOrden = esNumerica ? 'asc' : 'desc'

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

      if (orden.columna !== 'nombre') {
        const dif = (valorColumna(a, orden.columna) - valorColumna(b, orden.columna)) * factor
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
