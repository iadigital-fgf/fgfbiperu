import {
  formatearJabas,
  formatearKilos,
  formatearKilosPorJaba,
} from '@/core/ui/formato'
import type { BarraDato } from '@/core/ui/GraficoBarras'
import type { NodoJerarquia } from '@/core/ui/TablaJerarquica'
import { hayFiltros, SIN_FILTROS } from './filtros'
import type { FiltrosKilos, ReporteKilos } from './tipos'

export type Nivel = 'etapa' | 'modulo' | 'lote'
export type MetricaCosecha = 'kilos' | 'jabas'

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

function lineasSecundariasTooltip(
  kilos: number,
  jabas: number | undefined,
  metrica: MetricaCosecha,
): string[] | undefined {
  if (typeof jabas !== 'number') return undefined
  const ratio = jabas > 0 ? ` · ${formatearKilosPorJaba(kilos, jabas)}` : ''
  if (metrica === 'kilos') {
    return [`${formatearJabas(jabas)}${ratio}`]
  }
  return [`${formatearKilos(kilos)}${ratio}`]
}

/** Arma las barras del nivel y métrica elegidos junto con el filtro de drill-down. */
export function armarBarrasCosecha(
  reporte: ReporteKilos,
  nivel: Nivel,
  metrica: MetricaCosecha = 'kilos',
): BarraCosecha[] {
  const { filtros } = reporte
  const elegirValor = (kilos: number, jabas?: number) =>
    metrica === 'jabas' ? (jabas ?? 0) : kilos

  if (nivel === 'etapa') {
    return reporte.por_etapa.map((f) => {
      const clicable = f.etapa !== null
      return {
        etiqueta: nombreEtapa(f.etapa),
        valor: elegirValor(f.kilos, f.jabas),
        lineasTooltip: lineasSecundariasTooltip(f.kilos, f.jabas, metrica),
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
        valor: elegirValor(f.kilos, f.jabas),
        lineasTooltip: lineasSecundariasTooltip(f.kilos, f.jabas, metrica),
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
      valor: elegirValor(f.kilos, f.jabas),
      lineasTooltip: lineasSecundariasTooltip(f.kilos, f.jabas, metrica),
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

function extrasFila(kilos: number, jabas?: number): Record<string, number> | undefined {
  if (typeof jabas !== 'number') return undefined
  return {
    jabas,
    kgPorJaba: jabas > 0 ? kilos / jabas : 0,
  }
}

/** Arma el árbol etapa → módulo → lote con los subtotales de kilos y jabas del backend. */
export function armarArbolCosecha(reporte: ReporteKilos): NodoJerarquia[] {
  return reporte.por_etapa.map((e) => ({
    clave: JSON.stringify([e.etapa]),
    nombre: nombreEtapa(e.etapa),
    valor: e.kilos,
    extras: extrasFila(e.kilos, e.jabas),
    esVacio: e.etapa === null,
    hijos: reporte.por_modulo
      .filter((m) => m.etapa === e.etapa)
      .map((m) => ({
        clave: JSON.stringify([e.etapa, m.modulo]),
        nombre: nombreModulo(m.modulo),
        valor: m.kilos,
        extras: extrasFila(m.kilos, m.jabas),
        esVacio: m.modulo === null,
        hijos: reporte.por_lote
          .filter((l) => l.etapa === e.etapa && l.modulo === m.modulo)
          .map((l) => ({
            clave: JSON.stringify([e.etapa, m.modulo, l.lote]),
            nombre: nombreLote(l.lote),
            valor: l.kilos,
            extras: extrasFila(l.kilos, l.jabas),
            esVacio: l.lote === null,
          })),
      })),
  }))
}
