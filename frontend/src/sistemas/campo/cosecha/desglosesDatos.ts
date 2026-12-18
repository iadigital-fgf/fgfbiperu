import type { BarraDato } from '@/core/ui/GraficoBarras'
import type { NodoJerarquia } from '@/core/ui/TablaJerarquica'
import { hayFiltros, SIN_FILTROS } from './filtros'
import type { FiltrosKilos, ReporteKilos } from './tipos'

export type Nivel = 'etapa' | 'modulo' | 'lote'

export interface BarraCosecha extends BarraDato {
  filtroDestino: FiltrosKilos | null
  nivelSiguiente: Nivel | null
}

export interface MigaCosecha {
  etiqueta: string
  filtros: FiltrosKilos
  actual: boolean
}

// Nombres para los valores vacíos (null) que puede traer la capa oro.
export const nombreEtapa = (etapa: string | null) => etapa ?? 'Sin etapa'
export const nombreModulo = (modulo: string | null) => modulo ?? 'Sin módulo'
export const nombreLote = (lote: number | null) => (lote === null ? 'Sin lote' : `Lote ${lote}`)

/**
 * Nivel inicial sugerido para el gráfico según los filtros activos y los datos:
 * - Con módulo o lote filtrado → muestra lotes.
 * - Con etapa filtrada → muestra sus módulos.
 * - Sin filtros → muestra etapas si hay más de una etapa con nombre; si no, módulos.
 */
export function nivelInicialCosecha(reporte: ReporteKilos): Nivel {
  const { etapa, modulo, lote } = reporte.filtros
  if (modulo !== null || lote !== null) return 'lote'
  if (etapa !== null) return 'modulo'
  const etapasConNombre = reporte.por_etapa.filter((e) => e.etapa !== null).length
  return etapasConNombre > 1 ? 'etapa' : 'modulo'
}

export function textoAccionNivel(nivel: Nivel): string {
  if (nivel === 'etapa') return 'Clic para ver sus módulos'
  if (nivel === 'modulo') return 'Clic para ver sus lotes'
  return 'Clic para filtrar este lote'
}

/** Arma las barras del nivel elegido junto con el filtro al que navega cada barra al hacer clic. */
export function armarBarrasCosecha(reporte: ReporteKilos, nivel: Nivel): BarraCosecha[] {
  const { filtros } = reporte

  if (nivel === 'etapa') {
    return reporte.por_etapa.map((f) => {
      const clicable = f.etapa !== null
      return {
        etiqueta: nombreEtapa(f.etapa),
        valor: f.kilos,
        clicable,
        filtroDestino: clicable ? { etapa: f.etapa, modulo: null, lote: null } : null,
        nivelSiguiente: clicable ? 'modulo' : null,
      }
    })
  }

  if (nivel === 'modulo') {
    return reporte.por_modulo.map((f) => {
      const clicable = f.modulo !== null
      return {
        etiqueta: nombreModulo(f.modulo),
        valor: f.kilos,
        clicable,
        filtroDestino: clicable
          ? { etapa: f.etapa ?? filtros.etapa, modulo: f.modulo, lote: null }
          : null,
        nivelSiguiente: clicable ? 'lote' : null,
      }
    })
  }

  return reporte.por_lote.map((f) => {
    const clicable = f.lote !== null && filtros.lote !== f.lote
    // Si ya hay un módulo filtrado, alcanza con "Lote X"; si no, rotula "Módulo · Lote X".
    const etiqueta =
      filtros.modulo !== null
        ? nombreLote(f.lote)
        : `${nombreModulo(f.modulo)} · ${nombreLote(f.lote)}`
    return {
      etiqueta,
      valor: f.kilos,
      clicable,
      filtroDestino: clicable
        ? {
            etapa: f.etapa ?? filtros.etapa,
            modulo: f.modulo ?? filtros.modulo,
            lote: f.lote,
          }
        : null,
      nivelSiguiente: clicable ? 'lote' : null,
    }
  })
}

/** Migas de pan (`Todo el campo → Etapa → Módulo → Lote`) sincronizadas con los filtros. */
export function armarMigasCosecha(filtros: FiltrosKilos): MigaCosecha[] {
  if (!hayFiltros(filtros)) {
    return [{ etiqueta: 'Todo el campo', filtros: SIN_FILTROS, actual: true }]
  }

  const migas: MigaCosecha[] = [
    { etiqueta: 'Todo el campo', filtros: SIN_FILTROS, actual: false },
  ]

  if (filtros.etapa !== null) {
    migas.push({
      etiqueta: filtros.etapa,
      filtros: { etapa: filtros.etapa, modulo: null, lote: null },
      actual: filtros.modulo === null && filtros.lote === null,
    })
  }

  if (filtros.modulo !== null) {
    migas.push({
      etiqueta: filtros.modulo,
      filtros: { etapa: filtros.etapa, modulo: filtros.modulo, lote: null },
      actual: filtros.lote === null,
    })
  }

  if (filtros.lote !== null) {
    migas.push({
      etiqueta: `Lote ${filtros.lote}`,
      filtros: {
        etapa: filtros.etapa,
        modulo: filtros.modulo,
        lote: filtros.lote,
      },
      actual: true,
    })
  }

  return migas
}

/** Arma el árbol etapa → módulo → lote con los subtotales que ya calculó el backend. */
export function armarArbolCosecha(reporte: ReporteKilos): NodoJerarquia[] {
  return reporte.por_etapa.map((e) => ({
    clave: JSON.stringify([e.etapa]),
    nombre: nombreEtapa(e.etapa),
    valor: e.kilos,
    esVacio: e.etapa === null,
    hijos: reporte.por_modulo
      .filter((m) => m.etapa === e.etapa)
      .map((m) => ({
        clave: JSON.stringify([e.etapa, m.modulo]),
        nombre: nombreModulo(m.modulo),
        valor: m.kilos,
        esVacio: m.modulo === null,
        hijos: reporte.por_lote
          .filter((l) => l.etapa === e.etapa && l.modulo === m.modulo)
          .map((l) => ({
            clave: JSON.stringify([e.etapa, m.modulo, l.lote]),
            nombre: nombreLote(l.lote),
            valor: l.kilos,
            esVacio: l.lote === null,
          })),
      })),
  }))
}
